from django.test import TestCase


class HealthTests(TestCase):
    def test_health_ok(self):
        resp = self.client.get('/api/health/')
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertEqual(body['status'], 'ok')
        self.assertEqual(body['service'], 'angelscloud-api')
