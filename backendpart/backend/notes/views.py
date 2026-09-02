from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from .models import Note
from .serializers import NotesSerializer


class NotesViewSet(viewsets.ModelViewSet):

    serializer_class = NotesSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        queryset = Note.objects.filter(
            createdby=self.request.user
        )
    
        workspace_id = self.request.query_params.get(
            'workspace'
        )
    
        if workspace_id:
            queryset = queryset.filter(
                workspace_id=workspace_id
            )
    
        return queryset

    def perform_create(self, serializer):

        serializer.save(
            createdby=self.request.user
        )