from datetime import timedelta

from django.db import models
from django.utils import timezone
from accounts.models import User




class Workspace(models.Model):
    owner = models.ForeignKey(User , on_delete=models.CASCADE , related_name='workspaces')
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    join_requests_enabled = models.BooleanField(default=False)
    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title


class WorkspaceMembership(models.Model):
    OWNER = "owner"
    MEMBER = "member"
    ROLE_CHOICES = (
        (OWNER, "Owner"),
        (MEMBER, "Member"),
    )

    workspace = models.ForeignKey(
        Workspace,
        on_delete=models.CASCADE,
        related_name="memberships",
    )
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="workspace_memberships",
    )
    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default=MEMBER)
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=("workspace", "user"),
                name="unique_workspace_membership",
            ),
        ]

    def __str__(self):
        return f"{self.user.username} - {self.workspace.title}"


class WorkspaceJoinRequest(models.Model):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    WITHDRAWN = "withdrawn"
    STATUS_CHOICES = (
        (PENDING, "Pending"),
        (APPROVED, "Approved"),
        (REJECTED, "Rejected"),
        (WITHDRAWN, "Withdrawn"),
    )

    workspace = models.ForeignKey(
        Workspace,
        on_delete=models.CASCADE,
        related_name="join_requests",
    )
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="workspace_join_requests",
    )
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default=PENDING)
    requested_at = models.DateTimeField(auto_now_add=True)
    resolved_at = models.DateTimeField(null=True, blank=True)
    resolved_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="resolved_workspace_join_requests",
    )

    class Meta:
        indexes = [
            models.Index(fields=("workspace", "status")),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=("workspace", "user"),
                condition=models.Q(status="pending"),
                name="unique_pending_workspace_join_request",
            ),
        ]

    def __str__(self):
        return f"{self.user.username} -> {self.workspace.title} ({self.status})"


class WorkspaceInvitation(models.Model):
    PENDING = "PENDING"
    ACCEPTED = "ACCEPTED"
    REJECTED = "REJECTED"
    CANCELLED = "CANCELLED"
    EXPIRED = "EXPIRED"
    STATUS_CHOICES = (
        (PENDING, "Pending"),
        (ACCEPTED, "Accepted"),
        (REJECTED, "Rejected"),
        (CANCELLED, "Cancelled"),
        (EXPIRED, "Expired"),
    )

    workspace = models.ForeignKey(
        Workspace,
        on_delete=models.CASCADE,
        related_name="invitations",
    )
    invitee = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="workspace_invitations",
    )
    invited_by = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="sent_workspace_invitations",
    )
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default=PENDING)
    expires_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)
    responded_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("-created_at",)
        indexes = [
            models.Index(fields=("invitee", "status")),
            models.Index(fields=("workspace", "status")),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=("workspace", "invitee"),
                condition=models.Q(status="PENDING"),
                name="unique_pending_workspace_invitation",
            ),
        ]

    def save(self, *args, **kwargs):
        if not self.expires_at:
            self.expires_at = timezone.now() + timedelta(days=7)
        super().save(*args, **kwargs)

    def expire_if_needed(self):
        if self.status == self.PENDING and self.expires_at <= timezone.now():
            self.status = self.EXPIRED
            self.responded_at = timezone.now()
            self.save(update_fields=["status", "responded_at"])
        return self.status

    def __str__(self):
        return f"{self.invitee.username} -> {self.workspace.title} ({self.status})"


class Notification(models.Model):
    WORKSPACE_INVITATION_RECEIVED = "WORKSPACE_INVITATION_RECEIVED"
    INVITATION_ACCEPTED = "INVITATION_ACCEPTED"
    INVITATION_REJECTED = "INVITATION_REJECTED"
    INVITATION_CANCELLED = "INVITATION_CANCELLED"
    JOIN_REQUEST_RECEIVED = "JOIN_REQUEST_RECEIVED"
    JOIN_REQUEST_APPROVED = "JOIN_REQUEST_APPROVED"
    JOIN_REQUEST_REJECTED = "JOIN_REQUEST_REJECTED"
    MEMBER_JOINED = "MEMBER_JOINED"
    MEMBER_REMOVED = "MEMBER_REMOVED"
    DISCUSSION_MESSAGE = "DISCUSSION_MESSAGE"
    DISCUSSION_MENTION = "DISCUSSION_MENTION"
    DISCUSSION_REPLY = "DISCUSSION_REPLY"

    recipient = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    sender = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="sent_notifications",
    )
    workspace = models.ForeignKey(
        Workspace,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="notifications",
    )
    event_type = models.CharField(max_length=40)
    title = models.CharField(max_length=200)
    message = models.TextField()
    link = models.CharField(max_length=255, blank=True)
    event_key = models.CharField(max_length=255, unique=True, null=True, blank=True)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    read_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("-created_at",)
        indexes = [
            models.Index(fields=("recipient", "is_read", "-created_at")),
        ]

    def __str__(self):
        return f"{self.recipient.username}: {self.title}"


class WorkspaceDiscussionMessage(models.Model):
    workspace = models.ForeignKey(
        Workspace,
        on_delete=models.CASCADE,
        related_name="discussion_messages",
    )
    sender = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="workspace_discussion_messages",
    )
    parent = models.ForeignKey(
        "self",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="replies",
    )
    content = models.TextField()
    client_message_id = models.CharField(max_length=128, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("created_at",)
        indexes = [
            models.Index(fields=("workspace", "-created_at")),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=("workspace", "sender", "client_message_id"),
                condition=models.Q(client_message_id__gt=""),
                name="unique_workspace_discussion_client_message",
            ),
        ]

    def __str__(self):
        return f"{self.sender.username}: {self.content[:40]}"


class WorkspaceDiscussionReadMarker(models.Model):
    workspace = models.ForeignKey(
        Workspace,
        on_delete=models.CASCADE,
        related_name="discussion_read_markers",
    )
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="workspace_discussion_read_markers",
    )
    last_read_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=("workspace", "user"),
                name="unique_workspace_discussion_read_marker",
            ),
        ]



