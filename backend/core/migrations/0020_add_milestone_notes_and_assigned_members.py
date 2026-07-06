from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0019_seed_test_data"),
    ]

    operations = [
        migrations.AddField(
            model_name="milestone",
            name="notes",
            field=models.TextField(blank=True, default="", verbose_name="Notas / observaciones"),
        ),
        migrations.AddField(
            model_name="milestone",
            name="assigned_members",
            field=models.ManyToManyField(
                blank=True,
                related_name="milestones",
                to="core.teammember",
                verbose_name="Personal asignado",
            ),
        ),
    ]
