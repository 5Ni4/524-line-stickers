"""Assemble and verify the public sticker-book files for Cloudflare Workers."""
from html.parser import HTMLParser
from pathlib import Path
from shutil import copy2, copytree, rmtree
import os
import re
import subprocess
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "dist"
SOURCE_URL = "https://5ni4.github.io/524-line-stickers/"
PUBLIC_URL = os.environ.get(
    "STICKER_SITE_URL", "https://524-line-stickers.r524.workers.dev/"
).rstrip("/") + "/"
url = urlsplit(PUBLIC_URL)
if url.scheme != "https" or not url.hostname or url.query or url.fragment or url.username:
    raise ValueError("STICKER_SITE_URL must be an HTTPS public URL")

for entry in ("sticker-book.js", "assets/site.js"):
    subprocess.run(["node", "--check", str(ROOT / entry)], check=True)
if OUT.exists():
    rmtree(OUT)
OUT.mkdir()
for entry in (
    "524-line-account-icon.webp", "apple-touch-icon.png",
    "favicon-524-line-16.png", "favicon-524-line-32.png", "favicon-524-line-48.png",
    "favicon-524-round.png", "favicon.png", "ogp.jpg", "sticker-book.css",
    "sticker-book.js", "touch-524-round.png",
):
    copy2(ROOT / entry, OUT / entry)
for directory in ("assets", "fonts", "talk-examples"):
    copytree(ROOT / directory, OUT / directory)

class References(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.refs = []
    def handle_starttag(self, name, attributes):
        for key, value in attributes:
            if key == "id":
                self.ids.add(value)
            if key in ("src", "href") and value:
                self.refs.append(value)

index = (ROOT / "index.html").read_text(encoding="utf-8")
if index.count(SOURCE_URL) != 4:
    raise ValueError("Expected four canonical/social URL references; check the HTML")
index = index.replace(SOURCE_URL, PUBLIC_URL)
(OUT / "index.html").write_text(index, encoding="utf-8")

page = References()
page.feed(index)
for target in page.refs:
    if target.startswith("#"):
        if target[1:] not in page.ids:
            raise ValueError(f"Missing anchor: {target}")
    else:
        link = urlsplit(target)
        if not link.scheme and not link.netloc:
            path = (OUT / unquote(link.path).lstrip("/")).resolve()
            if not path.is_relative_to(OUT) or not path.is_file():
                raise ValueError(f"Missing public asset: {target}")
for sheet in (OUT / "sticker-book.css", OUT / "assets/styles.css"):
    for value in re.findall(r"url\(\s*[\"']?([^\"')]+)", sheet.read_text(encoding="utf-8")):
        link = urlsplit(value.strip())
        if not link.scheme and not link.netloc and link.path:
            path = (sheet.parent / unquote(link.path)).resolve()
            if not path.is_relative_to(OUT) or not path.is_file():
                raise ValueError(f"Missing CSS asset in {sheet.name}: {value}")
print("Cloudflare assets built; JavaScript, local links, images, fonts and anchors checked.")
