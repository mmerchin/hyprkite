#!/usr/bin/env python3
"""Rebuild settings/po/plasmyr-settings.pot and merge it into every language.

The template holds the app's own i18n() strings from qml/ and main.cpp, kcm/ and
every text the pages take from the installed schemas (labels, explanations,
choices, shortcut names), which `plasmyr --dump-strings` prints.

Usage: settings/po/update-pot.py <built plasmyr binary>
The schemas are read from the XDG data directories, so install the package
(or point XDG_DATA_DIRS at an install prefix) first.
"""

import glob
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SETTINGS = os.path.dirname(HERE)
POT = os.path.join(HERE, "plasmyr-settings.pot")

I18N = re.compile(r'\bi18n\(\s*"((?:[^"\\]|\\.)*)"')
MSGID = re.compile(r'^msgid "((?:[^"\\]|\\.)*)"$', re.M)

HEADER = '''msgid ""
msgstr ""
"Project-Id-Version: plasmyr-settings\\n"
"MIME-Version: 1.0\\n"
"Content-Type: text/plain; charset=UTF-8\\n"
"Content-Transfer-Encoding: 8bit\\n"
'''

# The .desktop file's Name and Comment, so its translations come from the
# same catalog (copied into org.plasmyr.settings.desktop).
DESKTOP = ["Plasmyr Settings", "Tiling, window decoration, application style and shortcuts in one place"]


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    texts = []
    for path in sorted(glob.glob(os.path.join(SETTINGS, "qml", "*.qml"))) + [os.path.join(SETTINGS, "main.cpp"), os.path.join(SETTINGS, "kcm", "plasmyrkcm.cpp")]:
        texts += I18N.findall(open(path, encoding="utf-8").read())
    texts += DESKTOP
    dump = subprocess.run([sys.argv[1], "--dump-strings"], capture_output=True, text=True, check=True,
                          env={**os.environ, "QT_QPA_PLATFORM": "offscreen"}).stdout
    texts += MSGID.findall(dump)

    seen = set()
    body = ""
    for text in texts:
        if text not in seen:
            seen.add(text)
            body += f'\nmsgid "{text}"\nmsgstr ""\n'
    open(POT, "w", encoding="utf-8").write(HEADER + body)
    print(f"{len(seen)} strings in {os.path.relpath(POT, SETTINGS)}")

    for po in sorted(glob.glob(os.path.join(HERE, "*", "plasmyr-settings.po"))):
        subprocess.run(["msgmerge", "--quiet", "--update", "--backup=none", "--no-fuzzy-matching", po, POT], check=True)
        stats = subprocess.run(["msgfmt", "--statistics", "-o", "/dev/null", po], capture_output=True, text=True).stderr.strip()
        print(f"{os.path.relpath(po, HERE)}: {stats}")


if __name__ == "__main__":
    main()
