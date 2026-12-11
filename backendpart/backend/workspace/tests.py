from django.contrib.auth import get_user_model
from django.utils import timezone
from datetime import timedelta
from rest_framework import status
from rest_framework.test import APITestCase

from .models import (
    Workspace,
    WorkspaceMembership,
    WorkspaceJoinRequest,
    WorkspaceInvitation,
    Notification,
    WorkspaceDiscussionMessage,
    WorkspaceDiscussionReadMarker,
)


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
        with self.captureOnCommitCallbacks(execute=True):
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
        self.assertTrue(
            Notification.objects.filter(
                recipient=self.member,
                event_type=Notification.WORKSPACE_INVITATION_RECEIVED,
            ).exists()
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

    def test_join_request_creates_owner_notification(self):
        self.workspace.join_requests_enabled = True
        self.workspace.save(update_fields=["join_requests_enabled"])
        self.authenticate(self.member)
        with self.captureOnCommitCallbacks(execute=True):
            response = self.client.post(f"/workspace/{self.workspace.id}/join-requests/")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(
            Notification.objects.filter(
                recipient=self.owner,
                event_type=Notification.JOIN_REQUEST_RECEIVED,
            ).exists()
        )

    def test_notification_is_recipient_specific(self):
        Notification.objects.create(
            recipient=self.member,
            workspace=self.workspace,
            event_type=Notification.MEMBER_JOINED,
            title="Test",
            message="Member joined",
            event_key="notification:test:recipient-specific",
        )
        self.authenticate(self.other)
        response = self.client.get("/workspace/notifications/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        results = response.data.get("results", response.data) if hasattr(response.data, "get") else response.data
        self.assertEqual(results, [])

    def test_recipient_can_mark_notification_read(self):
        notification = Notification.objects.create(
            recipient=self.member,
            workspace=self.workspace,
            event_type=Notification.MEMBER_JOINED,
            title="Test",
            message="Member joined",
            event_key="notification:test:mark-read",
        )
        self.authenticate(self.member)
        response = self.client.post(
            f"/workspace/notifications/{notification.id}/read/"
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        notification.refresh_from_db()
        self.assertTrue(notification.is_read)
        self.assertIsNotNone(notification.read_at)

    def test_another_user_cannot_mark_notification_read(self):
        notification = Notification.objects.create(
            recipient=self.member,
            workspace=self.workspace,
            event_type=Notification.MEMBER_JOINED,
            title="Test",
            message="Member joined",
            event_key="notification:test:cross-user",
        )
        self.authenticate(self.other)
        response = self.client.post(
            f"/workspace/notifications/{notification.id}/read/"
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_member_can_send_and_read_discussion_message(self):
        WorkspaceMembership.objects.create(
            workspace=self.workspace,
            user=self.member,
            role="member",
        )
        self.authenticate(self.member)
        response = self.client.post(
            f"/workspace/{self.workspace.id}/discussion/",
            {"content": "Hello team", "parent": None, "client_message_id": "message-1"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        message = WorkspaceDiscussionMessage.objects.get(id=response.data["id"])
        self.assertEqual(message.sender, self.member)
        self.assertEqual(message.workspace, self.workspace)

        list_response = self.client.get(
            f"/workspace/{self.workspace.id}/discussion/"
        )
        self.assertEqual(list_response.status_code, status.HTTP_200_OK)

    def test_non_member_cannot_send_discussion_message(self):
        self.authenticate(self.member)
        response = self.client.post(
            f"/workspace/{self.workspace.id}/discussion/",
            {"content": "Hello", "parent": None, "client_message_id": "message-2"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_duplicate_client_message_id_is_not_created_twice(self):
        WorkspaceMembership.objects.create(
            workspace=self.workspace,
            user=self.member,
            role="member",
        )
        self.authenticate(self.member)
        payload = {
            "content": "Send once",
            "parent": None,
            "client_message_id": "duplicate-message",
        }
        first = self.client.post(
            f"/workspace/{self.workspace.id}/discussion/",
            payload,
            format="json",
        )
        second = self.client.post(
            f"/workspace/{self.workspace.id}/discussion/",
            payload,
            format="json",
        )
        self.assertEqual(first.status_code, status.HTTP_201_CREATED)
        self.assertEqual(second.status_code, status.HTTP_201_CREATED)
        self.assertEqual(
            WorkspaceDiscussionMessage.objects.filter(
                workspace=self.workspace,
                sender=self.member,
                client_message_id="duplicate-message",
            ).count(),
            1,
        )

    def test_member_cannot_edit_another_users_discussion_message(self):
        WorkspaceMembership.objects.create(
            workspace=self.workspace,
            user=self.member,
            role="member",
        )
        message = WorkspaceDiscussionMessage.objects.create(
            workspace=self.workspace,
            sender=self.owner,
            content="Owner message",
        )
        self.authenticate(self.member)
        response = self.client.patch(
            f"/workspace/{self.workspace.id}/discussion/{message.id}/",
            {"content": "Changed"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_reply_parent_must_belong_to_workspace(self):
        second_workspace = Workspace.objects.create(owner=self.other, title="Private")
        WorkspaceMembership.objects.create(
            workspace=self.workspace,
            user=self.member,
            role="member",
        )
        WorkspaceMembership.objects.create(
            workspace=second_workspace,
            user=self.other,
            role="owner",
        )
        foreign_parent = WorkspaceDiscussionMessage.objects.create(
            workspace=second_workspace,
            sender=self.other,
            content="Foreign",
        )
        self.authenticate(self.member)
        response = self.client.post(
            f"/workspace/{self.workspace.id}/discussion/",
            {
                "content": "Cross-workspace reply",
                "parent": foreign_parent.id,
                "client_message_id": "cross-reply",
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
