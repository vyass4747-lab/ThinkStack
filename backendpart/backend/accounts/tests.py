from django.test import TestCase
from django.urls import reverse

from .models import User


class RegistrationTests(TestCase):
    register_url = reverse("register")

    def test_accepts_camel_case_name_keys(self):
        response = self.client.post(
            self.register_url,
            {
                "firstName": "Ada",
                "lastName": "Lovelace",
                "username": "ada",
                "email": "Ada@Example.com",
                "password": "Engine-1843-Analytical",
            },
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertIn("access", response.json())
        self.assertIn("refresh", response.json())

        user = User.objects.get(username="ada")
        self.assertEqual(user.first_name, "Ada")
        self.assertEqual(user.last_name, "Lovelace")
        self.assertEqual(user.email, "ada@example.com")
        self.assertTrue(user.check_password("Engine-1843-Analytical"))

    def test_accepts_snake_case_name_keys(self):
        response = self.client.post(
            self.register_url,
            {
                "first_name": "Grace",
                "last_name": "Hopper",
                "username": "grace",
                "email": "grace@example.com",
                "password": "Nanoseconds-1906!",
            },
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 201)
        user = User.objects.get(username="grace")
        self.assertEqual(user.first_name, "Grace")
        self.assertEqual(user.last_name, "Hopper")

    def test_rejects_duplicate_email_with_readable_error(self):
        payload = {
            "username": "first",
            "email": "dup@example.com",
            "password": "Nanoseconds-1906!",
        }
        self.assertEqual(
            self.client.post(
                self.register_url, payload, content_type="application/json"
            ).status_code,
            201,
        )

        response = self.client.post(
            self.register_url,
            {**payload, "username": "second", "email": "DUP@example.com"},
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.json())

    def test_rejects_weak_password(self):
        response = self.client.post(
            self.register_url,
            {
                "username": "weak",
                "email": "weak@example.com",
                "password": "12345678",
            },
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("password", response.json())


class LoginTests(TestCase):
    login_url = reverse("login")

    def setUp(self):
        self.user = User.objects.create_user(
            username="linus",
            email="linus@example.com",
            password="Kernel-1991-Torvalds",
        )

    def test_login_returns_tokens(self):
        response = self.client.post(
            self.login_url,
            {"email": "linus@example.com", "password": "Kernel-1991-Torvalds"},
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.json())

    def test_login_is_case_insensitive_for_email(self):
        response = self.client.post(
            self.login_url,
            {"email": "Linus@Example.com", "password": "Kernel-1991-Torvalds"},
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 200)

    def test_login_does_not_leak_unknown_accounts(self):
        response = self.client.post(
            self.login_url,
            {"email": "nobody@example.com", "password": "Kernel-1991-Torvalds"},
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.json(), {"detail": "Invalid email or password"})
