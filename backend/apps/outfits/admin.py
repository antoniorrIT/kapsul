from django.contrib import admin

from .models import Outfit


@admin.register(Outfit)
class OutfitAdmin(admin.ModelAdmin):
    list_display = ["__str__", "owner", "occasion", "is_favorite", "times_worn", "created_at"]
    list_filter = ["occasion", "is_favorite"]
    filter_horizontal = ["garments"]
