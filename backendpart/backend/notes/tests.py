from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from workspace.models import Workspace, WorkspaceMembership
from .models import Note


User = get_user_model()


class NoteAuthorizationTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(username="owner", email="owner@example.com", password="Pass!234")
        self.member = User.objects.create_user(username="member", email="member@example.com", password="Pass!234")
        self.other = User.objects.create_user(username="other", email="other@example.com", password="Pass!234")
        self.workspace = Workspace.objects.create(owner=self.owner, title="Team")
        for user, role in ((self.owner, "owner"), (self.member, "member")):
            WorkspaceMembership.objects.create(workspace=self.workspace, user=user, role=role)

    def test_member_can_create_note_with_authenticated_author(self):
        self.client.force_authenticate(user=self.member)
        response = self.client.post("/notes/", {
            "workspace": self.workspace.id,
            "title": "Meeting",
            "content": "Agenda",
        })
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        note = Note.objects.get(id=response.data["id"])
        self.assertEqual(note.createdby, self.member)
        self.assertEqual(note.workspace, self.workspace)

    def test_member_cannot_edit_another_member_note(self):
        note = Note.objects.create(
            workspace=self.workspace,
            createdby=self.owner,
            title="Owner note",
            content="Secret",
        )
        self.client.force_authenticate(user=self.member)
        response = self.client.patch(f"/notes/{note.id}/", {"title": "Changed"})
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_cross_workspace_note_access_is_rejected(self):
        other_workspace = Workspace.objects.create(owner=self.other, title="Private")
        WorkspaceMembership.objects.create(workspace=other_workspace, user=self.other, role="owner")
        note = Note.objects.create(
            workspace=other_workspace,
            createdby=self.other,
            title="Private",
            content="No access",
        )
        self.client.force_authenticate(user=self.member)
        response = self.client.get(f"/notes/{note.id}/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_removed_member_cannot_access_workspace_note(self):
        note = Note.objects.create(
            workspace=self.workspace,
            createdby=self.owner,
            title="Shared",
            content="Visible to members",
        )
        membership = WorkspaceMembership.objects.get(
            workspace=self.workspace,
            user=self.member,
        )
        membership.delete()
        self.client.force_authenticate(user=self.member)
        response = self.client.get(f"/notes/{note.id}/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
