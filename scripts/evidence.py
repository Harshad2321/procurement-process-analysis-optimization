"""Frozen exhibits and within-route contrasts, with document-clustered standard errors."""

import json
import math
from pathlib import Path

import duckdb

c = duckdb.connect("data/mart.db", read_only=True)
c.execute("set timezone='UTC'")


def get(sql):
    return c.execute(sql).fetchall()


e = {}
e["workload"] = get(Path("scripts/workload.sql").read_text())[0]
multi = Path("scripts/multiple.sql").read_text()
e["episodes"] = get(
    "select count(distinct id),count(*),median(ir_clear_days),median(signed_gr_ir_days) from ("
    + multi
    + ")"
)[0]
print(e["episodes"])
for dim in [
    "route",
    "category",
    "company",
    "cohort",
    "vendor",
    "control",
    "recon",
    "intervention",
]:
    e[dim] = (
        get(f"""select coalesce({dim},'Unspecified'),count(*),count(hit),count(*) filter(where hit=0),sum(touches),median(days),median(ir_days),countif(edits>0),sum(po)
    from cases group by all order by 4 desc,1 limit 50""")
    )
e["base"] = get(
    "select count(*),sum(n),count(distinct doc),sum(touches),median(days),count(hit),sum(hit),countif(delta>1),countif(comparable) from cases"
)[0]
e["edges"] = get(
    """select prev,activity,count(*),median(gap),round(sum(gap),5) from events where prior_ts>='2017-01-01' and not suspect group by all order by 5 desc limit 20"""
)
e["paths"] = get(
    """select route,variant,path,count(*) n from cases group by route,variant,path qualify row_number() over(partition by route order by count(*) desc,variant)=1 order by route"""
)
e["thresholds"] = (
    get("""select category='Labels' labels,count(*),countif(cycle_raw between 0 and 60),sum(hit),countif(cycle_raw between 0 and 120)
 from cases where mature and opened<'2018-09-01' and category is not null group by all order by 1""")
)
e["activity"] = get(
    """select activity,count(*),countif(possible_copy),countif(usr like 'user%'),countif(suspect) from events group by all order by 2 desc"""
)
e["control"] = get(
    "select control,count(*),countif(cancels>0),countif(ni>1),countif(ng=0) from cases group by all order by 2 desc"
)
e["concentration"] = get(
    "with a as (select vendor,count(*) n,sum(po) u from cases group by vendor) select sum(n),sum(u) from (from a order by n desc,vendor limit 10)"
)
e["sensitivity"] = get(
    "select countif(delta>0),countif(delta>1),countif(delta>10),countif(delta>100),countif(delta>1 and control!='No sequence flag') from cases"
)
# Contrast a document's contribution to the two sample rates. Sandwich variance
# includes covariance when both arms occur on one purchase order.
for name, arm, subset in [
    ("labels", "category='Labels'", "category is not null"),
    ("amend", "edits>0", "cancels=0"),
    ("trade", "edits>0", "cancels=0 and category='Trading products (old structure)'"),
]:
    rows = get(f"""select doc,countif({arm}),sum(if({arm},hit,0)),countif(not ({arm})),sum(if({arm},0,hit))
    from cases where mature and route='Flexible GR' and {subset} group by doc""")
    n1, h1, n0, h0 = [sum(v) for v in list(zip(*rows))[1:]]
    d = len(rows)
    p, q = h1 / n1, h0 / n0
    se = math.sqrt(
        d
        / (d - 1)
        * sum(((h - p * n) / n1 - (j - q * m) / n0) ** 2 for _, n, h, m, j in rows)
    )
    e[name] = [d, n1, h1, n0, h0, p, q, p - q, p - q - 1.96 * se, p - q + 1.96 * se]
Path("reports/evidence.json").write_text(
    json.dumps(e, default=float, indent=2, ensure_ascii=False), encoding="utf8"
)
for k in [
    "paths",
    "thresholds",
    "control",
    "concentration",
    "sensitivity",
    "labels",
    "amend",
    "trade",
]:
    print(k, str(e[k]).encode("ascii", "replace"))
