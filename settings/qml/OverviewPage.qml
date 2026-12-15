/*
    SPDX-FileCopyrightText: 2026 MerchiN Studios <merchinstudios@gmail.com>

    SPDX-License-Identifier: MIT
*/

import QtQuick
import QtQuick.Controls as QQC2
import QtQuick.Layouts
import org.kde.kirigami as Kirigami
import org.plasmyr.settings

// What is switched on, and the handful of settings changed most often.
Kirigami.ScrollablePage {
    id: page
    title: i18n("Overview")

    readonly property string tilingSchema: "kwin/scripts/plasmyr/contents/config/main.xml"
    readonly property string motionSchema: "kwin/effects/plasmyrmotion/contents/config/main.xml"
    readonly property string decorationSchema: "config.kcfg/plasmyr-decoration.kcfg"

    readonly property var blank: ({ key: "", type: "", label: "", tooltip: "", defaultValue: "", choices: [] })

    function findEntry(schemaPath, key) {
        for (const g of Backend.schema(schemaPath)) {
            for (const e of g.entries) {
                if (e.key === key) {
                    return { group: g.name, entry: e };
                }
            }
        }
        return null;
    }

    // A component check box with its explanation underneath, as System
    // Settings puts them.
    component Toggle: ColumnLayout {
        id: toggle
        property alias text: box.text
        property alias description: note.text
        property alias checked: box.checked
        signal toggled(bool on)
        spacing: 0
        Layout.leftMargin: Kirigami.Units.gridUnit * 18 + Kirigami.Units.largeSpacing
        QQC2.CheckBox {
            id: box
            onToggled: toggle.toggled(checked)
        }
        QQC2.Label {
            id: note
            Layout.leftMargin: box.indicator.width + box.spacing
            Layout.maximumWidth: Kirigami.Units.gridUnit * 24
            wrapMode: Text.Wrap
            font: Kirigami.Theme.smallFont
            color: Kirigami.Theme.disabledTextColor
        }
    }

    component Common: EntryRow {
        id: common
        required property string schemaPath
        required property string key
        property string configGroup: "Script-plasmyr"
        readonly property var found: page.findEntry(schemaPath, key)
        visible: found !== null
        group: found ? (file === "kwinrc" ? configGroup : found.group) : ""
        entry: found ? found.entry : page.blank
    }

    ColumnLayout {
        ColumnLayout {
            Layout.alignment: Qt.AlignHCenter
            spacing: Kirigami.Units.smallSpacing

            EntryRow { section: i18n("Language"); file: ""; group: ""; entry: page.blank }

        RowLayout {
            spacing: Kirigami.Units.smallSpacing
            QQC2.Label {
                Layout.preferredWidth: Kirigami.Units.gridUnit * 18
                Layout.rightMargin: Kirigami.Units.largeSpacing - parent.spacing
                horizontalAlignment: Text.AlignRight
                text: i18n("Language:")
            }
            QQC2.ComboBox {
                id: languageBox
                // Language names are written in their own language.
                readonly property var languages: [
                    { code: "", name: i18n("System default") },
                    { code: "en", name: "English" },
                    { code: "tr", name: "Türkçe" },
                    { code: "de", name: "Deutsch" },
                    { code: "fr", name: "Français" },
                    { code: "es", name: "Español" },
                    { code: "pt_BR", name: "Português (Brasil)" },
                    { code: "ru", name: "Русский" },
                    { code: "zh_CN", name: "简体中文" },
                    { code: "ja", name: "日本語" },
                ]
                readonly property string saved: Backend.readString("plasmyrsettingsrc", "General", "Language", "")
                property bool changed: false
                model: languages.map(l => l.name)
                currentIndex: Math.max(0, languages.findIndex(l => l.code === saved))
                onActivated: index => {
                    Backend.writeString("plasmyrsettingsrc", "General", "Language", languages[index].code);
                    changed = true;
                }
            }
        }
        RowLayout {
            visible: languageBox.changed
            Layout.leftMargin: Kirigami.Units.gridUnit * 18 + Kirigami.Units.largeSpacing
            spacing: Kirigami.Units.smallSpacing
            QQC2.Label {
                text: i18n("The new language is used after a restart.")
                color: Kirigami.Theme.disabledTextColor
            }
            QQC2.Button {
                icon.name: "view-refresh"
                text: i18n("Restart Now")
                onClicked: Backend.restart()
            }
        }

        EntryRow { section: i18n("Components"); file: ""; group: ""; entry: page.blank }

            Toggle {
                text: i18n("Tiling")
                description: i18n("Arranges windows automatically, like Hyprland.")
                checked: Backend.readBool("kwinrc", "Plugins", "plasmyrEnabled", false)
                onToggled: on => Backend.writeBool("kwinrc", "Plugins", "plasmyrEnabled", on)
            }
            Toggle {
                text: i18n("Clip effect")
                description: i18n("Lets tiles crop windows that will not shrink to fit, instead of leaving them larger than their tile.")
                checked: Backend.readBool("kwinrc", "Plugins", "plasmyrclipEnabled", true)
                onToggled: on => Backend.writeBool("kwinrc", "Plugins", "plasmyrclipEnabled", on)
            }
            Toggle {
                text: i18n("Window motion")
                description: i18n("Windows slide to their new places instead of jumping, also while another window is dragged. Turns off the Geometry Change effect, which would animate them twice.")
                checked: Backend.readBool("kwinrc", "Plugins", "plasmyrmotionEnabled", true)
                onToggled: on => {
                    if (on) {
                        Backend.writeBool("kwinrc", "Plugins", "kwin4_effect_geometry_changeEnabled", false);
                    }
                    Backend.writeBool("kwinrc", "Plugins", "plasmyrmotionEnabled", on);
                }
            }
            Toggle {
                readonly property bool active: Backend.readString("kwinrc", "org.kde.kdecoration2", "library", "org.kde.breeze") === "org.kde.plasmyr"
                text: i18n("Plasmyr window decoration")
                description: i18n("Title bars, borders, rounded corners and the window outline. Off: Breeze.")
                checked: active
                onToggled: on => {
                    Backend.writeString("kwinrc", "org.kde.kdecoration2", "library", on ? "org.kde.plasmyr" : "org.kde.breeze");
                    Backend.writeString("kwinrc", "org.kde.kdecoration2", "theme", on ? "Plasmyr" : "Breeze");
                }
            }
            Toggle {
                text: i18n("Plasmyr application style")
                description: i18n("Buttons, scroll bars and frames inside applications. Takes effect in newly started applications. Off: Breeze.")
                checked: Backend.readString("kdeglobals", "KDE", "widgetStyle", "Breeze") === "Plasmyr"
                onToggled: on => Backend.writeString("kdeglobals", "KDE", "widgetStyle", on ? "Plasmyr" : "Breeze")
            }

            EntryRow { section: i18n("Common settings"); file: ""; group: ""; entry: page.blank }

            Common { file: "kwinrc"; schemaPath: page.motionSchema; configGroup: "Effect-plasmyrmotion"; key: "Duration" }
            Common { file: "kwinrc"; schemaPath: page.tilingSchema; key: "screenGapBetween" }
            Common { file: "kwinrc"; schemaPath: page.tilingSchema; key: "screenGapTop" }
            Common { file: "kwinrc"; schemaPath: page.tilingSchema; key: "screenGapBottom" }
            Common { file: "kwinrc"; schemaPath: page.tilingSchema; key: "screenGapLeft" }
            Common { file: "kwinrc"; schemaPath: page.tilingSchema; key: "screenGapRight" }
            Common { file: "kwinrc"; schemaPath: page.tilingSchema; key: "clipOversizedWindows" }
            Common { file: "plasmyr/plasmyrrc"; schemaPath: page.decorationSchema; key: "WindowCornerRadius" }
            Common { file: "plasmyr/plasmyrrc"; schemaPath: page.decorationSchema; key: "WindowOutlineThickness" }
            Common { file: "plasmyr/plasmyrrc"; schemaPath: page.decorationSchema; key: "WindowOutlineCustomColorActive" }
            Common { file: "plasmyr/plasmyrrc"; schemaPath: page.decorationSchema; key: "WindowOutlineCustomColorInactive" }
            Common { file: "plasmyr/plasmyrrc"; schemaPath: page.decorationSchema; key: "DrawBorderOnMaximizedWindows" }

            QQC2.Label {
                Layout.topMargin: Kirigami.Units.gridUnit
                Layout.leftMargin: Kirigami.Units.gridUnit * 18 + Kirigami.Units.largeSpacing
                Layout.maximumWidth: Kirigami.Units.gridUnit * 25
                wrapMode: Text.Wrap
                color: Kirigami.Theme.disabledTextColor
                text: i18n("Every other option is on the Tiling, Window Decoration and Application Style pages. Changes apply at once.")
            }
        }
    }
}
