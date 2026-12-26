"""Validate both the mirror archive and the repository's uncompressed XES."""

import gzip
import hashlib
import shutil
import urllib.request
from pathlib import Path
from tempfile import NamedTemporaryFile

DATA = Path("data")
URL = "https://icpmconference.org/2019/wp-content/uploads/sites/6/2019/01/log_IEEE.xes_.gz"
PIN = "43edc7abe7b53c75f53f91b6720ba20878de8a3216b5202ae22a0442b92e9c9a"


def stage(stream, target, algorithm, expected):
    with NamedTemporaryFile(dir=DATA, delete=False) as out:
        pending = Path(out.name)
        try:
            shutil.copyfileobj(stream, out, 1024 * 1024)
            out.close()
            with pending.open("rb") as src:
                if hashlib.file_digest(src, algorithm).hexdigest() != expected:
                    raise ValueError(f"Checksum mismatch for {target}")
            pending.replace(target)
        finally:
            out.close()
            pending.unlink(missing_ok=True)


if __name__ == "__main__":
    DATA.mkdir(exist_ok=True)
    archive = DATA / "log.gz"
    if archive.exists():
        with archive.open("rb") as f:
            if hashlib.file_digest(f, "sha256").hexdigest() != PIN:
                raise ValueError("Archive mismatch. Set data/log.gz aside and retry.")
    else:
        with urllib.request.urlopen(URL, timeout=90) as response:
            stage(response, archive, "sha256", PIN)
    with gzip.open(archive) as f:
        stage(f, DATA / "source.xes", "md5", "4eb909242351193a61e1c15b9c3cc814")
    print("Archive SHA-256 and XES MD5 verified")
