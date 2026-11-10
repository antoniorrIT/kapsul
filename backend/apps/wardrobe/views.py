from django.db import transaction
from django.db.models import Count, Q
from rest_framework import viewsets
from rest_framework.decorators import api_view
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from .models import Category, Occasion, Season, Warmth
from .serializers import GarmentSerializer


class GarmentViewSet(viewsets.ModelViewSet):
    """CRUD de prendas del usuario. Filtros: ?category=top&search=camisa"""

    serializer_class = GarmentSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        qs = self.request.user.garments.annotate(outfits_count=Count("outfits"))
        category = self.request.query_params.get("category")
        search = self.request.query_params.get("search")
        if category:
            qs = qs.filter(category=category)
        if search:
            qs = qs.filter(
                Q(name__icontains=search)
                | Q(color_name__icontains=search)
                | Q(brand__icontains=search)
            )
        return qs

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    def perform_update(self, serializer):
        old_image = serializer.instance.image
        old_name = old_image.name if old_image else None
        garment = serializer.save()
        # Si se ha subido una foto nueva, se borra la anterior del almacenamiento
        if old_name and garment.image and garment.image.name != old_name:
            garment.image.storage.delete(old_name)

    @transaction.atomic
    def perform_destroy(self, instance):
        """
        Borra la prenda, su foto y los looks que se quedarían incompletos
        (con menos de 2 prendas). El historial de esos looks se borra en cascada.
        """
        outfits = list(instance.outfits.all())
        image = instance.image
        storage, image_name = (image.storage, image.name) if image else (None, None)
        instance.delete()
        for outfit in outfits:
            if outfit.garments.count() < 2:
                outfit.delete()
        if storage and image_name:
            transaction.on_commit(lambda: storage.delete(image_name))


@api_view(["GET"])
def choices(request):
    """Opciones de los selectores del formulario de prenda."""

    def as_list(enum):
        return [{"value": c.value, "label": c.label} for c in enum]

    return Response(
        {
            "categories": as_list(Category),
            "occasions": as_list(Occasion),
            "seasons": as_list(Season),
            "warmth": as_list(Warmth),
        }
    )
