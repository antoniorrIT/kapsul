from rest_framework import serializers

from apps.wardrobe.models import Garment
from apps.wardrobe.serializers import GarmentSerializer

from .models import Outfit


class OutfitSerializer(serializers.ModelSerializer):
    garments = GarmentSerializer(many=True, read_only=True)
    garment_ids = serializers.PrimaryKeyRelatedField(
        many=True, write_only=True, source="garments", queryset=Garment.objects.none()
    )

    class Meta:
        model = Outfit
        fields = [
            "id",
            "name",
            "garments",
            "garment_ids",
            "occasion",
            "temperature",
            "score",
            "is_favorite",
            "times_worn",
            "last_worn_at",
            "worn_today",
            "created_at",
        ]
        read_only_fields = ["id", "times_worn", "last_worn_at", "created_at"]

    worn_today = serializers.SerializerMethodField()

    def get_worn_today(self, obj):
        from django.utils import timezone

        return obj.last_worn_at == timezone.localdate()

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            # Solo se pueden usar prendas propias
            self.fields["garment_ids"].child_relation.queryset = request.user.garments.all()

    def validate_garment_ids(self, value):
        if len(value) < 2:
            raise serializers.ValidationError("Un look necesita al menos 2 prendas.")
        return value


class GenerateRequestSerializer(serializers.Serializer):
    occasion = serializers.CharField(required=False, allow_blank=True)
    temperature = serializers.FloatField(required=False, allow_null=True)
    latitude = serializers.FloatField(required=False, allow_null=True)
    longitude = serializers.FloatField(required=False, allow_null=True)
    count = serializers.IntegerField(required=False, min_value=1, max_value=10, default=3)
    locked_ids = serializers.ListField(child=serializers.IntegerField(), required=False)
    exclude_ids = serializers.ListField(child=serializers.IntegerField(), required=False)
