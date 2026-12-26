"""Read-only local analytics API. All SQL identifiers are fixed or allow-listed."""

import datetime as dt
import decimal
import json
import logging
import os
from functools import lru_cache
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qsl, urlsplit

import duckdb

db = duckdb.connect("data/mart.db", read_only=True, config={"threads": 4})
db.execute("set timezone='UTC'")
dims = [
    "route",
    "company",
    "vendor",
    "category",
    "cohort",
    "variant",
    "intervention",
    "recon",
    "control",
    "doc",
    "area",
    "kind",
]
flags = {
    "Miss": "hit=0",
    "Amended": "edits>0",
    "Reversed": "cancels>0",
    "No clear": "nc=0 and route<>'Consignment'",
    "Ties": "ties>0",
    "Copies": "copies>0",
    "Dates": "unusual>0",
    "Touches": "touches>0",
    "Loops": "loops+repeats>0",
    "Deleted": "deletions>0",
    "Multiple": "ni>1",
    "Blocked release": "releases>0",
}
metrics = """count(*) items,sum(n) events,count(days) cleared,median(days) p50,quantile_cont(days,.9) p90,
 count(hit) eligible,count(*) filter(where hit=0) misses,100*avg(hit) rate,countif(edits>0) amended,sum(touches) touches,
 countif(cancels>0) reversals,countif(control!='No sequence flag') flags,count(*) filter(where delta>1) gaps,
 sum(po) units,median(ir_days) ir,countif(comparable) tested"""


def rows(c, q, args=()):
    result = c.execute(q, args)
    names = [v[0] for v in result.description]
    return [dict(zip(names, r)) for r in result.fetchall()]


def filters(p):
    clauses = ["true"]
    args = []
    for key, v in p.items():
        if not v:
            continue
        if len(v) > 200:
            raise ValueError()
        if key in dims:
            clauses.append("coalesce(cast(" + key + " as varchar),'Unspecified')=?")
            args.append(v)
        elif key in ("start", "end"):
            clauses.append("opened" + (">=" if key == "start" else "<=") + "?")
            args.append(dt.date.fromisoformat(v))
        elif key == "flag":
            clauses.append(flags[v])
        elif key == "q":
            clauses.append("contains(id,?)")
            args.append(v)
        elif key == "edge":
            a, b = v.split("|")
            clauses.append(
                "id in (select id from events where prev=? and activity=? and prior_ts>='2017-01-01' and not suspect)"
            )
            args.extend([a, b])
        elif key not in ["group", "offset", "sort", "dir", "term", "case", "view"]:
            raise ValueError()
    if p.get("start") and p.get("end") and p["start"] > p["end"]:
        raise ValueError()
    return " from cases where " + " and ".join(clauses), args


@lru_cache(96)
def query(endpoint, params):
    p = dict(params)
    c = db.cursor()
    c.execute("set timezone='UTC'")
    try:
        if endpoint == "options":
            return {
                k: [
                    x[0]
                    for x in c.execute(
                        "select distinct coalesce("
                        + k
                        + ",'Unspecified') x from cases order by x"
                    ).fetchall()
                ]
                for k in [
                    "route",
                    "company",
                    "category",
                    "vendor",
                    "intervention",
                    "control",
                    "recon",
                ]
            } | {"flag": list(flags)}
        if endpoint == "trace":
            return rows(
                c,
                "select seq,ts,activity,usr,amount,gap,possible_copy,suspect from events where id=? order by ts,seq",
                [p["case"]],
            )
        where, args = filters(p)
        if endpoint == "summary":
            extra = """,count(distinct doc) docs,count(distinct variant) paths,count(distinct vendor) vendors,
            sum(copies) copies,sum(ties) ties,sum(missing) missing,sum(unusual) unusual,sum(inversions) inversions,
            countif(loops+repeats>0) looping,countif(deletions>0) deleted,countif(ni>1) multi,
            countif(nc=0 and route!='Consignment') absent,countif(releases>0) releases,median(gr_ir) grir"""
            return rows(c, "select " + metrics + extra + where, args)[0]
        if endpoint == "edges":
            return rows(
                c,
                """select prev,activity,count(*) occurrences,count(distinct id) items,median(gap) p50,
             quantile_cont(gap,.9) p90,sum(gap) total,countif(gap=0) ties from events
             where prior_ts>='2017-01-01' and not suspect and id in (select id"""
                + where
                + ") group by all order by total desc,prev,activity",
                args,
            )
        if endpoint == "cases":
            base = (
                "select id,opened,route,vendor,category,variant,n,days,edits,cancels,control,recon,po,gv,ivalue,delta,hit"
                + where
            )
            order = "id"
        elif endpoint == "group":
            k = p["group"]
            if k not in dims:
                raise ValueError()
            label = "coalesce(cast(" + k + " as varchar),'Unspecified') as label,"
            base = (
                "select "
                + label
                + ("any_value(path) as path," if k == "variant" else "")
                + metrics
                + where
                + " group by 1"
            )
            order = "label"
        else:
            raise ValueError()
        sort = p.get("sort", order)
        if sort not in [
            "id",
            "opened",
            "days",
            "n",
            "edits",
            "cancels",
            "delta",
            "label",
            "items",
            "events",
            "cleared",
            "p50",
            "p90",
            "eligible",
            "misses",
            "rate",
            "amended",
            "touches",
            "reversals",
            "flags",
            "gaps",
            "units",
            "ir",
            "tested",
        ]:
            raise ValueError()
        direction = "asc" if p.get("dir") == "asc" else "desc"
        if p.get("term") and endpoint == "group":
            base = "select * from (" + base + ") where contains(lower(label),lower(?))"
            args.append(p["term"])
        offset = max(0, int(p.get("offset", 0)))
        return rows(
            c,
            "select *,count(*) over() as records from ("
            + base
            + ") order by "
            + sort
            + " "
            + direction
            + " nulls last,"
            + order
            + " limit 51 offset ?",
            args + [offset],
        )
    finally:
        c.close()


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        u = urlsplit(self.path)
        try:
            if u.path in [
                "/",
                "/ui.js",
                "/graph.js",
                "/ui.css",
                "/finance.js",
                "/inputs.json",
            ]:
                file = u.path[1:] or "index.html"
                mime = {
                    "html": "text/html",
                    "css": "text/css",
                    "js": "application/javascript",
                    "json": "application/json",
                }[file.split(".")[-1]]
                body = Path("app", file).read_bytes()
            elif u.path.startswith("/api/"):
                data = query(
                    u.path[5:], tuple(sorted(parse_qsl(u.query, max_num_fields=30)))
                )
                body = json.dumps(
                    data,
                    default=lambda x: (
                        float(x) if isinstance(x, decimal.Decimal) else str(x)
                    ),
                ).encode()
                mime = "application/json"
            else:
                return self.send_error(404)
        except (KeyError, ValueError, OverflowError, duckdb.BinderException):
            return self.send_error(400)
        except Exception:
            logging.getLogger(__name__).exception("request")
            return self.send_error(500)
        self.send_response(200)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header(
            "Content-Security-Policy",
            "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'",
        )
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    ThreadingHTTPServer(
        (os.getenv("BIND", "127.0.0.1"), int(os.getenv("PORT", "8079"))), Handler
    ).serve_forever()
