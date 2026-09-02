from django.urls import path
from .views import *

urlpatterns = [
    path('', WorkspaceView.as_view(), name='workspace-list-create'),
    path('<int:id>/', WorkspaceCRUD.as_view(), name='workspace-retrieve-update-destroy'),
]
