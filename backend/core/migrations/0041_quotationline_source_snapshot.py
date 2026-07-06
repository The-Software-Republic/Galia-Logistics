from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0040_add_tariff_currency"),
    ]

    operations = [
        migrations.AddField(
            model_name="quotationline",
            name="source_tariff",
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="quotation_lines", to="core.tariff", verbose_name="Source tariff"),
        ),
        migrations.AddField(
            model_name="quotationline",
            name="source_tariff_line",
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="quotation_lines", to="core.tariffline", verbose_name="Source tariff line"),
        ),
        migrations.AddField(
            model_name="quotationline",
            name="is_manual_override",
            field=models.BooleanField(db_index=True, default=False, verbose_name="Manual override"),
        ),
    ]
