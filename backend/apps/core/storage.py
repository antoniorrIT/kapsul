"""
Almacenamiento de imágenes en Vercel Blob (producción).

En Vercel el disco es efímero, así que las fotos de las prendas se suben a
Vercel Blob. El "nombre" que guarda Django en el ImageField es la URL pública
del blob, por lo que url(name) la devuelve tal cual.
En local (sin credenciales de Blob) se usa el FileSystemStorage normal.
"""

import mimetypes

from django.core.files.storage import Storage
from django.utils.deconstruct import deconstructible


@deconstructible
class VercelBlobStorage(Storage):
    def _save(self, name, content):
        from vercel.blob.sync import put_blob

        content.seek(0)
        data = content.read()
        result = put_blob(
            name,
            data,
            access="public",
            content_type=getattr(content, "content_type", None)
            or mimetypes.guess_type(name)[0]
            or "application/octet-stream",
            add_random_suffix=True,  # URL difícil de adivinar y sin colisiones
            cache_control_max_age=60 * 60 * 24 * 365,
        )
        return result.url

    def get_available_name(self, name, max_length=None):
        return name  # el sufijo aleatorio ya evita colisiones

    def exists(self, name):
        return False

    def url(self, name):
        return name

    def delete(self, name):
        if not name:
            return
        from vercel.blob.sync import delete_blob

        try:
            delete_blob(name)
        except Exception:  # noqa: BLE001 — borrar la foto no debe romper la petición
            pass

    def size(self, name):
        return 0
