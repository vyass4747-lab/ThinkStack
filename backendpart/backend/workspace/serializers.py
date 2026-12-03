from rest_framework import serializers
from .models import (
    Workspace,
    WorkspaceMembership,
    WorkspaceJoinRequest,
    WorkspaceInvitation,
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