"""Check the published AgentProbe demo against this checkout and its pinned ZIP."""

import hashlib
import io
import re
import time
import zipfile
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[2]
SITE = "https://ben3892.github.io"
PROJECT = SITE + "/portfolio/agentprobe/"
REPLAY = "/agentprobe/"
REPO = "https://github.com/Ben3892/AgentProbe"
LIMIT = 16 * 1024 * 1024


class Links(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.hrefs = set()
        self.feed(html.decode("utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        if tag == "a":
            self.hrefs.add(dict(attrs).get("href"))


def fetch(url):
    print(f"GET {url}", flush=True)
    request = Request(url, headers={"User-Agent": "AgentProbe-Pages-Check/1.0"})
    with urlopen(request, timeout=20) as response:
        if response.status != 200:
            raise ValueError(f"{url}: HTTP {response.status}")
        if not url.endswith(".zip") and response.url.rstrip("/") != url.rstrip("/"):
            raise ValueError(f"{url} redirected to {response.url}")
        data = response.read(LIMIT + 1)
        if not data or len(data) > LIMIT:
            raise ValueError(f"{url}: empty or larger than {LIMIT} bytes")
        return data


def pinned_revision(markdown):
    pins = re.findall(re.escape(REPO) + r"/archive/([0-9a-f]{40})\.zip\)", markdown)
    if len(pins) != 1:
        raise ValueError("Expected one full commit SHA in the project ZIP link")
    return pins[0]


def archive_replay(data, sha):
    # Read in memory only. Support both the original and reorganized repo layouts.
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        root = f"AgentProbe-{sha}/"
        paths = [root + name for name in ("AgentProbe.html", "web/AgentProbe.html")]
        matches = [item for item in archive.infolist() if item.filename in paths]
        if len(matches) != 1 or matches[0].file_size > LIMIT:
            raise ValueError(f"Expected one replay HTML under {root}")
        return archive.read(matches[0])


def check(sha, expected, get=fetch):
    tree = f"{REPO}/tree/{sha}"
    archive = f"{REPO}/archive/{sha}.zip"
    links = Links(get(PROJECT)).hrefs
    for link in (REPLAY, REPO, tree, archive):
        if link not in links:
            raise ValueError(f"Project page is missing {link}")

    live = get(SITE + REPLAY)
    if PROJECT not in Links(live).hrefs:
        raise ValueError(f"Replay is missing the absolute backlink to {PROJECT}")
    if live != expected:
        raise ValueError("Published replay differs from agentprobe/index.html")

    get(REPO)
    get(tree)
    if archive_replay(get(archive), sha) != live:
        raise ValueError("ZIP replay differs from the published replay")
    print(f"Verified AgentProbe {sha}, replay SHA-256 {hashlib.sha256(live).hexdigest()}")


def main():
    page = (ROOT / "_portfolio/agentprobe.md").read_text(encoding="utf-8")
    sha = pinned_revision(page)
    expected = (ROOT / "agentprobe/index.html").read_bytes()
    # Allow time for the Pages CDN to refresh after deployment.
    for delay in (0, 10, 30, 60):
        time.sleep(delay)
        try:
            check(sha, expected)
            return
        except (OSError, ValueError, zipfile.BadZipFile) as error:
            if delay == 60:
                raise
            print(f"Retrying after: {error}", flush=True)


if __name__ == "__main__":
    main()
