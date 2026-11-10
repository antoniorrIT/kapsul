from rest_framework.test import APITestCase


class ApiFlowTests(APITestCase):
    def auth(self, email="u@kapsul.app"):
        r = self.client.post(
            "/api/auth/register/",
            {"email": email, "password": "Armario2026!", "first_name": "Ana"},
            format="json",
        )
        self.assertEqual(r.status_code, 201, r.data)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {r.data['access']}")

    def test_login(self):
        self.auth()
        self.client.credentials()
        r = self.client.post(
            "/api/auth/login/", {"email": "u@kapsul.app", "password": "Armario2026!"}, format="json"
        )
        self.assertEqual(r.status_code, 200)
        self.assertIn("access", r.data)

    def test_requires_auth(self):
        self.assertEqual(self.client.get("/api/wardrobe/garments/").status_code, 401)

    def test_full_flow(self):
        self.auth()
        ids = []
        for name, cat, color in [
            ("Camisa", "top", "#FFFFFF"),
            ("Pantalón", "bottom", "#222222"),
            ("Botas", "shoes", "#5A3A22"),
        ]:
            r = self.client.post(
                "/api/wardrobe/garments/",
                {"name": name, "category": cat, "color_hex": color, "occasions": "casual,work"},
            )
            self.assertEqual(r.status_code, 201, r.data)
            self.assertEqual(r.data["occasions"], ["casual", "work"])
            ids.append(r.data["id"])

        r = self.client.post(
            "/api/outfits/generate/", {"temperature": 20, "occasion": "work"}, format="json"
        )
        self.assertEqual(r.status_code, 200)
        self.assertTrue(r.data["suggestions"])

        r = self.client.post("/api/outfits/", {"name": "Lunes", "garment_ids": ids}, format="json")
        self.assertEqual(r.status_code, 201, r.data)
        oid = r.data["id"]
        r = self.client.post(f"/api/outfits/{oid}/favorite/")
        self.assertTrue(r.data["is_favorite"])
        r = self.client.post(f"/api/outfits/{oid}/wear/")
        self.assertEqual(r.data["times_worn"], 1)
        self.assertEqual(len(self.client.get("/api/outfits/?favorite=1").data), 1)

        me = self.client.get("/api/auth/me/").data
        self.assertEqual(me["stats"], {"garments": 3, "outfits": 1, "favorites": 1})

    def test_cannot_use_other_users_garments(self):
        self.auth("a@kapsul.app")
        g = self.client.post(
            "/api/wardrobe/garments/", {"name": "X", "category": "top", "color_hex": "#000000"}
        ).data["id"]
        self.auth("b@kapsul.app")
        r = self.client.post("/api/outfits/", {"garment_ids": [g, g]}, format="json")
        self.assertEqual(r.status_code, 400)
        self.assertEqual(self.client.get(f"/api/wardrobe/garments/{g}/").status_code, 404)

    def test_wear_is_idempotent_and_stats(self):
        self.auth()
        ids = [
            self.client.post(
                "/api/wardrobe/garments/", {"name": n, "category": c, "color_hex": "#000000"}
            ).data["id"]
            for n, c in [("A", "top"), ("B", "bottom")]
        ]
        oid = self.client.post("/api/outfits/", {"garment_ids": ids}, format="json").data["id"]
        self.client.post(f"/api/outfits/{oid}/wear/")
        r = self.client.post(f"/api/outfits/{oid}/wear/")
        self.assertEqual(r.data["times_worn"], 1)
        self.assertTrue(r.data["worn_today"])
        s = self.client.get("/api/stats/").data
        self.assertEqual(s["usage_ratio"], 1.0)
        self.assertEqual(s["wears_last_30_days"], 1)
        self.assertEqual(len(s["history"]), 1)

    def test_delete_garment_removes_incomplete_outfits(self):
        self.auth()

        def g(name, cat):
            return self.client.post(
                "/api/wardrobe/garments/", {"name": name, "category": cat, "color_hex": "#000000"}
            ).data["id"]

        top, bottom, shoes, top2 = g("A", "top"), g("B", "bottom"), g("C", "shoes"), g("D", "top")
        look2 = self.client.post("/api/outfits/", {"garment_ids": [top2, bottom]}, format="json").data["id"]
        look3 = self.client.post(
            "/api/outfits/", {"garment_ids": [top, bottom, shoes]}, format="json"
        ).data["id"]
        self.client.post(f"/api/outfits/{look2}/wear/")

        # La API indica cuántos looks usan la prenda
        self.assertEqual(self.client.get(f"/api/wardrobe/garments/{bottom}/").data["outfits_count"], 2)

        r = self.client.delete(f"/api/wardrobe/garments/{bottom}/")
        self.assertEqual(r.status_code, 204)
        self.assertEqual(self.client.get(f"/api/wardrobe/garments/{bottom}/").status_code, 404)
        # El look de 2 prendas queda incompleto -> se borra (con su historial)
        self.assertEqual(self.client.get(f"/api/outfits/{look2}/").status_code, 404)
        # El de 3 prendas sigue con 2
        self.assertEqual(len(self.client.get(f"/api/outfits/{look3}/").data["garments"]), 2)
        self.assertEqual(self.client.get("/api/stats/").data["wears_last_30_days"], 0)


class EnsureSuperuserTests(APITestCase):
    def test_creates_once_and_does_not_reset_password(self):
        import os
        from unittest import mock

        from django.core.management import call_command

        from apps.accounts.models import User

        env = {"DJANGO_SUPERUSER_EMAIL": "Admin@Kapsul.app", "DJANGO_SUPERUSER_PASSWORD": "Primera-123!"}
        with mock.patch.dict(os.environ, env):
            call_command("ensure_superuser", stdout=open(os.devnull, "w"))
        admin = User.objects.get(email="admin@kapsul.app")
        self.assertTrue(admin.is_superuser and admin.is_staff)
        admin.set_password("Cambiada-456!")
        admin.save()
        with mock.patch.dict(os.environ, {**env, "DJANGO_SUPERUSER_PASSWORD": "Otra-789!"}):
            call_command("ensure_superuser", stdout=open(os.devnull, "w"))
        admin.refresh_from_db()
        self.assertTrue(admin.check_password("Cambiada-456!"))
