from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied

from .models import Documents
from .serilizers import DocumentSerializer

from AI.services.ingest import ingest_document

class DocumentView(generics.ListCreateAPIView):

    serializer_class = DocumentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Documents.objects.filter(
            uploadedby=self.request.user
        )

    def perform_create(self, serializer):

        workspace = serializer.validated_data.get('workspace')

        if workspace.owner != self.request.user:
            raise PermissionDenied(
                "You cannot upload documents to another user's workspace."
            )

        document = serializer.save(
            uploadedby=self.request.user
        )

        ingest_document(
            file_path=document.file.path,
            workspace_id=document.workspace.id,
            document_id=document.id,
            filename=document.file.name
        )


    


class WorkspaceSpecificDocument(generics.ListAPIView):
    serializer_class = DocumentSerializer
    permission_classes = [IsAuthenticated]
    def get_queryset(self):
        pk = self.kwargs['pk']
        return Documents.objects.filter(workspace_id=pk , uploadedby=self.request.user)
    

class SingleDocument(generics.RetrieveAPIView):

    serializer_class = DocumentSerializer
    permission_classes = [IsAuthenticated]

    lookup_field = 'id'
    lookup_url_kwarg = 'document_pk'

    def get_queryset(self):

        workspace_id = self.kwargs['pk']

        return Documents.objects.filter(
            workspace_id=workspace_id,
            uploadedby=self.request.user
        )
    


class deleteDocument(generics.DestroyAPIView):
    serializer_class = DocumentSerializer
    permission_classes = [IsAuthenticated]

    lookup_field = 'id'
    lookup_url_kwarg = 'document_pk'

    def get_queryset(self):
        
        workspace_id = self.kwargs['pk']

        return Documents.objects.filter(
            workspace_id = workspace_id,
            uploadedby = self.request.user
        )
    
    def perform_destroy(self, instance):
        if instance.uploadedby != self.request.user:
            raise PermissionDenied(
                "You cannot delete documents uploaded by another user."
            )
        instance.file.delete(save=False)
        instance.delete()