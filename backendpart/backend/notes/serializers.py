from rest_framework import serializers
from .models import Note

class NotesSerializer(serializers.ModelSerializer):
    class Meta:
        model = Note
        # fields = ['title', 'content']
        fields = [
            'id',
            'workspace',
            'title',
            'content'
        ]

