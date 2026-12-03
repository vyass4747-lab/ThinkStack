from rest_framework import serializers
from .models import Note

class NotesSerializer(serializers.ModelSerializer):
    author = serializers.SerializerMethodField()

    class Meta:
        model = Note
        fields = [
            'id',
            'workspace',
            'title',
            'content',
            'author',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'workspace',
            'author',
            'created_at',
            'updated_at',
        ]

    def get_author(self, obj):
        if obj.createdby_id is None:
            return None
        return {
            'id': obj.createdby_id,
            'username': obj.createdby.username,
            'first_name': obj.createdby.first_name,
            'last_name': obj.createdby.last_name,
            'name': obj.createdby.get_full_name() or obj.createdby.username,
        }

