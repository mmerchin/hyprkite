/*
    SPDX-FileCopyrightText: 2026 MerchiN Studios <merchinstudios@gmail.com>

    SPDX-License-Identifier: MIT
*/

import QtQuick
import QtQuick.Controls as QQC2
import QtQuick.Layouts
import org.kde.kirigami as Kirigami
import org.plasmyr.settings

// Plasmyr's global shortcuts. KDE's shortcut editor owns them, so editing
// opens it; this page lists what is bound now.
Kirigami.ScrollablePage {
    id: page
    title: i18n("Shortcuts")

    property var shortcuts: Backend.shortcuts()
    readonly property var filtered: {
        const query = search.text.trim().toLowerCase();
        return query ? shortcuts.filter(s => (s.label + " " + s.keys).toLowerCase().includes(query)) : shortcuts;
    }

    header: QQC2.ToolBar {
        contentItem: RowLayout {
            Kirigami.SearchField {
                id: search
                Layout.fillWidth: true
                placeholderText: i18n("Search %1 shortcuts", page.shortcuts.length)
            }
            QQC2.Button {
                icon.name: "configure-shortcuts"
                text: i18n("Edit Shortcuts…")
                onClicked: Backend.run("systemsettings", ["kcm_keys"])
            }
            QQC2.ToolButton {
                icon.name: "view-refresh"
                display: QQC2.AbstractButton.IconOnly
                text: i18n("Refresh")
                onClicked: page.shortcuts = Backend.shortcuts()
            }
        }
    }

    ColumnLayout {
        spacing: 0

        Kirigami.PlaceholderMessage {
            Layout.fillWidth: true
            Layout.topMargin: Kirigami.Units.gridUnit * 4
            visible: page.shortcuts.length === 0
            icon.name: "configure-shortcuts"
            text: i18n("No Plasmyr shortcuts yet")
            explanation: i18n("They appear after tiling has been switched on once.")
        }

        Kirigami.FormLayout {
            Layout.fillWidth: true
            visible: page.shortcuts.length > 0

            Repeater {
                model: page.filtered
                delegate: QQC2.Label {
                    required property var modelData
                    Kirigami.FormData.label: modelData.label + ":"
                    text: modelData.keys.length > 0 ? modelData.keys : i18n("Not set")
                    color: modelData.keys.length > 0 ? Kirigami.Theme.textColor : Kirigami.Theme.disabledTextColor
                }
            }
        }
    }
}
