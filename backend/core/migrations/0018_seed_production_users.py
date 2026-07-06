"""
Migración de datos histórica.
NOTA: en rama demo se incluyen usuarios ficticios.
"""
from django.db import migrations


def create_production_users(apps, schema_editor):
    User = apps.get_model("core", "User")

    users = [
        {
            "username": "demo.admin01",
            "email": "demo.admin01@galia.local",
            "first_name": "Alex",
            "last_name": "Sierra",
            "role": "ADMIN",
            "password": "DemoAdmin#2026",
            "is_staff": True,
            "is_superuser": True,
        },
        {
            "username": "demo.admin02",
            "email": "demo.admin02@galia.local",
            "first_name": "Nora",
            "last_name": "Campos",
            "role": "ADMIN",
            "password": "DemoAdmin#2026",
            "is_staff": True,
            "is_superuser": True,
        },
        {
            "username": "demo.admin03",
            "email": "demo.admin03@galia.local",
            "first_name": "Bruno",
            "last_name": "Paredes",
            "role": "ADMIN",
            "password": "DemoAdmin#2026",
            "is_staff": True,
            "is_superuser": True,
        },
        {
            "username": "demo.admin04",
            "email": "demo.admin04@galia.local",
            "first_name": "Irene",
            "last_name": "Vargas",
            "role": "ADMIN",
            "password": "DemoAdmin#2026",
            "is_staff": True,
            "is_superuser": True,
        },
        {
            "username": "demo.admin05",
            "email": "demo.admin05@galia.local",
            "first_name": "Leo",
            "last_name": "Rivas",
            "role": "ADMIN",
            "password": "DemoAdmin#2026",
            "is_staff": True,
            "is_superuser": True,
        },
        {
            "username": "demo.admin06",
            "email": "demo.admin06@galia.local",
            "first_name": "Sara",
            "last_name": "Mora",
            "role": "ADMIN",
            "password": "DemoAdmin#2026",
            "is_staff": True,
            "is_superuser": True,
        },
        {
            "username": "demo.admin07",
            "email": "demo.admin07@galia.local",
            "first_name": "Mario",
            "last_name": "Luna",
            "role": "ADMIN",
            "password": "DemoAdmin#2026",
            "is_staff": True,
            "is_superuser": True,
        },
        {
            "username": "demo.admin08",
            "email": "demo.admin08@galia.local",
            "first_name": "Clara",
            "last_name": "Soto",
            "role": "ADMIN",
            "password": "DemoAdmin#2026",
            "is_staff": True,
            "is_superuser": True,
        },
    ]

    from django.contrib.auth.hashers import make_password

    for user_data in users:
        password = user_data.pop("password")
        if not User.objects.filter(username=user_data["username"]).exists():
            User.objects.create(
                **user_data,
                password=make_password(password),
                commission_rate=0,
            )


def remove_production_users(apps, schema_editor):
    User = apps.get_model("core", "User")
    usernames = [
        "demo.admin01", "demo.admin02", "demo.admin03", "demo.admin04",
        "demo.admin05", "demo.admin06", "demo.admin07", "demo.admin08",
    ]
    User.objects.filter(username__in=usernames).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0017_add_client_account_manager"),
    ]

    operations = [
        migrations.RunPython(create_production_users, remove_production_users),
    ]
