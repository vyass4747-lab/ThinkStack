from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ("AI", "0001_initial"),
        ("documents", "0002_documents_extracted_text_documents_processing_status_and_more"),
    ]

    operations = [
        migrations.AddField(
            model_name="chatsession",
            name="document",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name="chat_sessions",
                to="documents.documents",
            ),
        ),
    ]
