from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from rest_framework.views import APIView

from workspace.models import Workspace
from documents.models import Documents
from django.shortcuts import get_object_or_404

from .models import ChatSession, ChatMessage
from .serializers import ChatSerializer
from workspace.models import WorkspaceMembership


class ChatView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, workspace_id):

        workspace = get_object_or_404(Workspace, id=workspace_id)
        if not WorkspaceMembership.objects.filter(
            workspace=workspace,
            user=request.user,
        ).exists():
            return Response(
                {"detail": "You are not a member of this workspace."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = ChatSerializer(data=request.data)

        if serializer.is_valid():

            question = serializer.validated_data['question']
            document_id = serializer.validated_data.get('document_id')

            session = ChatSession.objects.filter(
                user=request.user,
                workspace=workspace
            ).order_by('-updated_at').first()

            if session is None:
                session = ChatSession.objects.create(
                    user=request.user,
                    workspace=workspace
                )

            ChatMessage.objects.create(
                session=session,
                role="user",
                content=question
            )

            if document_id is not None:
                get_object_or_404(
                    Documents,
                    id=document_id,
                    workspace_id=workspace_id,
                )

            history = list(
                session.messages.order_by('created_at').values_list('role', 'content')
            )[:-1]

            from .services.chat import ask_question

            answer = ask_question(
                workspace_id=workspace_id,
                question=question,
                document_id=document_id,
                history=history
            )

            ChatMessage.objects.create(
                session=session,
                role="assistant",
                content=answer
            )

            return Response(
                {
                    "answer": answer,
                    "session_id": session.id
                },
                status=status.HTTP_200_OK
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )