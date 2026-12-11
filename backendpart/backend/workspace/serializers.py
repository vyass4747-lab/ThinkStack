from rest_framework import serializers
from .models import (
    Workspace,
    WorkspaceMembership,
    WorkspaceJoinRequest,
    WorkspaceInvitation,
    Notification,
    WorkspaceDiscussionMessage,
    WorkspaceDiscussionReadMarker,
)


class WorkspaceSerializer(serializers.ModelSerializer):
    is_owner = serializers.SerializerMethodField()
    role = serializers.SerializerMethodField()
    member_count = serializers.SerializerMethodField()

    class Meta:
        model = Workspace
        fields = [
            "id",
            "title",
            "description",
            "join_requests_enabled",
            "owner",
            "created_at",
            "updated_at",
            "is_owner",
            "role",
            "member_count",
        ]
        read_only_fields = [
            "owner",
            "created_at",
            "updated_at",
            "is_owner",
            "role",
            "member_count",
        ]

    def get_is_owner(self, obj):
        request = self.context.get("request")
        return bool(request and request.user.is_authenticated and obj.owner_id == request.user.id)

    def get_role(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return None
        membership = obj.memberships.filter(user=request.user).only("role").first()
        return membership.role if membership else None

    def get_member_count(self, obj):
        return obj.memberships.count()


class MembershipUserSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()

    class Meta:
        from django.contrib.auth import get_user_model
        model = get_user_model()
        fields = ["id", "username", "first_name", "last_name", "email", "name"]

    def get_name(self, obj):
        return obj.get_full_name() or obj.username


class WorkspaceMembershipSerializer(serializers.ModelSerializer):
    user = MembershipUserSerializer(read_only=True)

    class Meta:
        model = WorkspaceMembership
        fields = ["id", "user", "role", "joined_at"]
        read_only_fields = ["id", "user", "role", "joined_at"]


class WorkspaceJoinRequestSerializer(serializers.ModelSerializer):
    user = MembershipUserSerializer(read_only=True)

    class Meta:
        model = WorkspaceJoinRequest
        fields = [
            "id",
            "user",
            "status",
            "requested_at",
            "resolved_at",
            "resolved_by",
        ]
        read_only_fields = fields


class WorkspaceInvitationSerializer(serializers.ModelSerializer):
    workspace = WorkspaceSerializer(read_only=True)
    invitee = MembershipUserSerializer(read_only=True)
    invited_by = MembershipUserSerializer(read_only=True)

    class Meta:
        model = WorkspaceInvitation
        fields = [
            "id",
            "workspace",
            "invitee",
            "invited_by",
            "status",
            "expires_at",
            "created_at",
            "responded_at",
        ]
        read_only_fields = fields


class NotificationSerializer(serializers.ModelSerializer):
    sender_name = serializers.SerializerMethodField()
    workspace_title = serializers.SerializerMethodField()

    class Meta:
        model = Notification
        fields = [
            "id",
            "event_type",
            "title",
            "message",
            "link",
            "is_read",
            "created_at",
            "read_at",
            "sender_name",
            "workspace_title",
        ]
        read_only_fields = fields

    def get_sender_name(self, obj):
        if obj.sender_id is None:
            return None
        return obj.sender.get_full_name() or obj.sender.username

    def get_workspace_title(self, obj):
        return obj.workspace.title if obj.workspace_id else None


class WorkspaceDiscussionMessageSerializer(serializers.ModelSerializer):
    sender = MembershipUserSerializer(read_only=True)
    reply_count = serializers.IntegerField(read_only=True, required=False)
    can_manage = serializers.SerializerMethodField()

    class Meta:
        model = WorkspaceDiscussionMessage
        fields = [
            "id",
            "workspace",
            "sender",
            "parent",
            "content",
            "client_message_id",
            "created_at",
            "updated_at",
            "reply_count",
            "can_manage",
        ]
        read_only_fields = [
            "id",
            "workspace",
            "sender",
            "created_at",
            "updated_at",
            "reply_count",
            "can_manage",
        ]

    def validate_content(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Message cannot be empty.")
        if len(value) > 5000:
            raise serializers.ValidationError("Message cannot exceed 5000 characters.")
        return value

    def validate_parent(self, value):
        if value is None:
            return value
        workspace = getattr(self.context.get("workspace"), "id", None)
        if workspace is not None and value.workspace_id != workspace:
            raise serializers.ValidationError("Reply parent must belong to this workspace.")
        return value

    def get_can_manage(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        return (
            obj.sender_id == request.user.id
            or obj.workspace.owner_id == request.user.id
        )