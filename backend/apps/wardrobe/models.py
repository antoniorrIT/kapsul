from django.conf import settings
from django.contrib.postgres.fields import ArrayField
from django.db import models


class Category(models.TextChoices):
    TOP = "top", "Parte de arriba"
    BOTTOM = "bottom", "Parte de abajo"
    DRESS = "dress", "Vestido / mono"
    OUTERWEAR = "outerwear", "Abrigo / chaqueta"
    SHOES = "shoes", "Calzado"
    ACCESSORY = "accessory", "Accesorio"


class Occasion(models.TextChoices):
    CASUAL = "casual", "Casual"
    WORK = "work", "Trabajo"
    FORMAL = "formal", "Formal"
    SPORT = "sport", "Deporte"
    PARTY = "party", "Fiesta"


class Season(models.TextChoices):
    SPRING = "spring", "Primavera"
    SUMMER = "summer", "Verano"
    AUTUMN = "autumn", "Otoño"
    WINTER = "winter", "Invierno"


class Warmth(models.IntegerChoices):
    LIGHT = 1, "Ligera"
    MEDIUM = 2, "Media"
    WARM = 3, "Abrigada"


class Garment(models.Model):
    """Una prenda digitalizada del armario del usuario."""

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="garments"
    )
    name = models.CharField("nombre", max_length=80)
    category = models.CharField("categoría", max_length=20, choices=Category.choices)
    # Color dominante (hex) — se calcula en el cliente a partir de la foto recortada
    color_hex = models.CharField("color", max_length=7, default="#000000")
    color_name = models.CharField("nombre del color", max_length=40, blank=True)
    warmth = models.PositiveSmallIntegerField(
        "abrigo", choices=Warmth.choices, default=Warmth.MEDIUM
    )
    # Campos de array nativos de PostgreSQL
    occasions = ArrayField(
        models.CharField(max_length=20, choices=Occasion.choices),
        default=list,
        blank=True,
    )
    seasons = ArrayField(
        models.CharField(max_length=20, choices=Season.choices),
        default=list,
        blank=True,
    )
    brand = models.CharField("marca", max_length=60, blank=True)
    image = models.ImageField("foto", upload_to="garments/%Y/%m/", null=True, blank=True, max_length=500)

    times_worn = models.PositiveIntegerField(default=0)
    last_worn_at = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["owner", "category"])]

    def __str__(self):
        return f"{self.name} ({self.get_category_display()})"
