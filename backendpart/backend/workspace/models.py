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



