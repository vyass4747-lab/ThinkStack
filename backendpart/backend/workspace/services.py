from django.db import transaction

from .models import Notification


def create_notification(*, recipient, event_type, title, message, sender=None,
                        workspace=None, link="", event_key=None):
    def create():
        Notification.objects.get_or_create(
            recipient=recipient,
            event_key=event_key,
            defaults={
                "sender": sender,
                "workspace": workspace,
                "event_type": event_type,
                "title": title,
                "message": message,
                "link": link,
            },
        )

    if event_key is None:
        return transaction.on_commit(create)
    transaction.on_commit(create)
