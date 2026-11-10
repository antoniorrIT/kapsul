"""
Crea un usuario de demostración con prendas y looks de ejemplo (los de Figma).

    python manage.py seed_demo
"""

from datetime import date, timedelta

from django.core.management.base import BaseCommand
from django.db import transaction

from apps.accounts.models import User
from apps.outfits.models import Outfit, WearLog
from apps.wardrobe.models import Garment

EMAIL = "demo@kapsul.app"
PASSWORD = "Kapsul2026!"

ALL = ["spring", "summer", "autumn", "winter"]
MID = ["spring", "autumn"]

GARMENTS = [
    # nombre, categoría, hex, color, abrigo, temporadas, ocasiones
    ("Camiseta Básica Oversize", "top", "#111111", "Negro", 1, ["summer"], ["casual"]),
    ("Camiseta Básica Blanca", "top", "#F5F5F5", "Blanco", 1, ALL, ["casual", "sport"]),
    ("Camisa Oxford Azul", "top", "#3B82F6", "Azul", 2, MID, ["work", "formal"]),
    ("Sudadera Capucha Gris", "top", "#6B7280", "Gris", 2, MID, ["casual"]),
    ("Jersey Punto Beige", "top", "#D4B896", "Beige", 3, ["winter"], ["casual", "work"]),
    ("Pantalón Cargo Negro", "bottom", "#111111", "Negro", 2, ALL, ["casual"]),
    ("Pantalón Cargo Slim", "bottom", "#D4B896", "Beige", 2, ALL, ["casual", "work"]),
    ("Vaquero Recto", "bottom", "#1E3A8A", "Azul marino", 2, ALL, ["casual"]),
    ("Pantalón de Traje Gris", "bottom", "#6B7280", "Gris", 2, ALL, ["work", "formal"]),
    ("Zapatillas Urban Blancas", "shoes", "#F5F5F5", "Blanco", 1, ALL, ["casual"]),
    ("Zapatillas Court Blancas", "shoes", "#F5F5F5", "Blanco", 1, ALL, ["casual", "sport"]),
    ("Botas Chelsea Marrón", "shoes", "#7C4A2D", "Marrón", 2, ["autumn", "winter"], ["casual", "work"]),
    ("Chaqueta Vaquera", "outerwear", "#1E3A8A", "Azul marino", 2, MID, ["casual"]),
    ("Abrigo Lana Negro", "outerwear", "#111111", "Negro", 3, ["winter"], ["work", "formal", "casual"]),
]

LOOKS = [
    ("Fin de semana relajado", ["Camiseta Básica Oversize", "Pantalón Cargo Slim", "Zapatillas Court Blancas"], 4),
    ("Café y paseo", ["Sudadera Capucha Gris", "Vaquero Recto", "Zapatillas Urban Blancas"], 8),
    ("Día de compras", ["Camiseta Básica Blanca", "Pantalón Cargo Negro", "Zapatillas Urban Blancas"], None),
]


class Command(BaseCommand):
    help = "Crea el usuario demo@kapsul.app con prendas y looks de ejemplo"

    def add_arguments(self, parser):
        parser.add_argument(
            "--if-missing",
            action="store_true",
            help="No hace nada si el usuario demo ya existe (para el build de Vercel)",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        if options["if_missing"] and User.objects.filter(email=EMAIL).exists():
            self.stdout.write("Usuario demo ya existe; no se modifica.")
            return
        User.objects.filter(email=EMAIL).delete()
        user = User.objects.create_user(
            EMAIL,
            PASSWORD,
            first_name="Antonio",
            city="Sevilla",
            latitude=37.383,
            longitude=-5.973,
        )
        by_name = {}
        for name, cat, hex_, color, warmth, seasons, occasions in GARMENTS:
            by_name[name] = Garment.objects.create(
                owner=user,
                name=name,
                category=cat,
                color_hex=hex_,
                color_name=color,
                warmth=warmth,
                seasons=seasons,
                occasions=occasions,
            )
        today = date.today()
        for name, pieces, days_ago in LOOKS:
            outfit = Outfit.objects.create(owner=user, name=name, occasion="casual", is_favorite=True)
            outfit.garments.set([by_name[p] for p in pieces])
            if days_ago is not None:
                worn = today - timedelta(days=days_ago)
                WearLog.objects.create(owner=user, outfit=outfit, date=worn)
                outfit.times_worn, outfit.last_worn_at = 1, worn
                outfit.save()
                for p in pieces:
                    g = by_name[p]
                    g.times_worn += 1
                    g.last_worn_at = worn
                    g.save()
        self.stdout.write(self.style.SUCCESS(f"Usuario demo creado: {EMAIL} / {PASSWORD}"))
