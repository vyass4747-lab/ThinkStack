from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from datetime import timedelta
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from .models import (
    Workspace,
    WorkspaceMembership,
    WorkspaceJoinRequest,
    WorkspaceInvitation,
)
from .serializers import (
    MembershipUserSerializer,
    WorkspaceJoinRequestSerializer,
    WorkspaceMembershipSerializer,
    WorkspaceSerializer,
    WorkspaceInvitationSerializer,
)


def membership_for(user, workspace):
    return WorkspaceMembership.objects.filter(workspace=workspace, user=user).first()


def require_owner(user, workspace):
    if workspace.owner_id != user.id:
        raise PermissionDenied("Only the workspace owner can perform this action.")


class WorkspaceView(generics.ListCreateAPIView):
    serializer_class = WorkspaceSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Workspace.objects.filter(
            memberships__user=self.request.user
        ).distinct()

    @transaction.atomic
    def perform_create(self, serializer):
        workspace = serializer.save(owner=self.request.user)
        WorkspaceMembership.objects.create(
            workspace=workspace,
            user=self.request.user,
            role=WorkspaceMembership.OWNER,
        )


class WorkspaceCRUD(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = WorkspaceSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "id"

    def get_queryset(self):
        return Workspace.objects.filter(
            memberships__user=self.request.user
        ).distinct()

    def perform_update(self, serializer):
        require_owner(self.request.user, serializer.instance)
        serializer.save()

    def perform_destroy(self, instance):
        require_owner(self.request.user, instance)
        instance.delete()


class DiscoverWorkspaceView(generics.ListAPIView):
    serializer_class = WorkspaceSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Workspace.objects.filter(join_requests_enabled=True).exclude(
            memberships__user=self.request.user
        ).distinct()


class WorkspaceJoinRequestView(generics.ListCreateAPIView):
    serializer_class = WorkspaceJoinRequestSerializer
    permission_classes = [IsAuthenticated]

    def get_workspace(self):
        return get_object_or_404(Workspace, id=self.kwargs["id"])

    def get_queryset(self):
        workspace = self.get_workspace()
        require_owner(self.request.user, workspace)
        return WorkspaceJoinRequest.objects.filter(
            workspace=workspace,
            status=WorkspaceJoinRequest.PENDING,
        ).select_related("user").order_by("-requested_at")

    def create(self, request, *args, **kwargs):
        workspace = self.get_workspace()
        if membership_for(request.user, workspace):
            raise ValidationError({"detail": "You are already a member of this workspace."})
        if not workspace.join_requests_enabled:
            raise ValidationError({"detail": "Join requests are not enabled for this workspace."})

        existing = WorkspaceJoinRequest.objects.filter(
            workspace=workspace,
            user=request.user,
        ).exclude(status=WorkspaceJoinRequest.REJECTED)

        if existing.filter(status=WorkspaceJoinRequest.PENDING).exists():
            raise ValidationError({"detail": "A pending join request already exists."})

        join_request = WorkspaceJoinRequest.objects.create(
            workspace=workspace,
            user=request.user,
            status=WorkspaceJoinRequest.PENDING,
        )
        return Response(
            WorkspaceJoinRequestSerializer(join_request, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class MyJoinRequestView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        workspace = get_object_or_404(Workspace, id=id)
        join_request = WorkspaceJoinRequest.objects.filter(
            workspace=workspace,
            user=request.user,
        ).order_by("-requested_at").first()
        if join_request is None:
            return Response({"status": None})
        return Response(WorkspaceJoinRequestSerializer(join_request, context={"request": request}).data)


class WithdrawJoinRequestView(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request, id):
        join_request = get_object_or_404(
            WorkspaceJoinRequest.objects.select_for_update(),
            workspace_id=id,
            user=request.user,
            status=WorkspaceJoinRequest.PENDING,
        )
        join_request.status = WorkspaceJoinRequest.WITHDRAWN
        join_request.resolved_at = timezone.now()
        join_request.save(update_fields=["status", "resolved_at"])
        return Response(
            WorkspaceJoinRequestSerializer(join_request, context={"request": request}).data
        )


class ResolveJoinRequestView(APIView):
    permission_classes = [IsAuthenticated]
    desired_status = None

    @transaction.atomic
    def post(self, request, id, request_id):
        workspace = get_object_or_404(Workspace, id=id)
        require_owner(request.user, workspace)
        join_request = get_object_or_404(
            WorkspaceJoinRequest.objects.select_for_update(),
            id=request_id,
            workspace=workspace,
        )

        if join_request.status != WorkspaceJoinRequest.PENDING:
            raise ValidationError({"detail": "This join request has already been resolved."})

        join_request.status = self.desired_status
        join_request.resolved_at = timezone.now()
        join_request.resolved_by = request.user
        join_request.save(update_fields=["status", "resolved_at", "resolved_by"])

        if self.desired_status == WorkspaceJoinRequest.APPROVED:
            WorkspaceMembership.objects.get_or_create(
                workspace=workspace,
                user=join_request.user,
                defaults={"role": WorkspaceMembership.MEMBER},
            )

        return Response(
            WorkspaceJoinRequestSerializer(join_request, context={"request": request}).data
        )


class ApproveJoinRequestView(ResolveJoinRequestView):
    desired_status = WorkspaceJoinRequest.APPROVED


class RejectJoinRequestView(ResolveJoinRequestView):
    desired_status = WorkspaceJoinRequest.REJECTED


class WorkspaceMemberView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return MembershipUserSerializer
        return WorkspaceMembershipSerializer

    def get_workspace(self):
        return get_object_or_404(Workspace, id=self.kwargs["id"])

    def get_queryset(self):
        workspace = self.get_workspace()
        if not membership_for(self.request.user, workspace):
            raise PermissionDenied("You are not a member of this workspace.")
        return WorkspaceMembership.objects.filter(workspace=workspace).select_related("user").order_by("-role", "joined_at")

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        workspace = self.get_workspace()
        require_owner(request.user, workspace)
        user_id = request.data.get("user_id")
        if user_id is None:
            raise ValidationError({"user_id": "This field is required."})
        user = get_object_or_404(User, id=user_id)
        if WorkspaceMembership.objects.filter(workspace=workspace, user=user).exists():
            raise ValidationError({"detail": "This user is already a workspace member."})
        existing = WorkspaceInvitation.objects.select_for_update().filter(
            workspace=workspace,
            invitee=user,
            status=WorkspaceInvitation.PENDING,
        ).first()
        if existing:
            raise ValidationError({"detail": "A pending invitation already exists for this user."})
        invitation = WorkspaceInvitation.objects.create(
            workspace=workspace,
            invitee=user,
            invited_by=request.user,
            status=WorkspaceInvitation.PENDING,
            expires_at=timezone.now() + timedelta(days=7),
        )
        return Response(
            WorkspaceInvitationSerializer(invitation, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class WorkspaceMemberDetailView(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def delete(self, request, id, membership_id):
        workspace = get_object_or_404(Workspace, id=id)
        require_owner(request.user, workspace)
        membership = get_object_or_404(
            WorkspaceMembership.objects.select_for_update(),
            id=membership_id,
            workspace=workspace,
        )
        if membership.role == WorkspaceMembership.OWNER or membership.user_id == workspace.owner_id:
            raise ValidationError({"detail": "The workspace owner cannot be removed."})
        membership.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class MyInvitationView(generics.ListAPIView):
    serializer_class = WorkspaceInvitationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = WorkspaceInvitation.objects.filter(
            invitee=self.request.user
        ).exclude(status=WorkspaceInvitation.CANCELLED).select_related(
            "workspace", "invitee", "invited_by"
        )
        for invitation in queryset.filter(status=WorkspaceInvitation.PENDING):
            invitation.expire_if_needed()
        return queryset.order_by("-created_at")


class WorkspaceInvitationView(generics.ListAPIView):
    serializer_class = WorkspaceInvitationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        workspace = get_object_or_404(Workspace, id=self.kwargs["id"])
        require_owner(self.request.user, workspace)
        return WorkspaceInvitation.objects.filter(
            workspace=workspace
        ).select_related("workspace", "invitee", "invited_by").order_by("-created_at")


class ResolveInvitationView(APIView):
    permission_classes = [IsAuthenticated]
    desired_status = None

    @transaction.atomic
    def post(self, request, invitation_id):
        invitation = WorkspaceInvitation.objects.select_for_update().select_related(
            "workspace"
        ).filter(id=invitation_id).first()
        if invitation is None:
            return Response({"detail": "Invitation not found."}, status=status.HTTP_404_NOT_FOUND)
        if invitation.invitee_id != request.user.id:
            raise PermissionDenied("This invitation is addressed to another account.")
        invitation.expire_if_needed()
        if invitation.status != WorkspaceInvitation.PENDING:
            raise ValidationError({"detail": "This invitation is no longer pending."})

        invitation.status = self.desired_status
        invitation.responded_at = timezone.now()
        invitation.save(update_fields=["status", "responded_at"])

        if self.desired_status == WorkspaceInvitation.ACCEPTED:
            WorkspaceMembership.objects.get_or_create(
                workspace=invitation.workspace,
                user=request.user,
                defaults={"role": WorkspaceMembership.MEMBER},
            )

        return Response(
            WorkspaceInvitationSerializer(invitation, context={"request": request}).data
        )


class AcceptInvitationView(ResolveInvitationView):
    desired_status = WorkspaceInvitation.ACCEPTED


class RejectInvitationView(ResolveInvitationView):
    desired_status = WorkspaceInvitation.REJECTED


class CancelInvitationView(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request, id, invitation_id):
        workspace = get_object_or_404(Workspace, id=id)
        require_owner(request.user, workspace)
        invitation = get_object_or_404(
            WorkspaceInvitation.objects.select_for_update(),
            id=invitation_id,
            workspace=workspace,
        )
        if invitation.status != WorkspaceInvitation.PENDING:
            raise ValidationError({"detail": "Only pending invitations can be cancelled."})
        invitation.status = WorkspaceInvitation.CANCELLED
        invitation.responded_at = timezone.now()
        invitation.save(update_fields=["status", "responded_at"])
        return Response(
            WorkspaceInvitationSerializer(invitation, context={"request": request}).data
        )


class ResendInvitationView(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request, id, invitation_id):
        workspace = get_object_or_404(Workspace, id=id)
        require_owner(request.user, workspace)
        invitation = get_object_or_404(
            WorkspaceInvitation.objects.select_for_update(),
            id=invitation_id,
            workspace=workspace,
        )
        if invitation.status not in (
            WorkspaceInvitation.EXPIRED,
            WorkspaceInvitation.CANCELLED,
            WorkspaceInvitation.REJECTED,
        ):
            raise ValidationError({"detail": "Only expired, cancelled or rejected invitations can be resent."})
        if WorkspaceMembership.objects.filter(workspace=workspace, user=invitation.invitee).exists():
            raise ValidationError({"detail": "This user is already a workspace member."})
        invitation.status = WorkspaceInvitation.PENDING
        invitation.invited_by = request.user
        invitation.expires_at = timezone.now() + timedelta(days=7)
        invitation.responded_at = None
        invitation.save(update_fields=["status", "invited_by", "expires_at", "responded_at"])
        return Response(
            WorkspaceInvitationSerializer(invitation, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )
