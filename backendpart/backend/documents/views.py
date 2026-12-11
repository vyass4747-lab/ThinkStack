from django.shortcuts import get_object_or_404
from django.http import FileResponse
from django.utils.encoding import smart_str
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied

from .models import Documents
from .serilizers import DocumentSerializer
from workspace.models import Workspace, WorkspaceMembership


def require_workspace_member(user, workspace):
    if not WorkspaceMembership.objects.filter(workspace=workspace, user=user).exists():
        raise PermissionDenied("You are not a member of this workspace.")


class DocumentView(generics.ListCreateAPIView):
    serializer_class = DocumentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        membership_workspace_ids = WorkspaceMembership.objects.filter(
            user=self.request.user
        ).values("workspace_id")
        return Documents.objects.filter(
            workspace_id__in=membership_workspace_ids
        ).select_related("workspace", "uploadedby")

    def perform_create(self, serializer):
        workspace_id = self.request.data.get("workspace")
        workspace = get_object_or_404(Workspace, id=workspace_id)
        require_workspace_member(self.request.user, workspace)
        document = serializer.save(
            uploadedby=self.request.user,
            workspace=workspace,
        )

        from AI.services.ingest import ingest_document

        ingest_document(
            file_path=document.file.path,
            workspace_id=document.workspace.id,
            document_id=document.id,
            filename=document.file.name,
        )


class WorkspaceSpecificDocument(generics.ListAPIView):
    serializer_class = DocumentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        workspace = get_object_or_404(Workspace, id=self.kwargs["pk"])
        require_workspace_member(self.request.user, workspace)
        return Documents.objects.filter(
            workspace=workspace
        ).select_related("workspace", "uploadedby").order_by("-uploaded_at")


class SingleDocument(generics.RetrieveUpdateAPIView):
    serializer_class = DocumentSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "id"
    lookup_url_kwarg = "document_pk"

    def get_queryset(self):
        workspace = get_object_or_404(Workspace, id=self.kwargs["pk"])
        require_workspace_member(self.request.user, workspace)
        return Documents.objects.filter(
            workspace=workspace
        ).select_related("workspace", "uploadedby")

    def perform_update(self, serializer):
        if serializer.instance.uploadedby_id != self.request.user.id:
            raise PermissionDenied("You can only edit documents you uploaded.")
        serializer.save()


class deleteDocument(generics.DestroyAPIView):
    serializer_class = DocumentSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "id"
    lookup_url_kwarg = "document_pk"

    def get_queryset(self):
        workspace = get_object_or_404(Workspace, id=self.kwargs["pk"])
        require_workspace_member(self.request.user, workspace)
        return Documents.objects.filter(
            workspace=workspace
        ).select_related("workspace", "uploadedby")

    def perform_destroy(self, instance):
        if instance.uploadedby_id != self.request.user.id:
            raise PermissionDenied("You can only delete documents you uploaded.")
        instance.file.delete(save=False)
        instance.delete()


class DownloadDocument(generics.GenericAPIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk, document_pk):
        workspace = get_object_or_404(Workspace, id=pk)
        require_workspace_member(request.user, workspace)
        document = get_object_or_404(
            Documents,
            id=document_pk,
            workspace=workspace,
        )
        document.file.open("rb")
        response = FileResponse(
            document.file,
            as_attachment=True,
            filename=smart_str(document.file.name.rsplit("/", 1)[-1]),
        )
        return response
