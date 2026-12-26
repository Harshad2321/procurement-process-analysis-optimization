import gzip
import hashlib
import shutil
import urllib.request
from pathlib import Path

Path("data").mkdir(exist_ok=True)
archive = Path("data/log.gz")
if not archive.exists():
    urllib.request.urlretrieve(
        "https://icpmconference.org/2019/wp-content/uploads/sites/6/2019/01/log_IEEE.xes_.gz",
        archive,
    )
with gzip.open(archive) as f, open("data/source.xes", "wb") as out:
    shutil.copyfileobj(f, out)
with open("data/source.xes", "rb") as f:
    digest = hashlib.file_digest(f, "md5").hexdigest()
print(digest)
if digest != "4eb909242351193a61e1c15b9c3cc814":
    raise ValueError("4TU checksum mismatch")
