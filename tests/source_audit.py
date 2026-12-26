"""Compare both landing files to the raw XES via a second parser."""

import csv
import json
from collections import defaultdict
from pathlib import Path
from xml.etree import ElementTree as ET

ITEM = [
    "concept:name",
    "Purchasing Document",
    "Item",
    "Item Type",
    "GR-Based Inv. Verif.",
    "Goods Receipt",
    "Source",
    "Purch. Doc. Category name",
    "Company",
    "Spend classification text",
    "Spend area text",
    "Sub spend area text",
    "Vendor",
    "Name",
    "Document Type",
    "Item Category",
]
EVENT = [
    "concept:name",
    "time:timestamp",
    "org:resource",
    "User",
    "Cumulative net worth (EUR)",
]


def check():
    paths, documents, ids = set(), set(), set()
    groups = defaultdict(set)
    total = ties = 0
    with (
        open("data/i.csv", encoding="utf8", newline="") as a,
        open("data/e.csv", encoding="utf8", newline="") as b,
    ):
        items, events = csv.reader(a), csv.reader(b)
        assert next(items) == [
            "id",
            "doc",
            "item",
            "kind",
            "iv",
            "gr",
            "sys",
            "family",
            "company",
            "class",
            "area",
            "category",
            "vendor",
            "alias",
            "dtype",
            "scenario",
        ]
        assert next(events) == [
            "id",
            "seq",
            "activity",
            "stamp",
            "actor",
            "usr",
            "amount",
        ]
        stream = ET.iterparse("data/source.xes", events=("start", "end"))
        _, root = next(stream)
        for tag, node in stream:
            if tag != "end" or node.tag != "trace":
                continue
            attrs = {x.get("key"): x.get("value", "") for x in node if x.tag != "event"}
            row = [attrs.get(k, "") for k in ITEM]
            case, doc = row[:2]
            assert next(items) == row and case not in ids, case
            ids.add(case)
            documents.add(doc)
            path = []
            last = ""
            for seq, event in enumerate(node.iterfind("event"), 1):
                attrs = {x.get("key"): x.get("value", "") for x in event}
                fields = [attrs.get(k, "") for k in EVENT]
                assert next(events) == [case, str(seq), *fields], (case, seq)
                act, stamp, _, usr, _ = fields
                assert stamp.endswith("Z") and stamp >= last, (case, seq)
                ties += stamp == last
                last = stamp
                total += 1
                path.append(act)
                if (
                    act in {"Change Price", "Change Quantity"}
                    and usr.startswith("user")
                    and stamp.startswith("2018-")
                ):
                    groups[doc, stamp, usr, act].add(case)
            paths.add(tuple(path))
            root.clear()
        assert next(items, None) is next(events, None) is None
    assert (len(ids), len(documents), total, len(paths)) == (
        251734,
        76349,
        1595923,
        11973,
    )
    assert (len(groups), max(map(len, groups.values()))) == (23383, 159)
    return {
        "items": len(ids),
        "documents": len(documents),
        "events": total,
        "variants": len(paths),
        "ties": ties,
        "signatures": len(groups),
    }


if __name__ == "__main__":
    result = check()
    print(result)
    Path("reports/source-audit.json").write_text(json.dumps(result, indent=2))
