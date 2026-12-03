from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from django.db.models import Q

from .models import User
from .serializers import LoginSerializer, RegisterSerializer, UserlistSerializer, UserprofileSerializer


@api_view(['POST'])
@permission_classes([AllowAny])
def register_view(request):
    serializer = RegisterSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    user = serializer.save()
    refresh = RefreshToken.for_user(user)

    return Response(
        {
            'status': 'success',
            'message': 'Account created successfully',
            'user': UserprofileSerializer(user).data,
            'access': str(refresh.access_token),
            'refresh': str(refresh),
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def User_list_view(request):
    queryset = User.objects.filter(id=request.user.id)
    serializer = UserlistSerializer(queryset, many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([AllowAny])
def Login_view(request):
    serializer = LoginSerializer(data=request.data, context={'request': request})
    if not serializer.is_valid():
        errors = serializer.errors
        if isinstance(errors, dict) and 'non_field_errors' in errors:
            return Response({'detail': errors['non_field_errors'][0]}, status=status.HTTP_401_UNAUTHORIZED)
        return Response(errors, status=status.HTTP_400_BAD_REQUEST)

    user = serializer.validated_data['user']
    refresh = RefreshToken.for_user(user)
    return Response(
        {
            'status': 'success',
            'user': UserprofileSerializer(user).data,
            'refresh': str(refresh),
            'access': str(refresh.access_token),
        },
        status=status.HTTP_200_OK,
    )


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_view(request):
    refresh_token = request.data.get('refresh')
    if not refresh_token:
        return Response({'detail': 'Refresh token is required.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        token = RefreshToken(refresh_token)
        token.blacklist()
    except TokenError:
        return Response({'detail': 'Invalid refresh token.'}, status=status.HTTP_400_BAD_REQUEST)

    return Response({'status': 'success', 'message': 'Logged out successfully.'}, status=status.HTTP_205_RESET_CONTENT)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def profile_view(request):
    user = request.user
    serializer = UserprofileSerializer(user)
    return Response(
        {
            'status': 'success',
            'message': 'user fetched successfully',
            'data': serializer.data,
        },
        status=status.HTTP_200_OK,
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_search_view(request):
    query = (request.query_params.get('q') or '').strip()
    if len(query) < 2:
        return Response([], status=status.HTTP_200_OK)

    queryset = User.objects.filter(
        Q(username__icontains=query) |
        Q(first_name__icontains=query) |
        Q(last_name__icontains=query)
    ).filter(is_active=True).exclude(id=request.user.id).order_by('username')[:20]

    serializer = UserprofileSerializer(queryset, many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)

     