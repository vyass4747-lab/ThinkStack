from rest_framework import serializers
from .models import Documents

class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Documents
        fields = ['id','title', 'file','workspace']

    def validate_file(self, value):
        allowedextensions = ['pdf', 'docx', 'txt']
        extension = value.name.split('.')[-1].lower()
        if extension not in allowedextensions:
            raise serializers.ValidationError("Unsupported file type. Allowed types are: PDF, DOCX, TXT.")
        if value.size > 10 * 1024 * 1024:  
            raise serializers.ValidationError("File size should not exceed 10MB.")
        return value