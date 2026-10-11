from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from rest_framework.views import APIView

from workspace.models import Workspace
from documents.models import Documents
from django.shortcuts import get_object_or_404

from .models import ChatSession, ChatMessage
from .serializers import ChatSerializer
from .services.chat import ask_question


class ChatView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, workspace_id):

        workspace = get_object_or_404(
            Workspace,
            id=workspace_id,
            owner=request.user
        )

        serializer = ChatSerializer(data=request.data)

        if serializer.is_valid():

            question = serializer.validated_data['question']
            document_id = serializer.validated_data.get('document_id')

            # =========================
            # GET OR CREATE CHAT SESSION
            # =========================

            session = ChatSession.objects.filter(
                user=request.user,
                workspace=workspace
            ).order_by('-updated_at').first()

            if session is None:
                session = ChatSession.objects.create(
                    user=request.user,
                    workspace=workspace
                )

            # =========================
            # SAVE USER MESSAGE
            # =========================

            ChatMessage.objects.create(
                session=session,
                role="user",
                content=question
            )

            # =========================
            # VERIFY DOCUMENT
            # =========================

            if document_id is not None:

                get_object_or_404(
                    Documents,
                    id=document_id,
                    workspace_id=workspace_id,
                    uploadedby=request.user
                )

            # =========================
            # ASK RAG
            # =========================

            answer = ask_question(
                workspace_id=workspace_id,
                question=question,
                document_id=document_id
            )

            # =========================
            # SAVE ASSISTANT MESSAGE
            # =========================

            ChatMessage.objects.create(
                session=session,
                role="assistant",
                content=answer
            )

            # =========================
            # RESPONSE
            # =========================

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