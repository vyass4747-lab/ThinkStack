from django.urls import path
from .views import *

urlpatterns = [
    path('', WorkspaceView.as_view(), name='workspace-list-create'),
    path('discover/', DiscoverWorkspaceView.as_view(), name='workspace-discover'),
    path('<int:id>/join-requests/', WorkspaceJoinRequestView.as_view(), name='workspace-join-requests'),
    path('<int:id>/join-requests/<int:request_id>/approve/', ApproveJoinRequestView.as_view(), name='workspace-join-approve'),
    path('<int:id>/join-requests/<int:request_id>/reject/', RejectJoinRequestView.as_view(), name='workspace-join-reject'),
    path('<int:id>/my-request/', MyJoinRequestView.as_view(), name='workspace-my-request'),
    path('<int:id>/my-request/withdraw/', WithdrawJoinRequestView.as_view(), name='workspace-my-request-withdraw'),
    path('<int:id>/members/', WorkspaceMemberView.as_view(), name='workspace-members'),
    path('<int:id>/members/<int:membership_id>/', WorkspaceMemberDetailView.as_view(), name='workspace-member-detail'),
    path('invitations/', MyInvitationView.as_view(), name='my-invitations'),
    path('invitations/<int:invitation_id>/accept/', AcceptInvitationView.as_view(), name='invitation-accept'),
    path('invitations/<int:invitation_id>/reject/', RejectInvitationView.as_view(), name='invitation-reject'),
    path('<int:id>/invitations/', WorkspaceInvitationView.as_view(), name='workspace-invitations'),
    path('<int:id>/invitations/<int:invitation_id>/cancel/', CancelInvitationView.as_view(), name='invitation-cancel'),
    path('<int:id>/invitations/<int:invitation_id>/resend/', ResendInvitationView.as_view(), name='invitation-resend'),
    path('<int:id>/', WorkspaceCRUD.as_view(), name='workspace-retrieve-update-destroy'),
]
