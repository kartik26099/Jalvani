import unittest
from unittest.mock import patch

import api


class ApiTests(unittest.TestCase):
    def setUp(self):
        api.cache.clear()
        gemini = patch.object(api, "gemini_key", return_value=None)
        gemini.start()
        self.addCleanup(gemini.stop)
        self.client = api.app.test_client()
        for name in ("remote", "weather"):
            mock = patch.object(api, name, return_value=None)
            setattr(self, name, mock.start())
            self.addCleanup(mock.stop)

    def test_archive_and_assistant_when_upstreams_fail(self):
        result = self.client.get("/api/data").get_json()
        self.assertEqual(result["source"], "Historical CSV")
        self.assertEqual(result["latest"], {"day": "2024-10-05", "value": 6.2})
        self.assertEqual(len(result["stations"]), 62)
        response = self.client.post("/api/query", json={"question":"Current water levels"})
        self.assertEqual(response.status_code, 503)
        self.assertNotIn("answer", response.get_json())

    def test_area_and_gemini(self):
        areas = self.client.get("/api/areas").get_json()
        village = next(a for a in areas if a["name"] == "Otur" and a["district"] == "Pune")
        params = {"area": village["id"], "district": "Pune"}
        data = self.client.get("/api/data", query_string=params).get_json()
        self.assertEqual({s["name"] for s in data["stations"]}, {"Otur"})
        self.assertEqual(self.client.get("/api/data", query_string={**params, "district":"Nagpur"}).status_code, 400)
        with patch.object(api, "gemini_key", return_value="test"), patch.object(api.requests, "post") as post:
            post.return_value.json.return_value = {"candidates":[{"content":{"parts":[{"text":"Gemini reply"}]}}]}
            response = self.client.post("/api/query", json={**params, "question":"Rainfall forecast",
                "history":["I grow rice", "How much land?"]})
            self.assertEqual(response.get_json(), {"answer":"Gemini reply"})
            body = post.call_args.kwargs["json"]
            self.assertIn("Otur", body["system_instruction"]["parts"][1]["text"])
            self.assertEqual([x["role"] for x in body["contents"]], ["user","model","user"])
            post.return_value.status_code = 429
            self.assertEqual(self.client.post("/api/query", json={"question":"Help"}).status_code, 429)

    def test_latest_time_per_site_and_signed_daily_mean(self):
        self.remote.side_effect = lambda district, source: [
            api.reading("A", 18, 74, "2026-12-11T15:00:00", -3),
            api.reading("A", 18, 74, "2026-12-11T10:00:00", -1),
        ] if source == "India-WRIS" else []
        result = self.client.get("/api/data").get_json()
        self.assertEqual(result["source"], "India-WRIS")
        self.assertEqual(result["latest"]["value"], -2)
        self.assertEqual(result["stations"][0]["value"], -3)
        archived = self.client.get("/api/data?archive=1").get_json()
        self.assertEqual(archived["source"], "Historical CSV")

    def test_seasonal_weighting(self):
        rows = [{"day":"2022-12-31","value":10}, {"day":"2023-01-02","value":10},
                {"day":"2024-07-01","value":20}]
        self.assertIsNone(api.seasonal_estimate(rows[:2], api.date(2028, 1, 1)))
        self.assertLess(api.seasonal_estimate(rows, api.date(2028, 1, 1)), 11)
        self.assertGreater(api.seasonal_estimate(rows, api.date(2028, 7, 1)), 19)
        self.assertIsInstance(api.seasonal_estimate(rows, api.date(2028, 2, 29)), float)

    @patch.object(api.requests, "post")
    def test_number_only(self, post):
        tomorrow = api.india_today() + api.timedelta(days=1)
        payload = dict(district="Pune", area="Pune|Junnar|Village|Otur", date=str(tomorrow))
        def lookup(**changes):
            return self.client.post("/api/reading", json={**payload, **changes})
        self.assertEqual(lookup(time="12:00").status_code, 400)
        self.assertEqual(lookup(date="2024-10-06").status_code, 400)
        self.assertEqual(lookup(date=str(api.india_today())).status_code, 400)
        self.assertEqual(lookup(date="2035-02-31").status_code, 400)
        post.assert_not_called()
        with patch.object(api, "gemini_key", return_value="test"):
            def respond(value):
                post.return_value.json.return_value = {"candidates":[{"content":{"parts":[{"text":value}]}}]}
            expected = api.seasonal_estimate(api.area_rows[payload["area"]], tomorrow)
            respond(str(expected))
            self.assertEqual(lookup().get_json(), expected)
            for value in (str(expected + 1), str(expected) + " metres"):
                respond(value)
                self.assertEqual(lookup().status_code, 502)

    def test_supabase_and_validation(self):
        self.remote.side_effect = lambda district, source: [
            api.reading("B", 18, 74, "2026-09-02", 4)
        ] if source == "Supabase" else []
        self.assertEqual(self.client.get("/api/data").get_json()["source"], "Supabase")
        self.assertEqual(self.client.get("/api/data?district=Unknown").status_code, 400)
        self.assertEqual(self.client.post("/api/query", json={"question": " "}).status_code, 400)
        self.assertEqual(self.client.get("/api/data", headers={"Origin": "https://example.org"}).status_code, 403)


if __name__ == "__main__":
    unittest.main()
