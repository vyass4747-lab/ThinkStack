from django.shortcuts import render
from rest_framework import generics
from .models import Workspace
from .serializers import WorkspaceSerializer
from rest_framework.permissions import IsAuthenticated

class WorkspaceView(generics.ListCreateAPIView):

    serializer_class = WorkspaceSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        return Workspace.objects.filter(
            owner=self.request.user
        )

    def perform_create(self, serializer):

        serializer.save(
            owner=self.request.user
        )

class WorkspaceCRUD(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = WorkspaceSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "id"

    def get_queryset(self):

        return Workspace.objects.filter(
            owner=self.request.user
        )