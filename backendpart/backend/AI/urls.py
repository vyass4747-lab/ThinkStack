from django.urls import path
from .views import ChatView

urlpatterns = [
    path(
        "workspace/<int:workspace_id>/chat/",
        ChatView.as_view(),
        name="chat"
    ),
]