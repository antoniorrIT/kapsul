from django.contrib import admin

from .models import Garment


@admin.register(Garment)
class GarmentAdmin(admin.ModelAdmin):
    list_display = ["name", "owner", "category", "color_hex", "warmth", "times_worn"]
    list_filter = ["category", "warmth"]
    search_fields = ["name", "owner__email"]
