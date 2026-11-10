from django.db.models import Q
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
        qs = self.request.user.garments.all()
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
