"""Run from repository root. Stream one trace at a time, preserving source order."""

import csv
import hashlib
import json
import logging
import os
import platform
import time
from pathlib import Path

import duckdb
from lxml import etree

keys = [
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
fields = [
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
ekeys = [
    "concept:name",
    "time:timestamp",
    "org:resource",
    "User",
    "Cumulative net worth (EUR)",
]
efields = ["activity", "stamp", "actor", "usr", "amount"]


def extract(stream, items, events):
    items.writerow(fields)
    events.writerow(["id", "seq"] + efields)
    n = m = 0
    for _, trace in etree.iterparse(
        stream, events=("end",), tag="trace", resolve_entities=False, no_network=True
    ):
        attrs = {a.get("key"): a.get("value") for a in trace if a.tag != "event"}
        cid = attrs["concept:name"]
        items.writerow([attrs.get(k) for k in keys])
        n += 1
        for j, event in enumerate(trace.iterchildren("event"), 1):
            row = {a.get("key"): a.get("value") for a in event}
            events.writerow([cid, j] + [row.get(k) for k in ekeys])
            m += 1
        trace.clear()
        while trace.getprevious() is not None:
            del trace.getparent()[0]
        if n % 50000 == 0:
            logging.getLogger(__name__).info("%s items / %s events", n, m)
    return n, m


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    start = time.perf_counter()
    raw = Path("data/source.xes")
    with raw.open("rb") as src:
        sha = hashlib.file_digest(src, "sha256").hexdigest()
    if sha != "af63bc687fc4152f2123b05c3af7772b37ef3fce2d3f67f812666c9e356baae7":
        raise ValueError("Unexpected source release. Verify the XES before loading.")
    with (
        raw.open("rb") as src,
        open("data/i.csv", "w", encoding="utf8", newline="") as i,
        open("data/e.csv", "w", encoding="utf8", newline="") as e,
    ):
        counts = extract(src, csv.writer(i), csv.writer(e))
    if counts != (251734, 1595923):
        raise ValueError(counts)
    db = duckdb.connect("data/stage.db")
    db.execute("begin transaction")
    db.execute(
        "create or replace table items as select * from read_csv('data/i.csv',all_varchar=true,header=true)"
    )
    db.execute(
        """create or replace table events as select id, seq::integer seq,activity,stamp::timestamptz as ts, actor,usr,amount::decimal(22,6) amount from read_csv('data/e.csv',all_varchar=true,header=true)"""
    )
    db.execute("commit")
    db.close()
    info = {
        "sha256": sha,
        "bytes": raw.stat().st_size,
        "seconds": time.perf_counter() - start,
        "python": platform.python_version(),
        "duckdb": duckdb.__version__,
        "os": platform.platform(),
        "cpu": platform.processor(),
        "threads": os.cpu_count(),
        "counts": counts,
    }
    Path("data/ingest.json").write_text(json.dumps(info, indent=2))
    print(info)
