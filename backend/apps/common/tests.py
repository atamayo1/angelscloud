from django.conf import settings
from django.test import TestCase


class HealthTests(TestCase):
    def test_health_ok(self):
        resp = self.client.get('/api/health/')
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertEqual(body['status'], 'ok')
        self.assertEqual(body['service'], 'angelscloud-api')


class RootPageTests(TestCase):
    def test_root_renders_visual_portal_with_swagger_link(self):
        resp = self.client.get('/')
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, 'AngelsCloud')
        self.assertContains(resp, 'Swagger UI')
        self.assertContains(resp, '/api/docs/')
        self.assertContains(resp, '/api/schema/')
        self.assertContains(resp, settings.APP_VERSION)
