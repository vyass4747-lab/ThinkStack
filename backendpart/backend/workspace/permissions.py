from rest_framework.permissions import BasePermission


def is_workspace_member(user, workspace):
    if not user or not user.is_authenticated:
        return False
    return workspace.memberships.filter(user=user).exists()


def is_workspace_owner(user, workspace):
    if not user or not user.is_authenticated:
        return False
    return workspace.owner_id == user.id


class IsWorkspaceMember(BasePermission):
    def has_permission(self, request, view):
        workspace = getattr(view, "workspace", None)
        if workspace is None:
            return True
        return is_workspace_member(request.user, workspace)

    def has_object_permission(self, request, view, obj):
        workspace = getattr(obj, "workspace", obj)
        return is_workspace_member(request.user, workspace)
