from django.db import transaction
from django.db.models import Q, Count
from django.shortcuts import get_object_or_404
from django.utils import timezone
from datetime import timedelta
import re
from rest_framework import generics, status
from rest_framework.pagination import PageNumberPagination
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
    Notification,
    WorkspaceDiscussionMessage,
    WorkspaceDiscussionReadMarker,
)
from .serializers import (
    MembershipUserSerializer,
    WorkspaceJoinRequestSerializer,
    WorkspaceMembershipSerializer,
    WorkspaceSerializer,
    WorkspaceInvitationSerializer,
    NotificationSerializer,
    WorkspaceDiscussionMessageSerializer,
)
from .services import create_notification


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
        create_notification(
            recipient=workspace.owner,
            sender=request.user,
            workspace=workspace,
            event_type=Notification.JOIN_REQUEST_RECEIVED,
            title="New join request",
            message=f"{request.user.get_full_name() or request.user.username} requested to join {workspace.title}.",
            link=f"/workspace/{workspace.id}",
            event_key=f"join-request:{join_request.id}:received",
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
            create_notification(
                recipient=join_request.user,
                sender=request.user,
                workspace=workspace,
                event_type=Notification.JOIN_REQUEST_APPROVED,
                title="Join request approved",
                message=f"You can now access {workspace.title}.",
                link=f"/workspace/{workspace.id}",
                event_key=f"join-request:{join_request.id}:approved",
            )
            create_notification(
                recipient=workspace.owner,
                sender=join_request.user,
                workspace=workspace,
                event_type=Notification.MEMBER_JOINED,
                title="A new member joined",
                message=f"{join_request.user.get_full_name() or join_request.user.username} joined {workspace.title}.",
                link=f"/workspace/{workspace.id}",
                event_key=f"join-request:{join_request.id}:member-joined",
            )
        else:
            create_notification(
                recipient=join_request.user,
                sender=request.user,
                workspace=workspace,
                event_type=Notification.JOIN_REQUEST_REJECTED,
                title="Join request rejected",
                message=f"Your request to join {workspace.title} was rejected.",
                link="/dashboard",
                event_key=f"join-request:{join_request.id}:rejected",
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
        create_notification(
            recipient=user,
            sender=request.user,
            workspace=workspace,
            event_type=Notification.WORKSPACE_INVITATION_RECEIVED,
            title="Workspace invitation",
            message=f"{request.user.get_full_name() or request.user.username} invited you to {workspace.title}.",
            link="/dashboard",
            event_key=f"invitation:{invitation.id}:received",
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
        removed_user = membership.user
        membership.delete()
        WorkspaceInvitation.objects.filter(
            workspace=workspace,
            invitee=removed_user,
            status=WorkspaceInvitation.PENDING,
        ).update(status=WorkspaceInvitation.CANCELLED, responded_at=timezone.now())
        create_notification(
            recipient=removed_user,
            sender=request.user,
            workspace=workspace,
            event_type=Notification.MEMBER_REMOVED,
            title="Removed from workspace",
            message=f"You were removed from {workspace.title}.",
            link="/dashboard",
            event_key=f"workspace:{workspace.id}:member-removed:{removed_user.id}",
        )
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
            create_notification(
                recipient=invitation.workspace.owner,
                sender=request.user,
                workspace=invitation.workspace,
                event_type=Notification.INVITATION_ACCEPTED,
                title="Invitation accepted",
                message=f"{request.user.get_full_name() or request.user.username} accepted your invitation to {invitation.workspace.title}.",
                link=f"/workspace/{invitation.workspace.id}",
                event_key=f"invitation:{invitation.id}:accepted",
            )
        else:
            create_notification(
                recipient=invitation.invited_by,
                sender=request.user,
                workspace=invitation.workspace,
                event_type=Notification.INVITATION_REJECTED,
                title="Invitation rejected",
                message=f"{request.user.get_full_name() or request.user.username} rejected your invitation to {invitation.workspace.title}.",
                link=f"/workspace/{invitation.workspace.id}",
                event_key=f"invitation:{invitation.id}:rejected",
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
        create_notification(
            recipient=invitation.invitee,
            sender=request.user,
            workspace=workspace,
            event_type=Notification.INVITATION_CANCELLED,
            title="Invitation cancelled",
            message=f"The invitation to {workspace.title} was cancelled.",
            link="/dashboard",
            event_key=f"invitation:{invitation.id}:cancelled",
        )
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
        create_notification(
            recipient=invitation.invitee,
            sender=request.user,
            workspace=workspace,
            event_type=Notification.WORKSPACE_INVITATION_RECEIVED,
            title="Workspace invitation",
            message=f"You have a new invitation to {workspace.title}.",
            link="/dashboard",
            event_key=f"invitation:{invitation.id}:resent:{invitation.expires_at.isoformat()}",
        )
        return Response(
            WorkspaceInvitationSerializer(invitation, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(
            recipient=self.request.user
        ).select_related("recipient", "sender", "workspace").order_by("-created_at")


class NotificationUnreadCountView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        count = Notification.objects.filter(
            recipient=request.user,
            is_read=False,
        ).count()
        return Response({"count": count})


class MarkNotificationReadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, notification_id):
        notification = get_object_or_404(
            Notification,
            id=notification_id,
            recipient=request.user,
        )
        if not notification.is_read:
            notification.is_read = True
            notification.read_at = timezone.now()
            notification.save(update_fields=["is_read", "read_at"])
        return Response(NotificationSerializer(notification, context={"request": request}).data)


class MarkAllNotificationsReadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        now = timezone.now()
        Notification.objects.filter(
            recipient=request.user,
            is_read=False,
        ).update(is_read=True, read_at=now)
        return Response({"status": "success"})


class DiscussionPagination(PageNumberPagination):
    page_size = 50
    page_size_query_param = "page_size"
    max_page_size = 100


class WorkspaceDiscussionView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated]
    pagination_class = DiscussionPagination
    serializer_class = WorkspaceDiscussionMessageSerializer

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["workspace"] = self.get_workspace()
        return context

    def get_workspace(self):
        return get_object_or_404(Workspace, id=self.kwargs["id"])

    def get_queryset(self):
        workspace = self.get_workspace()
        if not WorkspaceMembership.objects.filter(
            workspace=workspace,
            user=self.request.user,
        ).exists():
            raise PermissionDenied("You are not a member of this workspace.")
        return WorkspaceDiscussionMessage.objects.filter(
            workspace=workspace,
            parent__isnull=True,
        ).select_related("sender", "workspace").annotate(
            reply_count=Count("replies")
        ).order_by("-created_at")

    @transaction.atomic
    def perform_create(self, serializer):
        workspace = self.get_workspace()
        if not WorkspaceMembership.objects.filter(
            workspace=workspace,
            user=self.request.user,
        ).exists():
            raise PermissionDenied("You are not a member of this workspace.")

        client_message_id = (serializer.validated_data.pop("client_message_id", "") or "").strip()
        if client_message_id:
            existing = WorkspaceDiscussionMessage.objects.filter(
                workspace=workspace,
                sender=self.request.user,
                client_message_id=client_message_id,
            ).first()
            if existing:
                serializer.instance = existing
                return

        message = serializer.save(
            workspace=workspace,
            sender=self.request.user,
            client_message_id=client_message_id,
        )

        if message.parent_id and message.parent.sender_id != self.request.user.id:
            create_notification(
                recipient=message.parent.sender,
                sender=self.request.user,
                workspace=workspace,
                event_type=Notification.DISCUSSION_REPLY,
                title="Reply to your discussion message",
                message=f"{self.request.user.get_full_name() or self.request.user.username} replied: {message.content[:160]}",
                link=f"/workspace/{workspace.id}/discussion",
                event_key=f"discussion-message:{message.id}:reply",
            )

        mentioned_usernames = set(
            re.findall(r"(?<!\w)@([A-Za-z0-9_.-]+)", message.content)
        )
        if mentioned_usernames:
            mentioned_users = WorkspaceMembership.objects.filter(
                workspace=workspace,
                user__username__in=mentioned_usernames,
            ).exclude(user=self.request.user).select_related("user")
            for membership in mentioned_users:
                create_notification(
                    recipient=membership.user,
                    sender=self.request.user,
                    workspace=workspace,
                    event_type=Notification.DISCUSSION_MENTION,
                    title="Mentioned in workspace discussion",
                    message=f"{self.request.user.get_full_name() or self.request.user.username} mentioned you: {message.content[:160]}",
                    link=f"/workspace/{workspace.id}/discussion",
                    event_key=f"discussion-message:{message.id}:mention:{membership.user_id}",
                )


class WorkspaceDiscussionRepliesView(generics.ListAPIView):
    permission_classes = [IsAuthenticated]
    pagination_class = DiscussionPagination
    serializer_class = WorkspaceDiscussionMessageSerializer

    def get_queryset(self):
        workspace = get_object_or_404(Workspace, id=self.kwargs["id"])
        if not WorkspaceMembership.objects.filter(workspace=workspace, user=self.request.user).exists():
            raise PermissionDenied("You are not a member of this workspace.")
        parent = get_object_or_404(
            WorkspaceDiscussionMessage,
            id=self.kwargs["message_id"],
            workspace=workspace,
        )
        return WorkspaceDiscussionMessage.objects.filter(
            workspace=workspace,
            parent=parent,
        ).select_related("sender", "workspace").order_by("created_at")


class WorkspaceDiscussionMessageDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = WorkspaceDiscussionMessageSerializer

    def get_queryset(self):
        workspace = get_object_or_404(Workspace, id=self.kwargs["id"])
        if not WorkspaceMembership.objects.filter(workspace=workspace, user=self.request.user).exists():
            raise PermissionDenied("You are not a member of this workspace.")
        return WorkspaceDiscussionMessage.objects.filter(workspace=workspace).select_related(
            "sender", "workspace"
        )

    def perform_update(self, serializer):
        message = serializer.instance
        if message.sender_id != self.request.user.id:
            raise PermissionDenied("You can only edit messages you sent.")
        serializer.save()

    def perform_destroy(self, instance):
        if (
            instance.sender_id != self.request.user.id
            and instance.workspace.owner_id != self.request.user.id
        ):
            raise PermissionDenied("You cannot delete this discussion message.")
        instance.delete()


class WorkspaceDiscussionReadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        workspace = get_object_or_404(Workspace, id=id)
        if not WorkspaceMembership.objects.filter(workspace=workspace, user=request.user).exists():
            raise PermissionDenied("You are not a member of this workspace.")
        marker, _ = WorkspaceDiscussionReadMarker.objects.update_or_create(
            workspace=workspace,
            user=request.user,
            defaults={},
        )
        marker.save(update_fields=["last_read_at"])
        latest = WorkspaceDiscussionMessage.objects.filter(workspace=workspace).order_by("-created_at").first()
        unread = 0
        if latest:
            unread = WorkspaceDiscussionMessage.objects.filter(
                workspace=workspace,
                created_at__gt=marker.last_read_at,
            ).exclude(sender=request.user).count()
        return Response({"unread_count": unread})


class WorkspaceDiscussionUnreadCountView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        workspace = get_object_or_404(Workspace, id=id)
        if not WorkspaceMembership.objects.filter(workspace=workspace, user=request.user).exists():
            raise PermissionDenied("You are not a member of this workspace.")
        marker = WorkspaceDiscussionReadMarker.objects.filter(
            workspace=workspace,
            user=request.user,
        ).first()
        queryset = WorkspaceDiscussionMessage.objects.filter(
            workspace=workspace
        ).exclude(sender=request.user)
        if marker:
            queryset = queryset.filter(created_at__gt=marker.last_read_at)
        return Response({"unread_count": queryset.count()})
