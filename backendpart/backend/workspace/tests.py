from django.contrib.auth import get_user_model
from django.utils import timezone
from datetime import timedelta
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Workspace, WorkspaceMembership, WorkspaceJoinRequest, WorkspaceInvitation


User = get_user_model()


class WorkspaceMembershipTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(username="owner", email="owner@example.com", password="Pass!234")
        self.member = User.objects.create_user(username="member", email="member@example.com", password="Pass!234")
        self.other = User.objects.create_user(username="other", email="other@example.com", password="Pass!234")
        self.workspace = Workspace.objects.create(owner=self.owner, title="Team")
        WorkspaceMembership.objects.create(workspace=self.workspace, user=self.owner, role="owner")

    def authenticate(self, user):
        self.client.force_authenticate(user=user)

    def test_owner_membership_and_workspace_access(self):
        self.authenticate(self.owner)
        response = self.client.get(f"/workspace/{self.workspace.id}/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data["is_owner"])

    def test_unauthenticated_workspace_access_is_rejected(self):
        self.client.force_authenticate(user=None)
        response = self.client.get(f"/workspace/{self.workspace.id}/")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_duplicate_pending_join_request_is_rejected(self):
        self.workspace.join_requests_enabled = True
        self.workspace.save(update_fields=["join_requests_enabled"])
        self.authenticate(self.member)
        first = self.client.post(f"/workspace/{self.workspace.id}/join-requests/")
        second = self.client.post(f"/workspace/{self.workspace.id}/join-requests/")
        self.assertEqual(first.status_code, status.HTTP_201_CREATED)
        self.assertEqual(second.status_code, status.HTTP_400_BAD_REQUEST)

    def test_existing_member_cannot_request_join(self):
        WorkspaceMembership.objects.create(workspace=self.workspace, user=self.member, role="member")
        self.workspace.join_requests_enabled = True
        self.workspace.save(update_fields=["join_requests_enabled"])
        self.authenticate(self.member)
        response = self.client.post(f"/workspace/{self.workspace.id}/join-requests/")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_owner_can_approve_request_and_create_membership(self):
        join_request = WorkspaceJoinRequest.objects.create(
            workspace=self.workspace,
            user=self.member,
            status="pending",
        )
        self.authenticate(self.owner)
        response = self.client.post(
            f"/workspace/{self.workspace.id}/join-requests/{join_request.id}/approve/"
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(
            WorkspaceMembership.objects.filter(
                workspace=self.workspace,
                user=self.member,
                role="member",
            ).exists()
        )

    def test_non_owner_cannot_resolve_request(self):
        join_request = WorkspaceJoinRequest.objects.create(
            workspace=self.workspace,
            user=self.member,
            status="pending",
        )
        self.authenticate(self.other)
        response = self.client.post(
            f"/workspace/{self.workspace.id}/join-requests/{join_request.id}/reject/"
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_owner_cannot_remove_owner_membership(self):
        membership = WorkspaceMembership.objects.get(workspace=self.workspace, user=self.owner)
        self.authenticate(self.owner)
        response = self.client.delete(
            f"/workspace/{self.workspace.id}/members/{membership.id}/"
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_normal_member_cannot_add_member(self):
        WorkspaceMembership.objects.create(workspace=self.workspace, user=self.member, role="member")
        self.authenticate(self.member)
        response = self.client.post(
            f"/workspace/{self.workspace.id}/members/",
            {"user_id": self.other.id},
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_owner_invitation_does_not_create_active_membership(self):
        self.authenticate(self.owner)
        response = self.client.post(
            f"/workspace/{self.workspace.id}/members/",
            {"user_id": self.member.id},
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertFalse(
            WorkspaceMembership.objects.filter(
                workspace=self.workspace,
                user=self.member,
            ).exists()
        )
        self.assertEqual(
            WorkspaceInvitation.objects.filter(
                workspace=self.workspace,
                invitee=self.member,
                status="PENDING",
            ).count(),
            1,
        )

    def test_invitee_accepts_and_activates_membership(self):
        invitation = WorkspaceInvitation.objects.create(
            workspace=self.workspace,
            invitee=self.member,
            invited_by=self.owner,
            expires_at=timezone.now() + timedelta(days=7),
        )
        self.authenticate(self.member)
        response = self.client.post(
            f"/workspace/invitations/{invitation.id}/accept/"
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(
            WorkspaceMembership.objects.filter(
                workspace=self.workspace,
                user=self.member,
                role="member",
            ).exists()
        )

    def test_another_user_cannot_accept_invitation(self):
        invitation = WorkspaceInvitation.objects.create(
            workspace=self.workspace,
            invitee=self.member,
            invited_by=self.owner,
            expires_at=timezone.now() + timedelta(days=7),
        )
        self.authenticate(self.other)
        response = self.client.post(
            f"/workspace/invitations/{invitation.id}/accept/"
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_requester_can_withdraw_pending_join_request(self):
        join_request = WorkspaceJoinRequest.objects.create(
            workspace=self.workspace,
            user=self.member,
            status="pending",
        )
        self.authenticate(self.member)
        response = self.client.post(
            f"/workspace/{self.workspace.id}/my-request/withdraw/"
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        join_request.refresh_from_db()
        self.assertEqual(join_request.status, "withdrawn")
