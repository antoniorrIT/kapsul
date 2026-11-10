from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models


class UserManager(BaseUserManager):
    """Gestor de usuarios que usa el email como identificador."""

    use_in_migrations = True

    def _create_user(self, email, password, **extra):
        if not email:
            raise ValueError("El email es obligatorio")
        email = self.normalize_email(email).lower()
        user = self.model(email=email, **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, email, password=None, **extra):
        extra.setdefault("is_staff", False)
        extra.setdefault("is_superuser", False)
        return self._create_user(email, password, **extra)

    def create_superuser(self, email, password=None, **extra):
        extra.setdefault("is_staff", True)
        extra.setdefault("is_superuser", True)
        return self._create_user(email, password, **extra)


class User(AbstractUser):
    """Usuario de Kapsul. Inicia sesión con email."""

    class Style(models.TextChoices):
        CASUAL = "casual", "Casual"
        MINIMAL = "minimal", "Minimalista"
        CLASSIC = "classic", "Clásico"
        STREET = "street", "Urbano"
        SPORTY = "sporty", "Deportivo"

    username = None
    email = models.EmailField("email", unique=True)

    # Preferencias usadas por el generador de outfits
    city = models.CharField("ciudad", max_length=120, blank=True)
    latitude = models.FloatField(null=True, blank=True)
    longitude = models.FloatField(null=True, blank=True)
    preferred_style = models.CharField(
        "estilo preferido", max_length=20, choices=Style.choices, default=Style.CASUAL
    )
    avatar = models.ImageField(upload_to="avatars/", null=True, blank=True, max_length=500)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []

    objects = UserManager()

    def __str__(self):
        return self.email
