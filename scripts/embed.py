"""Package the three native chart workbooks produced by the slide builder."""

from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

with (
    ZipFile("data/candidate.pptx") as src,
    ZipFile("data/authored.pptx", "w", ZIP_DEFLATED) as dest,
):
    for n in src.namelist():
        buf = (
            Path("data", Path(n).name).read_bytes()
            if "/embeddings/" in n
            else src.read(n)
        )
        dest.writestr(n, buf)
