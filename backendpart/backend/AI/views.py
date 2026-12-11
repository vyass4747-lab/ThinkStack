from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from rest_framework.views import APIView

from workspace.models import Workspace
from documents.models import Documents
from django.shortcuts import get_object_or_404

from .models import ChatSession, ChatMessage
from .serializers import ChatHistoryQuerySerializer, ChatSerializer
from workspace.models import WorkspaceMembership


class ChatView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, workspace_id):
        workspace = get_object_or_404(Workspace, id=workspace_id)
        if not WorkspaceMembership.objects.filter(
            workspace=workspace,
            user=request.user,
        ).exists():
            return Response(
                {"detail": "You are not a member of this workspace."},
                status=status.HTTP_403_FORBIDDEN,
            )

        query_serializer = ChatHistoryQuerySerializer(data=request.query_params)
        if not query_serializer.is_valid():
            return Response(
                query_serializer.errors,
                status=status.HTTP_400_BAD_REQUEST,
            )

        document_id = query_serializer.validated_data.get("document_id")
        session_filter = {
            "user": request.user,
            "workspace": workspace,
        }
        if document_id is None:
            session_filter["document__isnull"] = True
        else:
            document = get_object_or_404(
                Documents,
                id=document_id,
                workspace=workspace,
            )
            session_filter["document"] = document

        session = ChatSession.objects.filter(**session_filter).order_by(
            "-updated_at"
        ).first()
        messages = []
        if session is not None:
            messages = list(
                session.messages.order_by("created_at", "id").values(
                    "id",
                    "role",
                    "content",
                )
            )

        return Response(
            {
                "session_id": session.id if session is not None else None,
                "messages": messages,
            },
            status=status.HTTP_200_OK,
        )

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

            document = None
            if document_id is not None:
                document = get_object_or_404(
                    Documents,
                    id=document_id,
                    workspace=workspace,
                )

            session_filter = {
                "user": request.user,
                "workspace": workspace,
            }
            if document is None:
                session_filter["document__isnull"] = True
            else:
                session_filter["document"] = document

            session = ChatSession.objects.filter(**session_filter).order_by(
                "-updated_at"
            ).first()

            if session is None:
                session = ChatSession.objects.create(
                    user=request.user,
                    workspace=workspace,
                    document=document,
                )

            history = list(
                session.messages.order_by("created_at", "id").values_list(
                    "role",
                    "content",
                )
            )
            ChatMessage.objects.create(
                session=session,
                role="user",
                content=question
            )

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
            session.save(update_fields=["updated_at"])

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