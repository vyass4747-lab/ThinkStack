from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied, ValidationError
from django.shortcuts import get_object_or_404

from .models import Note
from .serializers import NotesSerializer
from workspace.models import Workspace, WorkspaceMembership


class NotesViewSet(viewsets.ModelViewSet):

    serializer_class = NotesSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        memberships = WorkspaceMembership.objects.filter(user=self.request.user).values("workspace_id")
        queryset = Note.objects.filter(
            workspace_id__in=memberships
        ).select_related("workspace", "createdby")

        workspace_id = self.request.query_params.get("workspace")
        if workspace_id:
            workspace = get_object_or_404(Workspace, id=workspace_id)
            if not WorkspaceMembership.objects.filter(workspace=workspace, user=self.request.user).exists():
                raise PermissionDenied("You are not a member of this workspace.")
            queryset = queryset.filter(workspace_id=workspace.id)
        return queryset.order_by("-updated_at")

    def perform_create(self, serializer):
        workspace_id = self.request.data.get("workspace")
        workspace = get_object_or_404(Workspace, id=workspace_id)
        if not WorkspaceMembership.objects.filter(workspace=workspace, user=self.request.user).exists():
            raise PermissionDenied("You are not a member of this workspace.")
        serializer.save(createdby=self.request.user, workspace=workspace)

    def perform_update(self, serializer):
        if serializer.instance.createdby_id != self.request.user.id:
            raise PermissionDenied("You can only edit notes you created.")
        serializer.save()

    def perform_destroy(self, instance):
        if instance.createdby_id != self.request.user.id:
            raise PermissionDenied("You can only delete notes you created.")
        instance.delete()