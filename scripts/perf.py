"""Solo-user in-process latency. Warm OS cache is possible."""

import json
import statistics
import time
from pathlib import Path

from app.server import query

timings = {}
for ep, p in [
    ("summary", {}),
    ("workload", {}),
    ("group", {"group": "vendor", "sort": "misses"}),
    ("group", {"group": "variant", "sort": "items"}),
    ("edges", {}),
    ("cases", {"flag": "Miss"}),
    ("trace", {"case": "4508056684_00001"}),
]:
    key = tuple(sorted(p.items()))
    values = []
    for i in range(10):
        query.cache_clear()
        start = time.perf_counter()
        query(ep, key)
        values.append((time.perf_counter() - start) * 1000)
    start = time.perf_counter()
    for i in range(1000):
        query(ep, key)
    timings[ep + str(p)] = {
        "median_ms": statistics.median(values),
        "max_ms": max(values),
        "cache_hit_us": (time.perf_counter() - start) * 1000,
    }
Path("reports/latency.json").write_text(json.dumps(timings, indent=2))
print(timings)
