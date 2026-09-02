from django.db import models
from workspace.models import Workspace
from accounts.models import User


class Documents(models.Model):
    uploadedby = models.ForeignKey(User , on_delete=models.CASCADE , related_name='documents')
    workspace = models.ForeignKey(Workspace , on_delete=models.CASCADE , related_name='documents')
    file = models.FileField(upload_to='documents/')
    title = models.CharField(max_length=200)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    extracted_text = models.TextField(blank=True , null= True)

    summary = models.TextField(blank=True , null=True)

    processing_status = models.CharField(max_length=50 , default='uploaded')

    def __str__(self):
        return self.title
