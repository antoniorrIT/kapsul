"""
Crea el superusuario de administración si no existe.

Lee las credenciales de variables de entorno (nunca del código):
    DJANGO_SUPERUSER_EMAIL, DJANGO_SUPERUSER_PASSWORD

Si el usuario ya existe no lo modifica, para no pisar una contraseña
cambiada después desde /admin. Se ejecuta en el build de Vercel.
"""

import os

from django.core.management.base import BaseCommand

from apps.accounts.models import User


class Command(BaseCommand):
    help = "Crea el superusuario definido en DJANGO_SUPERUSER_EMAIL/PASSWORD si no existe"

    def handle(self, *args, **options):
        email = os.getenv("DJANGO_SUPERUSER_EMAIL", "").strip().lower()
        password = os.getenv("DJANGO_SUPERUSER_PASSWORD", "")
        if not email or not password:
            self.stdout.write("ensure_superuser: variables no definidas; se omite.")
            return
        user = User.objects.filter(email=email).first()
        if user:
            if not (user.is_staff and user.is_superuser):
                user.is_staff = user.is_superuser = True
                user.save(update_fields=["is_staff", "is_superuser"])
                self.stdout.write(f"ensure_superuser: {email} ahora es administrador.")
            else:
                self.stdout.write(f"ensure_superuser: {email} ya existe; no se modifica.")
            return
        User.objects.create_superuser(email, password, first_name="Admin")
        self.stdout.write(self.style.SUCCESS(f"ensure_superuser: creado {email}"))
