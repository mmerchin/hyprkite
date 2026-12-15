/*
    SPDX-FileCopyrightText: 2026 MerchiN Studios <merchinstudios@gmail.com>

    SPDX-License-Identifier: MIT
*/

import QtQuick
import QtQuick.Controls as QQC2
import QtQuick.Layouts
import org.kde.kirigami as Kirigami
import org.plasmyr.settings

Kirigami.ApplicationWindow {
    id: root

    property int startPage: 0

    title: i18n("Plasmyr Settings")
    width: Kirigami.Units.gridUnit * 60
    height: Kirigami.Units.gridUnit * 38
    minimumWidth: Kirigami.Units.gridUnit * 30
    minimumHeight: Kirigami.Units.gridUnit * 20

    readonly property var pages: [
        { title: i18n("Overview"), icon: "plasmyr", component: overview },
        { title: i18n("Tiling"), icon: "view-grid", component: tiling },
        { title: i18n("Window Decoration"), icon: "preferences-desktop-theme-windowdecorations", component: decoration },
        { title: i18n("Application Style"), icon: "preferences-desktop-theme-applications", component: style },
        { title: i18n("Shortcuts"), icon: "preferences-desktop-keyboard-shortcut", component: shortcuts },
        { title: i18n("Support"), icon: "love", component: support },
    ]
    property int currentPage: -1

    function show(index) {
        if (index === currentPage || index < 0 || index >= pages.length) {
            return;
        }
        currentPage = index;
        pageStack.clear();
        pageStack.push(pages[index].component);
    }

    Component.onCompleted: show(startPage)

    globalDrawer: Kirigami.GlobalDrawer {
        modal: !root.wideScreen
        width: Kirigami.Units.gridUnit * 13
        showHeaderWhenCollapsed: true
        header: Kirigami.AbstractApplicationHeader {
            contentItem: RowLayout {
                anchors.fill: parent
                anchors.margins: Kirigami.Units.largeSpacing
                Kirigami.Icon { source: "plasmyr"; implicitWidth: Kirigami.Units.iconSizes.medium; implicitHeight: implicitWidth }
                Kirigami.Heading { level: 3; text: "Plasmyr"; Layout.fillWidth: true }
            }
        }
        actions: root.pages.map((p, i) => actionComponent.createObject(root, { text: p.title, iconName: p.icon, index: i }))
    }

    Component {
        id: actionComponent
        Kirigami.Action {
            property int index
            property string iconName
            icon.name: iconName
            checkable: true
            checked: root.currentPage === index
            onTriggered: root.show(index)
        }
    }

    Component { id: overview; OverviewPage {} }

    Component {
        id: tiling
        SchemaPage {
            title: i18n("Tiling")
            file: "kwinrc"
            group: "Script-plasmyr"
            schemaPath: "kwin/scripts/plasmyr/contents/config/main.xml"
            categories: [
                [i18n("Binary Tree (Dwindle) layout"), /^binaryTree/],
                [i18n("Scrolling layout"), /^scrolling/],
                [i18n("Tile layout"), /^tileLayout/],
                [i18n("Monocle layout"), /^monocle/],
                [i18n("Three Column layout"), /^threeColumn/],
                [i18n("Spiral layout"), /^spiral/],
                [i18n("Quarter layout"), /^quarter/],
                [i18n("Stacked layout"), /^stacked/],
                [i18n("Columns layout"), /^columns/],
                [i18n("Spread layout"), /^spread/],
                [i18n("Stair layout"), /^stair/],
                [i18n("Cascade layout"), /^cascade/],
                [i18n("Floating layout"), /^floatingLayout/],
                [i18n("Gaps and window size"), /^(screenGap|gapsOverride|limitTile|soleWindow|learnRefused|clipOversized|unfit|noTileBorder)/],
                [i18n("Screens and desktops"), /^(srf|screenDefaultLayout|layoutPer)/],
                [i18n("Focus and pointer"), /^(focus|movePointer|newWindowPosition)/],
                [i18n("Window rules"), /^(ignore|matchResource|tileNothing|tilingClass)/],
                [i18n("Floating windows"), /^(float|floatedWindowsLayer|tiledWindowsLayer|prevent)/],
                [i18n("Dock"), /^dock/],
                [i18n("Shortcut behaviour"), /^(altRegister|shortcut)/],
                [i18n("Logging"), /^log/],
                [i18n("Other"), /./],
            ]
        }
    }

    Component {
        id: decoration
        SchemaPage {
            title: i18n("Window Decoration")
            file: "plasmyr/plasmyrrc"
            schemaPath: "config.kcfg/plasmyr-decoration.kcfg"
            skipGroups: ["Exceptions"]
            groupTitles: ({
                Global: i18n("General"),
                Windeco: i18n("Title bar and buttons"),
                SystemIconGeneration: i18n("System icons"),
                ButtonSizing: i18n("Button size and spacing"),
                ButtonColors: i18n("Button colors"),
                ButtonBehaviour: i18n("Button behaviour"),
                TitleBarSpacing: i18n("Title bar spacing"),
                TitleBarOpacity: i18n("Title bar opacity"),
                WindowOutlineStyle: i18n("Window outline"),
                ShadowStyle: i18n("Shadow"),
            })
            intro: Kirigami.InlineMessage {
                visible: true
                text: i18n("Per-application exceptions and presets have their own editor.")
                actions: Kirigami.Action {
                    icon.name: "configure"
                    text: i18n("Exceptions and Presets…")
                    onTriggered: Backend.run("plasmyr-settings")
                }
            }
        }
    }

    Component {
        id: style
        SchemaPage {
            title: i18n("Application Style")
            file: "plasmyr/plasmyrrc"
            schemaPath: "config.kcfg/plasmyr.kcfg"
        }
    }

    Component { id: shortcuts; ShortcutsPage {} }
    Component { id: support; SupportPage {} }
}
