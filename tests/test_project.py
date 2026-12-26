import csv
import io
import json
import threading
import unittest
import urllib.error
import urllib.request
import zipfile
from pathlib import Path

from app.server import Handler, ThreadingHTTPServer, db, query
from scripts.ingest import extract


class Pipeline(unittest.TestCase):
    def test_parser(self):
        x = b'<log><trace><string key="concept:name" value="001"/><event><string key="concept:name" value="A &amp; B"/></event><event/></trace></log>'
        a, b = io.StringIO(), io.StringIO()
        self.assertEqual(extract(io.BytesIO(x), csv.writer(a), csv.writer(b)), (1, 2))
        self.assertIn("001,1,A & B", b.getvalue())
        self.assertIn("001,2,,", b.getvalue())

    def test_invalid_trace(self):
        with self.assertRaises(KeyError):
            extract(
                io.BytesIO(b"<log><trace/></log>"),
                csv.writer(io.StringIO()),
                csv.writer(io.StringIO()),
            )

    def test_source_controls(self):
        s = query("summary", ())
        self.assertEqual(
            [
                s[k]
                for k in [
                    "items",
                    "events",
                    "docs",
                    "paths",
                    "touches",
                    "eligible",
                    "misses",
                    "flags",
                    "tested",
                    "gaps",
                ]
            ],
            [251734, 1595923, 76349, 11973, 32911, 182690, 84176, 679, 151621, 214],
        )

    def test_routes(self):
        x = db.execute("""select countif(route='Consignment' and (hit is not null or comparable)),
         countif(route='Two way' and control like '%GR%'),countif(route='Flexible GR' and invoice<goods and control like 'IR%'),
         countif((ni>1 or cancels>0 or edits>0 or deletions>0) and comparable),
         countif(variant is null),countif((scenario='Consignment')<>(kind='Consignment')) from cases""").fetchone()
        self.assertEqual(x, (0,) * 6)

    def test_multiple(self):
        x = db.execute(
            "select count(distinct id),count(*),min(ir_clear_days) from ("
            + Path("scripts/multiple.sql").read_text()
            + ")"
        ).fetchone()
        self.assertEqual(x[:2], (44, 122))
        self.assertGreater(x[2], 0)

    def test_flags(self):
        for k, v in [("control", 679), ("recon", 214)]:
            rows = query("group", (("group", k),))
            self.assertEqual(sum(r["items"] for r in rows), 251734)
            self.assertEqual(
                sum(r["flags" if k == "control" else "gaps"] for r in rows), v
            )

    def test_trace(self):
        r = query("trace", (("case", "4508056684_00001"),))
        self.assertEqual(
            [int(x["amount"]) for x in r if x["activity"] == "Record Goods Receipt"],
            [1186867],
        )
        self.assertEqual(query("trace", (("case", "unknown"),)), [])

    def test_mart_key(self):
        self.assertEqual(
            db.execute(
                "select count(distinct (id,seq)),countif(prev is null),countif(gap<0) from events"
            ).fetchone(),
            (1595923, 251734, 0),
        )

    def test_assets(self):
        from xml.etree import ElementTree as ET

        for file in ["reports/Steering-committee.pptx", "reports/Business-case.xlsx"]:
            with zipfile.ZipFile(file) as z:
                self.assertIsNone(z.testzip())
                for n in z.namelist():
                    if n.endswith(".xml"):
                        ET.fromstring(z.read(n))
                if file.endswith("pptx"):
                    self.assertEqual(sum(n.endswith(".xlsx") for n in z.namelist()), 3)
                    for i in range(1, 20):
                        notes = z.read(f"ppt/notesSlides/notesSlide{i}.xml")
                        for token in [b"Sources", b"Notes", b"doi.org", b"buChar"]:
                            self.assertIn(token, notes)
                else:
                    for i in range(1, 6):
                        content = z.read(f"xl/worksheets/sheet{i}.xml")
                        self.assertNotIn(b't="e"', content)
                        self.assertIn(b":f>", content)


class API(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown()
        cls.srv.server_close()

    def get(self, path):
        with urllib.request.urlopen(
            f"http://127.0.0.1:{self.srv.server_port}/api/" + path
        ) as r:
            return json.load(r)

    def test_empty(self):
        self.assertEqual(self.get("summary?start=2025-01-01")["items"], 0)

    def test_filters(self):
        self.assertEqual(self.get("summary?category=Labels")["misses"], 34150)
        self.assertEqual(self.get("summary?flag=Miss")["items"], 84176)
        self.assertIsNone(self.get("summary?route=Consignment")["rate"])
        self.assertEqual(self.get("cases?sort=delta")[0]["id"], "4508056684_00001")

    def test_invalid(self):
        for q in [
            "group?group=unsupported",
            "summary?start=bad",
            "summary?start=2018-02-01&end=2018-01-01",
            "cases?sort=wrong",
        ]:
            with self.assertRaises(urllib.error.HTTPError) as e:
                self.get(q)
            self.assertEqual(e.exception.code, 400)


if __name__ == "__main__":
    unittest.main()
