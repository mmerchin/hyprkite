#!/bin/sh
# SPDX-FileCopyrightText: 2026 Hyprkite contributors
# SPDX-License-Identifier: MIT
#
# Assemble the KWin script package from the compiled hyprkite.js.
# Usage: tools/build-kwinscript.sh <output dir> <version> <revision>
set -eu

out=$1
ver=$2
rev=$3

mkdir -p "$out/contents/ui" "$out/contents/code" "$out/contents/config"
sed "s/\$VER/$ver/; s/\$REV/$rev/" res/metadata.json > "$out/metadata.json"
for file in main.qml config.ui popup.qml layoutchooser.qml iconinstaller.qml \
    dragpreview.qml shortcuts.qml dbus.qml; do
    cp "res/$file" "$out/contents/ui/$file"
done
cp -r res/layouts res/appicon "$out/contents/ui/"
cp tools/install-icons.py tools/collect-diagnostics.py "$out/contents/code/"
cp hyprkite.js "$out/contents/code/script.js"
cp res/main.js "$out/contents/code/main.js"
cp res/config.xml "$out/contents/config/main.xml"
cp -r translations/locale "$out/contents/"
