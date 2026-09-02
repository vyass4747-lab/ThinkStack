from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from rest_framework.views import APIView
from workspace.models import Workspace
from django.shortcuts import get_object_or_404







from .serializers import ChatSerializer
from .services.chat import ask_question


class ChatView(APIView):
    permission_classes = [IsAuthenticated]


    def post(self,request,workspace_id):
        
        workspace = get_object_or_404(
            Workspace,
            id = workspace_id,
            owner = request.user
        )

        serializer = ChatSerializer(data = request.data)

        if serializer.is_valid():
            question = serializer.validated_data['question']
            answer = ask_question(
                workspace_id=workspace_id,
                question=question
            )
            return Response(
                {"answer":answer},
                status=status.HTTP_200_OK
            )
        
        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )
