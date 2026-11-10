from django.conf import settings
from django.db import models

from apps.wardrobe.models import Garment, Occasion


class Outfit(models.Model):
    """Un look guardado: combinación de prendas del armario."""

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="outfits"
    )
    name = models.CharField("nombre", max_length=80, blank=True)
    garments = models.ManyToManyField(Garment, related_name="outfits")
    occasion = models.CharField(
        max_length=20, choices=Occasion.choices, default=Occasion.CASUAL
    )
    # Temperatura para la que se generó (informativo)
    temperature = models.FloatField(null=True, blank=True)
    score = models.FloatField(null=True, blank=True)
    is_favorite = models.BooleanField(default=False)
    times_worn = models.PositiveIntegerField(default=0)
    last_worn_at = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.name or f"Look #{self.pk}"


class WearLog(models.Model):
    """Historial: cada vez que el usuario marca un look como puesto."""

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="wear_logs"
    )
    outfit = models.ForeignKey(Outfit, on_delete=models.CASCADE, related_name="wear_logs")
    date = models.DateField()

    class Meta:
        ordering = ["-date"]
        constraints = [
            models.UniqueConstraint(fields=["outfit", "date"], name="unique_wear_per_day")
        ]
