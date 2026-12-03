from rest_framework import serializers
from .models import Documents

class DocumentSerializer(serializers.ModelSerializer):
    uploader = serializers.SerializerMethodField()

    class Meta:
        model = Documents
        fields = [
            'id',
            'title',
            'file',
            'workspace',
            'uploader',
            'uploaded_at',
            'processing_status',
        ]
        read_only_fields = [
            'id',
            'workspace',
            'uploader',
            'uploaded_at',
            'processing_status',
        ]

    def get_uploader(self, obj):
        return {
            'id': obj.uploadedby_id,
            'username': obj.uploadedby.username,
            'first_name': obj.uploadedby.first_name,
            'last_name': obj.uploadedby.last_name,
            'name': obj.uploadedby.get_full_name() or obj.uploadedby.username,
        }

    def validate_file(self, value):
        allowedextensions = ['pdf', 'docx', 'txt']
        extension = value.name.split('.')[-1].lower()
        if extension not in allowedextensions:
            raise serializers.ValidationError("Unsupported file type. Allowed types are: PDF, DOCX, TXT.")
        if value.size > 10 * 1024 * 1024:  
            raise serializers.ValidationError("File size should not exceed 10MB.")
        return value