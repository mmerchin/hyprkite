#!/usr/bin/env python3
"""Import a Klassy release into decoration/ under the Plasmyr name.

Plasmyr's window decoration, application style and themes are Klassy
(https://github.com/paulmcauley/klassy, GPL) renamed. This script is the whole
fork: it unpacks a Klassy release, renames every Klassy identifier, file and
directory to Plasmyr, and replaces decoration/ with the result. Updating to a
new Klassy release is rerunning it with the new tag and reviewing the diff.

Usage: tools/import-klassy.py <tag> [<release tarball>]
Without a tarball the release is downloaded from GitHub.
"""

import io
import os
import re
import shutil
import sys
import tarfile
import tempfile
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEST = os.path.join(ROOT, "decoration")
UPSTREAM = "https://github.com/paulmcauley/klassy"

# Upstream screenshots are 46 MB and only used by Klassy's own README.
SKIP_DIRS = {"screenshots"}
BINARY_SUFFIXES = (".png", ".svgz", ".jpg", ".jpeg", ".gif", ".ico", ".mo", ".ttf", ".otf")

# Links back to Klassy and its author stay as they are.
PROTECTED = re.compile(r"github\.com/paulmcauley/klassy[\w./#-]*|paulmcauley")
NAMES = (("KLASSY", "PLASMYR"), ("Klassy", "Plasmyr"), ("klassy", "plasmyr"))

# Klassy's own settings app is still installed, for per-application exceptions
# and presets, but settings/ is the Plasmyr Settings in the menu; the old app is
# opened from there.
HIDDEN_DESKTOP_FILES = ("kstyle/config/plasmyr-settings.desktop",)


def rename(text):
    kept = []

    def hold(match):
        kept.append(match.group(0))
        return f"\0{len(kept) - 1}\0"

    text = PROTECTED.sub(hold, text)
    for old, new in NAMES:
        text = text.replace(old, new)
    return re.sub(r"\0(\d+)\0", lambda m: kept[int(m.group(1))], text)


def rename_path(path):
    for old, new in NAMES:
        path = path.replace(old, new)
    return path


def fetch(tag):
    url = f"{UPSTREAM}/archive/refs/tags/{tag}.tar.gz"
    with urllib.request.urlopen(url) as response:
        return response.read()


def main():
    if len(sys.argv) not in (2, 3):
        sys.exit(__doc__)
    tag = sys.argv[1]
    data = open(sys.argv[2], "rb").read() if len(sys.argv) == 3 else fetch(tag)

    out = tempfile.mkdtemp(prefix="plasmyr-decoration-")
    try:
        with tarfile.open(fileobj=io.BytesIO(data), mode="r:gz") as archive:
            for member in archive.getmembers():
                parts = member.name.split("/")[1:]
                if not parts or parts[0] in SKIP_DIRS or not (member.isfile() or member.issym()):
                    continue
                target = os.path.join(out, rename_path("/".join(parts)))
                os.makedirs(os.path.dirname(target), exist_ok=True)
                if member.issym():
                    os.symlink(rename_path(member.linkname), target)
                    continue
                content = archive.extractfile(member).read()
                if not member.name.endswith(BINARY_SUFFIXES):
                    try:
                        content = rename(content.decode("utf-8")).encode("utf-8")
                    except UnicodeDecodeError:
                        pass
                with open(target, "wb") as f:
                    f.write(content)
                os.chmod(target, member.mode & 0o777)

        for name in HIDDEN_DESKTOP_FILES:
            path = os.path.join(out, name)
            with open(path) as f:
                text = f.read()
            with open(path, "w") as f:
                f.write(text.replace("[Desktop Entry]\n", "[Desktop Entry]\nNoDisplay=true\n", 1))

        with open(os.path.join(out, "UPSTREAM"), "w") as f:
            f.write(f"{UPSTREAM} {tag}\n")
        shutil.rmtree(DEST, ignore_errors=True)
        shutil.move(out, DEST)
    finally:
        shutil.rmtree(out, ignore_errors=True)
    print(f"decoration/ now holds Klassy {tag} renamed to Plasmyr")


if __name__ == "__main__":
    main()
