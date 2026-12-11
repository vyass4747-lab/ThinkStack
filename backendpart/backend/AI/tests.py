from django.contrib.auth import get_user_model
from unittest.mock import Mock, patch
from rest_framework import status
from rest_framework.test import APITestCase
from django.test import SimpleTestCase, TestCase

from workspace.models import Workspace, WorkspaceMembership
from documents.models import Documents
from notes.models import Note
from AI.services.chat import ask_question
from .models import ChatSession
from .rag import RAGpipeline
from .retriever.retriever import get_retriever
from langchain_core.documents import Document


User = get_user_model()


class ChatAuthorizationTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(username="owner", email="owner@example.com", password="Pass!234")
        self.member = User.objects.create_user(username="member", email="member@example.com", password="Pass!234")
        self.workspace = Workspace.objects.create(owner=self.owner, title="Team")
        WorkspaceMembership.objects.create(workspace=self.workspace, user=self.owner, role="owner")

    def test_non_member_cannot_start_chat(self):
        self.client.force_authenticate(user=self.member)
        response = self.client.post(
            f"/AI/workspace/{self.workspace.id}/chat/",
            {"question": "What is here?", "document_id": None},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_member_chat_session_is_scoped_to_member_and_workspace(self):
        WorkspaceMembership.objects.create(
            workspace=self.workspace,
            user=self.member,
            role="member",
        )
        self.client.force_authenticate(user=self.member)
        with patch("AI.services.chat.ask_question", return_value="Mock answer"):
            response = self.client.post(
                f"/AI/workspace/{self.workspace.id}/chat/",
                {"question": "What is here?", "document_id": None},
                format="json",
            )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        session = ChatSession.objects.get(id=response.data["session_id"])
        self.assertEqual(session.user, self.member)
        self.assertEqual(session.workspace, self.workspace)

    def test_removed_member_cannot_use_workspace_chat(self):
        membership = WorkspaceMembership.objects.create(
            workspace=self.workspace,
            user=self.member,
            role="member",
        )
        membership.delete()
        self.client.force_authenticate(user=self.member)
        response = self.client.post(
            f"/AI/workspace/{self.workspace.id}/chat/",
            {"question": "What is here?", "document_id": None},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)


class DocumentChatTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(
            username="doc-owner",
            email="doc-owner@example.com",
            password="Pass!234",
        )
        self.workspace = Workspace.objects.create(owner=self.owner, title="Docs")
        WorkspaceMembership.objects.create(
            workspace=self.workspace,
            user=self.owner,
            role="owner",
        )
        self.first_document = Documents.objects.create(
            uploadedby=self.owner,
            workspace=self.workspace,
            file="documents/first.txt",
            title="First document",
        )
        self.second_document = Documents.objects.create(
            uploadedby=self.owner,
            workspace=self.workspace,
            file="documents/second.txt",
            title="Second document",
        )
        self.client.force_authenticate(user=self.owner)

    def test_document_sessions_keep_history_separate_and_can_be_loaded(self):
        url = f"/AI/workspace/{self.workspace.id}/chat/"
        answers = ["First answer", "Other document answer", "Follow-up answer"]

        with patch("AI.services.chat.ask_question", side_effect=answers) as ask:
            first_response = self.client.post(
                url,
                {
                    "question": "Question for first",
                    "document_id": self.first_document.id,
                },
                format="json",
            )
            other_response = self.client.post(
                url,
                {
                    "question": "Question for second",
                    "document_id": self.second_document.id,
                },
                format="json",
            )
            follow_up_response = self.client.post(
                url,
                {
                    "question": "Follow-up for first",
                    "document_id": self.first_document.id,
                },
                format="json",
            )

        self.assertEqual(first_response.status_code, status.HTTP_200_OK)
        self.assertEqual(other_response.status_code, status.HTTP_200_OK)
        self.assertEqual(follow_up_response.status_code, status.HTTP_200_OK)
        self.assertNotEqual(
            first_response.data["session_id"],
            other_response.data["session_id"],
        )
        self.assertEqual(
            ask.call_args_list[2].kwargs["history"],
            [
                ("user", "Question for first"),
                ("assistant", "First answer"),
            ],
        )

        history_response = self.client.get(
            url,
            {"document_id": self.first_document.id},
        )
        self.assertEqual(history_response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            [message["content"] for message in history_response.data["messages"]],
            [
                "Question for first",
                "First answer",
                "Follow-up for first",
                "Follow-up answer",
            ],
        )

    def test_document_chat_rejects_documents_from_another_workspace(self):
        other_workspace = Workspace.objects.create(
            owner=self.owner,
            title="Other docs",
        )
        other_document = Documents.objects.create(
            uploadedby=self.owner,
            workspace=other_workspace,
            file="documents/outside.txt",
            title="Outside document",
        )
        response = self.client.post(
            f"/AI/workspace/{self.workspace.id}/chat/",
            {
                "question": "What is in this?",
                "document_id": other_document.id,
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)


class RetrieverFilterTests(SimpleTestCase):
    def test_workspace_and_document_filters_use_chroma_and_operator(self):
        vectorstore = Mock()
        get_retriever(vectorstore, document_id=12, workspace_id=4)

        filters = vectorstore.as_retriever.call_args.kwargs["search_kwargs"]["filter"]
        self.assertEqual(
            filters,
            {"$and": [{"workspace_id": 4}, {"document_id": 12}]},
        )

    def test_retrieval_errors_are_not_silently_treated_as_empty_context(self):
        pipeline = RAGpipeline.__new__(RAGpipeline)
        pipeline.retriver = Mock()
        pipeline.retriver.invoke.side_effect = RuntimeError("retrieval failed")

        with self.assertRaisesRegex(RuntimeError, "retrieval failed"):
            pipeline.ask("What does this document say?")

    def test_workspace_notes_and_retrieved_documents_are_labeled_in_context(self):
        pipeline = RAGpipeline.__new__(RAGpipeline)
        pipeline.retriver = Mock(
            invoke=Mock(
                return_value=[
                    Document(
                        page_content="The launch is planned for May.",
                        metadata={"filename": "workspace/plan.pdf"},
                    )
                ]
            )
        )
        pipeline.prompt = Mock()
        pipeline.prompt.invoke.return_value = "formatted prompt"
        pipeline.llm = Mock()
        pipeline.llm.invoke.return_value = Mock(content="answer")

        pipeline.ask(
            "When is the launch?",
            additional_context="[Source: Workspace note: Timeline]\nLaunch planned for May.",
        )

        context = pipeline.prompt.invoke.call_args.args[0]["context"]
        self.assertIn("[Source: plan.pdf]", context)
        self.assertIn("[Source: Workspace note: Timeline]", context)


class WorkspaceChatContextTests(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user(
            username="workspace-chat",
            email="workspace-chat@example.com",
            password="Pass!234",
        )
        self.workspace = Workspace.objects.create(owner=self.owner, title="Team")
        self.other_workspace = Workspace.objects.create(
            owner=self.owner,
            title="Another team",
        )
        self.document = Documents.objects.create(
            uploadedby=self.owner,
            workspace=self.workspace,
            file="documents/workspace.pdf",
            title="Workspace document",
        )
        Note.objects.create(
            workspace=self.workspace,
            createdby=self.owner,
            title="Team timeline",
            content="The project launch is scheduled for June.",
        )
        Note.objects.create(
            workspace=self.other_workspace,
            createdby=self.owner,
            title="Private timeline",
            content="This belongs to another workspace.",
        )

    @patch("AI.rag.RAGpipeline")
    @patch("AI.vectorstore.Load_vectorstore.load_vectorstore")
    def test_workspace_chat_receives_only_its_notes(self, load_vectorstore, rag_class):
        rag_class.return_value.ask.return_value = "answer"

        ask_question(self.workspace.id, "When is launch?")

        context = rag_class.return_value.ask.call_args.kwargs["additional_context"]
        self.assertIn("[Source: Workspace note: Team timeline]", context)
        self.assertIn("scheduled for June", context)
        self.assertNotIn("Private timeline", context)

        ask_question(
            self.workspace.id,
            "What does this document say?",
            document_id=self.document.id,
        )
        self.assertIsNone(
            rag_class.return_value.ask.call_args.kwargs["additional_context"]
        )
