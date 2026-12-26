import json
import os
import time
from pathlib import Path

import duckdb

start = time.perf_counter()
data = Path("data")
tmp = data / "pending.db"
if tmp.exists():
    tmp.unlink()
db = duckdb.connect(str(tmp))
db.execute(Path("scripts/model.sql").read_text(encoding="utf8"))
check = db.execute("""select count(*),count(distinct doc),sum(n),sum(np),countif(np<>1 or route='Unknown' or id<>doc||'_'||item),
(select count(distinct activity) from events),(select count(*) from events where ts is null or activity is null) from cases""").fetchone()
if check != (251734, 76349, 1595923, 251734, 0, 42, 0):
    raise ValueError(check)
db.close()
os.replace(tmp, data / "mart.db")
info = json.loads((data / "ingest.json").read_text())
info.update(
    model_seconds=time.perf_counter() - start,
    mart_bytes=(data / "mart.db").stat().st_size,
)
Path("reports/benchmark.json").write_text(json.dumps(info, indent=2))
print(info)
