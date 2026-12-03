from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView, TokenVerifyView

from .views import (
    Login_view,
    User_list_view,
    logout_view,
    profile_view,
    register_view,
    user_search_view,
)

urlpatterns = [
    path('', view=User_list_view, name='user-list'),
    path('register/', view=register_view, name='register'),
    path('login/', view=Login_view, name='login'),
    path('logout/', view=logout_view, name='logout'),
    path('profile/', view=profile_view, name='profile'),
    path('search/', view=user_search_view, name='user-search'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('token/verify/', TokenVerifyView.as_view(), name='token_verify'),
]
