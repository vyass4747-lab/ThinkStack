from django.contrib.auth import get_user_model
from unittest.mock import patch
from rest_framework import status
from rest_framework.test import APITestCase

from workspace.models import Workspace, WorkspaceMembership
from .models import ChatSession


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
        WorkspaceMembership.objects.create(workspace=self.workspace, user=self.member, role="member")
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
