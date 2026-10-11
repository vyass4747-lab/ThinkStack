from rest_framework import serializers

class ChatSerializer(serializers.Serializer):
    question = serializers.CharField()
    document_id = serializers.IntegerField(required = True , allow_null = True)