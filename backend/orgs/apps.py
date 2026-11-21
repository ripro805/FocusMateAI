from django.apps import AppConfig


class OrgsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'orgs'
    verbose_name = 'Organizations & Classrooms'

    def ready(self):
        import orgs.signals  # noqa
