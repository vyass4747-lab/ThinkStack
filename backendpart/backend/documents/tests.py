from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework import status
from rest_framework.test import APITestCase

from workspace.models import Workspace, WorkspaceMembership
from .models import Documents


User = get_user_model()


class DocumentAuthorizationTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(username="owner", email="owner@example.com", password="Pass!234")
        self.member = User.objects.create_user(username="member", email="member@example.com", password="Pass!234")
        self.workspace = Workspace.objects.create(owner=self.owner, title="Team")
        for user, role in ((self.owner, "owner"), (self.member, "member")):
            WorkspaceMembership.objects.create(workspace=self.workspace, user=user, role=role)

    def test_member_can_upload_and_uploader_is_authenticated_user(self):
        self.client.force_authenticate(user=self.member)
        response = self.client.post("/documents/", {
            "workspace": self.workspace.id,
            "title": "Plan",
            "file": SimpleUploadedFile("plan.txt", b"content", content_type="text/plain"),
        }, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        document = Documents.objects.get(id=response.data["id"])
        self.assertEqual(document.uploadedby, self.member)

    def test_member_can_download_another_member_document(self):
        document = Documents.objects.create(
            workspace=self.workspace,
            uploadedby=self.owner,
            title="Shared",
            file=SimpleUploadedFile("shared.txt", b"content", content_type="text/plain"),
        )
        self.client.force_authenticate(user=self.member)
        response = self.client.get(
            f"/documents/workspace/{self.workspace.id}/document/{document.id}/"
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_member_cannot_delete_another_member_document(self):
        document = Documents.objects.create(
            workspace=self.workspace,
            uploadedby=self.owner,
            title="Shared",
            file=SimpleUploadedFile("shared.txt", b"content", content_type="text/plain"),
        )
        self.client.force_authenticate(user=self.member)
        response = self.client.delete(
            f"/documents/workspace/{self.workspace.id}/document/{document.id}/delete/"
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_removed_member_cannot_download_document(self):
        membership = WorkspaceMembership.objects.get(
            workspace=self.workspace,
            user=self.member,
        )
        document = Documents.objects.create(
            workspace=self.workspace,
            uploadedby=self.owner,
            title="Shared",
            file=SimpleUploadedFile("shared.txt", b"content", content_type="text/plain"),
        )
        membership.delete()
        self.client.force_authenticate(user=self.member)
        response = self.client.get(
            f"/documents/workspace/{self.workspace.id}/document/{document.id}/download/"
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_cross_workspace_document_download_is_rejected(self):
        other_owner = User.objects.create_user(
            username="other",
            email="other@example.com",
            password="Pass!234",
        )
        other_workspace = Workspace.objects.create(owner=other_owner, title="Private")
        WorkspaceMembership.objects.create(
            workspace=other_workspace,
            user=other_owner,
            role="owner",
        )
        document = Documents.objects.create(
            workspace=other_workspace,
            uploadedby=other_owner,
            title="Private",
            file=SimpleUploadedFile("private.txt", b"secret", content_type="text/plain"),
        )
        self.client.force_authenticate(user=self.member)
        response = self.client.get(
            f"/documents/workspace/{other_workspace.id}/document/{document.id}/download/"
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
