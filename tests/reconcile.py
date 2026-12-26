"""Independent trace replay with Python, without the SQL transforms or app."""

import csv
import json
from collections import Counter
from datetime import datetime
from itertools import groupby
from pathlib import Path
from statistics import median

tot = Counter()
cycles = []
with open("data/i.csv", encoding="utf8") as a, open("data/e.csv", encoding="utf8") as b:
    for i, (key, rows) in zip(
        csv.DictReader(a),
        groupby(csv.DictReader(b), key=lambda r: r["id"]),
        strict=True,
    ):
        assert i["id"] == key
        tot["items"] += 1
        events = list(rows)
        tot["events"] += len(events)
        act = [r["activity"] for r in events]

        def first(name, events=events):
            return next(
                (
                    datetime.fromisoformat(r["stamp"])
                    for r in events
                    if r["activity"] == name
                ),
                None,
            )

        start = first("Create Purchase Order Item")
        g = first("Record Goods Receipt")
        inv = first("Record Invoice Receipt")
        end = first("Clear Invoice")
        amend = {"Change Quantity", "Change Price"}
        tot["edits"] += bool(amend.intersection(act))
        tot["touches"] += len(
            {
                (r["stamp"], r["activity"], r["usr"], r["actor"], float(r["amount"]))
                for r in events
                if r["activity"] in amend
                and r["usr"].startswith("user")
                and r["stamp"][:4] == "2018"
            }
        )
        cons = i["kind"] == "Consignment"
        required = i["gr"] == "true"
        if (
            (cons and (inv or end))
            or (end and (not inv or inv > end or (required and (not g or g > end))))
            or (i["iv"] == "true" and inv and (not g or g > inv))
        ):
            tot["flags"] += 1
        if cons:
            continue
        days = (end - start).total_seconds() / 86400 if end else None
        if days is not None:
            cycles.append(days)
        if start.year == 2018 and start.month <= 9:
            tot["eligible"] += 1
            if days is None or days > 90:
                tot["misses"] += 1
                tot["labels"] += i["category"] == "Labels"
        if any(
            x.startswith("Cancel")
            or x
            in amend
            | {
                "Record Subsequent Invoice",
                "Vendor creates debit memo",
                "Change Currency",
                "Delete Purchase Order Item",
            }
            for x in act
        ):
            continue
        if (
            act.count("Clear Invoice") != 1
            or act.count("Record Invoice Receipt") != 1
            or act.count("Record Goods Receipt") != int(required)
        ):
            continue
        if not start <= inv <= end or (required and not start <= g <= end):
            continue
        amounts = {
            r["activity"]: float(r["amount"])
            for r in events
            if r["activity"]
            in [
                "Create Purchase Order Item",
                "Record Invoice Receipt",
                "Record Goods Receipt",
            ]
        }
        if amounts["Create Purchase Order Item"] <= 0:
            continue
        tot["tested"] += 1
        tot["gaps"] += max(amounts.values()) - min(amounts.values()) > 1
tot["median"] = median(cycles)
assert tot == {
    "items": 251734,
    "events": 1595923,
    "edits": 26489,
    "touches": 32911,
    "flags": 679,
    "eligible": 182690,
    "misses": 84176,
    "labels": 34150,
    "tested": 151621,
    "gaps": 214,
    "median": 76.96944444444445,
}, tot
print(tot)
Path("reports/replay.json").write_text(json.dumps(tot, indent=2))
