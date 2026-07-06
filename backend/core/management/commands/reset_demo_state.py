from django.core.management import BaseCommand, call_command


class Command(BaseCommand):
    help = "Resetea el estado de la base de datos y carga datos ficticios para entorno demo."

    def handle(self, *args, **options):
        self.stdout.write("Reseteando base de datos para demo...")
        call_command("flush", "--noinput")
        call_command("seed_data")
        call_command("seed_operations")
        self.stdout.write(self.style.SUCCESS("Demo reset completado."))
