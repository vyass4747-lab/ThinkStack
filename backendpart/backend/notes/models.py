from django.db import models
from workspace.models import Workspace
from accounts.models import User




class Note(models.Model):
    workspace = models.ForeignKey(Workspace, on_delete=models.CASCADE, related_name='notes')
    createdby = models.ForeignKey(User , on_delete=models.CASCADE , null=True , blank=True)
    title = models.CharField(max_length=255)

    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title
