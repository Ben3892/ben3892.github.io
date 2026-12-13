import io
import unittest
import zipfile
from unittest.mock import Mock

import check_agentprobe as probe


def html(*urls):
    return "".join(f'<a href="{url}">link</a>' for url in urls).encode()


def archive(name, contents):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as output:
        output.writestr(name, contents)
    return buf.getvalue()


class CheckAgentProbe(unittest.TestCase):
    def setUp(self):
        self.sha = "a" * 40
        self.tree = f"{probe.REPO}/tree/{self.sha}"
        self.zip = f"{probe.REPO}/archive/{self.sha}.zip"
        self.path = f"AgentProbe-{self.sha}/AgentProbe.html"
        self.replay = html(probe.PROJECT)
        self.pages = {
            probe.PROJECT: html(probe.REPLAY, probe.REPO, self.tree, self.zip),
            probe.SITE + probe.REPLAY: self.replay,
            probe.REPO: b"repo",
            self.tree: b"tree",
            self.zip: archive(self.path, self.replay),
        }

    def verify(self):
        fetch = Mock(side_effect=self.pages.__getitem__)
        probe.check(self.sha, self.replay, fetch)
        self.assertCountEqual([call.args[0] for call in fetch.call_args_list], self.pages)

    def test_both_layouts(self):
        self.verify()
        self.pages[self.zip] = archive(f"AgentProbe-{self.sha}/web/AgentProbe.html", self.replay)
        self.verify()

    def test_floating_archive(self):
        with self.assertRaises(ValueError):
            probe.pinned_revision(f"[ZIP]({probe.REPO}/archive/refs/heads/main.zip)")

    def test_different_tree_revision(self):
        self.pages[probe.PROJECT] = html(probe.REPLAY, probe.REPO, self.tree + "0", self.zip)
        with self.assertRaisesRegex(ValueError, "missing"):
            self.verify()

    def test_relative_backlink(self):
        self.pages[probe.SITE + probe.REPLAY] = html("/portfolio/agentprobe/")
        with self.assertRaisesRegex(ValueError, "absolute"):
            self.verify()

    def test_stale_site(self):
        self.pages[probe.SITE + probe.REPLAY] += b"old"
        with self.assertRaisesRegex(ValueError, "Published"):
            self.verify()

    def test_invalid_download(self):
        self.pages[self.zip] = b"<html>not an archive</html>"
        with self.assertRaises(zipfile.BadZipFile):
            self.verify()

    def test_wrong_archive_version(self):
        self.pages[self.zip] = archive("AgentProbe-main/AgentProbe.html", self.replay)
        with self.assertRaisesRegex(ValueError, "Expected one"):
            self.verify()

    def test_different_archive_html(self):
        self.pages[self.zip] = archive(self.path, b"other demo")
        with self.assertRaisesRegex(ValueError, "ZIP replay"):
            self.verify()
