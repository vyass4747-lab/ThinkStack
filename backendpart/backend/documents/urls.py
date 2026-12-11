from django.urls import path
from .views import *

urlpatterns = [

    path('', DocumentView.as_view(), name='documents'),
    path('workspace/<int:pk>/', WorkspaceSpecificDocument.as_view(), name='workspace-documents'),
    path('workspace/<int:pk>/document/<int:document_pk>/', SingleDocument.as_view(), name='workspace-retrieve'),
    path('workspace/<int:pk>/document/<int:document_pk>/delete/', deleteDocument.as_view(), name='workspace-delete'),
    path('workspace/<int:pk>/document/<int:document_pk>/download/', DownloadDocument.as_view(), name='workspace-document-download'),
]