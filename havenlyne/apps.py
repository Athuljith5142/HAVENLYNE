from django.apps import AppConfig

class HavenlyneConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'havenlyne'

    def ready(self):
        import havenlyne.signals



# def ready(self):
#     import havenlyne.signals
