from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework.validators import UniqueValidator

from .models import User

FIELD_ALIASES = (
    ('firstName', 'first_name'),
    ('lastName', 'last_name'),
)


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    first_name = serializers.CharField(required=False, allow_blank=True, default='')
    last_name = serializers.CharField(required=False, allow_blank=True, default='')
    username = serializers.CharField(
        required=True,
        allow_blank=False,
        validators=[UniqueValidator(queryset=User.objects.all())],
    )
    email = serializers.EmailField(
        required=True,
        validators=[UniqueValidator(queryset=User.objects.all())],
    )

    class Meta:
        model = User
        fields = ['id', 'first_name', 'last_name', 'username', 'email', 'password']

    def to_internal_value(self, data):
        data = data.copy()
        for alias, field in FIELD_ALIASES:
            if alias in data and field not in data:
                data[field] = data.pop(alias)

        for field in ('email', 'username'):
            if isinstance(data.get(field), str):
                data[field] = data[field].strip()

        if isinstance(data.get('email'), str):
            data['email'] = data['email'].lower()

        return super().to_internal_value(data)

    def validate_password(self, value):
        validate_password(value)
        return value

    def validate_email(self, value):
        return value.strip().lower()

    def create(self, validated_data):
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user


class UserlistSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'first_name', 'last_name', 'email', 'createdAt', 'updated_at', 'is_verified']


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_email(self, value):
        return value.strip().lower()

    def validate(self, attrs):
        email = attrs.get('email')
        password = attrs.get('password')

        user = User.objects.filter(email__iexact=email).first()
        if user is None or not user.check_password(password):
            raise serializers.ValidationError({'non_field_errors': ['Invalid email or password']})
        if not user.is_active:
            raise serializers.ValidationError({'non_field_errors': ['Invalid email or password']})

        attrs['user'] = user
        return attrs


class UserprofileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'first_name',
            'last_name',
            'email',
            'createdAt',
            'updated_at',
            'is_verified',
        ]

