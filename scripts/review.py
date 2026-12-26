"""Portable entry point for preparing, verifying, and demonstrating the case study."""

import argparse
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def run(*args):
    print("+", " ".join(str(x) for x in args), flush=True)
    subprocess.run([str(x) for x in args], cwd=ROOT, check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("prepare", help="Download pinned source, rebuild mart and evidence")
    verify = sub.add_parser(
        "verify", help="Test prepared data, API and financial model"
    )
    verify.add_argument(
        "--replay", action="store_true", help="Independently replay source landing CSVs"
    )
    verify.add_argument(
        "--browser",
        action="store_true",
        help="Exercise all 13 workspaces with Playwright",
    )
    sub.add_parser("serve", help="Launch the local dashboard")
    a = parser.parse_args()
    if a.command == "prepare":
        for script in ("fetch", "ingest", "build", "evidence"):
            run(sys.executable, f"scripts/{script}.py")
        return
    if a.command == "serve":
        os.chdir(ROOT)
        return run(sys.executable, "app/server.py")
    if not (ROOT / "data/mart.db").is_file():
        parser.error(
            "Missing data/mart.db. Run 'python scripts/review.py prepare' first."
        )
    if a.command == "verify":
        run(sys.executable, "-m", "unittest", "discover", "-s", "tests")
        run("node", "tests/finance.js")
        if a.replay:
            run(sys.executable, "tests/source_audit.py")
            run(sys.executable, "tests/reconcile.py")
        if a.browser:
            run(sys.executable, "tests/browser.py")
        print("Requested verification checks passed.", flush=True)


if __name__ == "__main__":
    main()
