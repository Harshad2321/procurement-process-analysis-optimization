"""Read-only local analytics API. All SQL identifiers are fixed or allow-listed."""

import datetime as dt
import decimal
import json
import logging
import os
from functools import lru_cache
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import BoundedSemaphore
from urllib.parse import parse_qsl, urlsplit

import duckdb

ROOT = Path(__file__).resolve().parent.parent
MART = Path(os.getenv("PROCUREMENT_MART", str(ROOT / "data/mart.db")))
db = duckdb.connect(str(MART), read_only=True, config={"threads": 4})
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
ENDPOINTS = {"workload", "options", "trace", "summary", "edges", "cases", "group"}
MAX_QUERY_CHARS = 4096
MAX_OFFSET = 251734
EXPECTED_COUNTS = (251734, 1595923)


def validate_request(endpoint, raw):
    """Reject ambiguous and excessive query parameters before using the cache."""
    if endpoint not in ENDPOINTS:
        raise ValueError("Unknown endpoint")
    if len(raw) > MAX_QUERY_CHARS:
        raise ValueError("Query too long")
    pairs = parse_qsl(
        raw,
        keep_blank_values=True,
        max_num_fields=30,
        strict_parsing=True,
        errors="strict",
    )
    if len({k for k, _ in pairs}) != len(pairs):
        raise ValueError("Duplicate query parameter")
    p = dict(pairs)
    if any(not value.strip() for value in p.values()):
        raise ValueError("Blank parameter")
    for field in ("start", "end"):
        if field in p and dt.date.fromisoformat(p[field]).isoformat() != p[field]:
            raise ValueError("Use YYYY-MM-DD")
    if "edge" in p and (p["edge"].count("|") != 1 or not all(p["edge"].split("|"))):
        raise ValueError("Invalid edge")
    if any(len(k) > 32 or len(v) > 200 for k, v in p.items()):
        raise ValueError("Parameter too long")
    if endpoint == "options":
        if p:
            raise ValueError("Options takes no filters")
    elif endpoint == "trace":
        if set(p) != {"case"}:
            raise ValueError("Trace requires a single case identifier")
    else:
        allowed = set(dims) | {"start", "end", "flag", "q", "edge"}
        if endpoint in {"cases", "group"}:
            allowed |= {"offset", "sort", "dir"}
        if endpoint == "group":
            allowed |= {"group", "term"}
            if p.get("group") not in dims:
                raise ValueError("Invalid grouping")
        if set(p) - allowed:
            raise ValueError("Unsupported parameter")
        if "dir" in p and p["dir"] not in {"asc", "desc"}:
            raise ValueError("Invalid sort direction")
        if "offset" in p and not (
            p["offset"].isascii()
            and p["offset"].isdigit()
            and int(p["offset"]) <= MAX_OFFSET
        ):
            raise ValueError("Offset out of range")
    return tuple(sorted(p.items()))


def readiness():
    c = db.cursor()
    try:
        counts = c.execute(
            "select count(*), sum(n),(select count(*) from events) from cases"
        ).fetchone()
        return {
            "status": "ready"
            if counts[:2] == EXPECTED_COUNTS and counts[2] == counts[1]
            else "not_ready",
            "items": counts[0],
            "events": counts[2],
        }
    finally:
        c.close()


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
                "select seq,strftime(ts,'%Y-%m-%dT%H:%M:%S.%fZ') as ts,activity,usr,amount,gap,possible_copy,suspect from events where id=? order by ts,seq",
                [p["case"]],
            )
        where, args = filters(p)
        if endpoint == "workload":
            return rows(
                c,
                """select count(*) signatures, coalesce(sum(edits) filter(lines>1),0) shared
             from (select doc, ts, usr, activity,count(*) edits,count(distinct id) as lines
             from events join (select id,doc"""
                + where
                + """) selected using(id)
             where amendment and usr like 'user%' and year(ts)=2018 and not possible_copy
             group by doc,ts,usr,activity)""",
                args,
            )[0]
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
        case_fields = [
            "id",
            "opened",
            "days",
            "n",
            "edits",
            "cancels",
            "delta",
        ]
        group_fields = [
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
        ]
        if sort not in (case_fields if endpoint == "cases" else group_fields):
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


class ReviewServer(ThreadingHTTPServer):
    """Bound concurrent readers and time spent waiting for a client."""

    slots = BoundedSemaphore(8)

    def process_request(self, request, client_address):
        self.slots.acquire()
        try:
            request.settimeout(15)
            super().process_request(request, client_address)
        except Exception:
            self.slots.release()
            raise

    def process_request_thread(self, request, client_address):
        try:
            super().process_request_thread(request, client_address)
        finally:
            self.slots.release()


class Handler(BaseHTTPRequestHandler):
    def log_request(self, code="-", size="-"):
        self.log_message("%s %s %s", self.command, self.path.partition("?")[0], code)

    def send_payload(self, status, body, mime):
        self.send_response(status)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header(
            "Content-Security-Policy",
            "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'",
        )
        self.end_headers()
        self.wfile.write(body)

    def send_json(self, status, data):
        body = json.dumps(
            data,
            default=lambda x: float(x) if isinstance(x, decimal.Decimal) else str(x),
        ).encode()
        return self.send_payload(status, body, "application/json")

    def do_GET(self):
        u = urlsplit(self.path)
        try:
            if u.path == "/healthz":
                return self.send_json(200, {"status": "alive"})
            if u.path == "/readyz":
                state = readiness()
                return self.send_json(200 if state["status"] == "ready" else 503, state)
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
                body = (ROOT / "app" / file).read_bytes()
            elif u.path.startswith("/api/"):
                endpoint = u.path[5:]
                if endpoint not in ENDPOINTS:
                    return self.send_json(404, {"error": "Unknown endpoint"})
                data = query(endpoint, validate_request(endpoint, u.query))
                return self.send_json(200, data)
            else:
                return self.send_json(404, {"error": "Not found"})
        except (KeyError, ValueError, OverflowError, duckdb.BinderException):
            return self.send_json(400, {"error": "Invalid request"})
        except Exception:
            logging.getLogger(__name__).exception("request")
            return self.send_json(
                503 if u.path == "/readyz" else 500, {"error": "Service unavailable"}
            )
        self.send_payload(200, body, mime)


if __name__ == "__main__":
    ReviewServer(
        (os.getenv("BIND", "127.0.0.1"), int(os.getenv("PORT", "8079"))), Handler
    ).serve_forever()
