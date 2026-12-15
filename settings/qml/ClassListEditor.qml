/*
    SPDX-FileCopyrightText: 2026 MerchiN Studios <merchinstudios@gmail.com>

    SPDX-License-Identifier: MIT
*/

import QtQuick
import QtQuick.Controls as QQC2
import QtQuick.Layouts
import org.kde.kirigami as Kirigami
import org.plasmyr.settings

// Editor for a comma-separated list of window classes. The classes show as
// chips; new ones are picked from the applications open right now, or typed
// for an application that is not running.
ColumnLayout {
    id: editor

    required property string value
    required property string title
    signal edited(string value)

    readonly property var classes: value.split(",").map(c => c.trim()).filter(c => c.length > 0)
    // The applications open right now, as Backend.windowsFromReport() gives them.
    property var windows: []
    property bool loading: false

    function has(cls) {
        const key = cls.toLowerCase();
        return classes.some(c => c.toLowerCase() === key);
    }
    function add(cls) {
        cls = cls.trim().replace(/,/g, "");
        if (cls.length > 0 && !has(cls)) {
            edited(classes.concat([cls]).join(","));
        }
    }
    function remove(cls) {
        const key = cls.toLowerCase();
        edited(classes.filter(c => c.toLowerCase() !== key).join(","));
    }
    function toggle(cls) {
        if (has(cls)) {
            remove(cls);
        } else {
            add(cls);
        }
    }
    function windowFor(cls) {
        const key = cls.toLowerCase();
        return windows.find(w => w.resourceClass.toLowerCase() === key);
    }
    function refresh() {
        loading = true;
        Backend.listWindows();
    }

    Connections {
        target: Backend
        function onWindowsListed(list) {
            editor.windows = list;
            editor.loading = false;
        }
    }

    Component.onCompleted: refresh()

    spacing: Kirigami.Units.smallSpacing
    Layout.preferredWidth: Kirigami.Units.gridUnit * 26

    // The chosen classes, on a well of their own like a text field.
    Rectangle {
        Layout.fillWidth: true
        implicitHeight: Math.max(chips.implicitHeight, Kirigami.Units.gridUnit * 2) + Kirigami.Units.largeSpacing * 2
        radius: Kirigami.Units.cornerRadius
        color: Kirigami.Theme.backgroundColor
        border.width: 1
        border.color: Qt.alpha(Kirigami.Theme.textColor, 0.15)
        Kirigami.Theme.colorSet: Kirigami.Theme.View
        Kirigami.Theme.inherit: false

        Flow {
            id: chips
            anchors.fill: parent
            anchors.margins: Kirigami.Units.largeSpacing
            spacing: Kirigami.Units.smallSpacing

            Repeater {
                model: editor.classes
                delegate: Kirigami.Chip {
                    required property string modelData
                    readonly property var window: editor.windowFor(modelData)
                    text: window ? window.name : modelData
                    icon.name: window ? window.iconName : "application-x-executable"
                    checkable: false
                    closable: true
                    QQC2.ToolTip.text: window
                        ? i18n("%1 — window class %2", window.name, modelData)
                        : i18n("Window class %1 (not open right now)", modelData)
                    QQC2.ToolTip.visible: hovered
                    QQC2.ToolTip.delay: Kirigami.Units.toolTipDelay
                    onRemoved: editor.remove(modelData)
                }
            }

            QQC2.Label {
                visible: editor.classes.length === 0
                height: Kirigami.Units.gridUnit * 2
                verticalAlignment: Text.AlignVCenter
                color: Kirigami.Theme.disabledTextColor
                text: i18n("No applications yet")
            }
        }
    }

    RowLayout {
        spacing: Kirigami.Units.smallSpacing

        QQC2.Button {
            icon.name: "list-add"
            text: i18n("Choose from Open Windows…")
            onClicked: {
                editor.refresh();
                picker.open();
            }
        }
        QQC2.Button {
            icon.name: "edit-rename"
            text: i18n("Type a Class…")
            checkable: true
            checked: manual.visible
            onToggled: {
                manual.visible = checked;
                if (checked) {
                    manualField.forceActiveFocus();
                }
            }
        }
    }

    RowLayout {
        id: manual
        visible: false
        spacing: Kirigami.Units.smallSpacing

        QQC2.TextField {
            id: manualField
            Layout.fillWidth: true
            placeholderText: i18n("Window class, e.g. org.kde.dolphin")
            onAccepted: addManual.clicked()
        }
        QQC2.Button {
            id: addManual
            icon.name: "list-add"
            text: i18n("Add")
            enabled: manualField.text.trim().length > 0
            onClicked: {
                editor.add(manualField.text);
                manualField.clear();
            }
        }
    }

    Kirigami.Dialog {
        id: picker

        title: i18n("Choose Applications")
        preferredWidth: Kirigami.Units.gridUnit * 28
        preferredHeight: Kirigami.Units.gridUnit * 26
        standardButtons: Kirigami.Dialog.NoButton
        customFooterActions: [
            Kirigami.Action {
                icon.name: "view-refresh"
                text: i18n("Refresh")
                onTriggered: editor.refresh()
            },
            Kirigami.Action {
                icon.name: "dialog-ok-apply"
                text: i18n("Done")
                onTriggered: picker.close()
            }
        ]

        readonly property var shown: {
            const query = search.text.trim().toLowerCase();
            if (!query) {
                return editor.windows;
            }
            return editor.windows.filter(w => (w.name + " " + w.resourceClass + " " + w.caption).toLowerCase().includes(query));
        }

        onOpened: {
            search.clear();
            search.forceActiveFocus();
        }

        ColumnLayout {
            spacing: 0

            QQC2.Label {
                Layout.fillWidth: true
                Layout.leftMargin: Kirigami.Units.largeSpacing
                Layout.rightMargin: Kirigami.Units.largeSpacing
                Layout.topMargin: Kirigami.Units.largeSpacing
                wrapMode: Text.Wrap
                opacity: 0.8
                text: i18n("%1. Tick the applications this applies to; changes are saved at once.", editor.title)
            }

            Kirigami.SearchField {
                id: search
                Layout.fillWidth: true
                Layout.margins: Kirigami.Units.largeSpacing
                placeholderText: i18n("Search open applications")
            }

            Kirigami.Separator {
                Layout.fillWidth: true
            }

            ListView {
                id: list
                Layout.fillWidth: true
                Layout.fillHeight: true
                Layout.minimumHeight: Kirigami.Units.gridUnit * 16
                clip: true
                model: picker.shown

                delegate: QQC2.ItemDelegate {
                    id: item
                    required property var modelData
                    readonly property bool chosen: editor.has(modelData.resourceClass)
                    width: ListView.view.width
                    onClicked: editor.toggle(modelData.resourceClass)

                    contentItem: RowLayout {
                        spacing: Kirigami.Units.largeSpacing

                        Kirigami.Icon {
                            source: item.modelData.iconName
                            fallback: "application-x-executable"
                            implicitWidth: Kirigami.Units.iconSizes.medium
                            implicitHeight: implicitWidth
                        }

                        ColumnLayout {
                            Layout.fillWidth: true
                            spacing: 0

                            QQC2.Label {
                                Layout.fillWidth: true
                                elide: Text.ElideRight
                                font.weight: Font.DemiBold
                                text: item.modelData.name
                            }
                            QQC2.Label {
                                Layout.fillWidth: true
                                elide: Text.ElideRight
                                font: Kirigami.Theme.smallFont
                                opacity: 0.7
                                text: item.modelData.count > 1
                                    ? i18n("%1 · %2 windows", item.modelData.resourceClass, item.modelData.count)
                                    : item.modelData.resourceClass + " · " + item.modelData.caption
                            }
                        }

                        QQC2.CheckBox {
                            checked: item.chosen
                            onToggled: editor.toggle(item.modelData.resourceClass)
                            Accessible.name: item.modelData.name
                        }
                    }
                }

                QQC2.BusyIndicator {
                    anchors.centerIn: parent
                    running: editor.loading && editor.windows.length === 0
                    visible: running
                }

                Kirigami.PlaceholderMessage {
                    anchors.centerIn: parent
                    width: parent.width - Kirigami.Units.gridUnit * 4
                    visible: !editor.loading && list.count === 0
                    icon.name: editor.windows.length === 0 ? "window" : "edit-find"
                    text: editor.windows.length === 0 ? i18n("No open windows found") : i18n("No application matches the search")
                    explanation: editor.windows.length === 0 ? i18n("Open the application, then refresh. A class can also be typed by hand.") : ""
                }
            }
        }
    }
}
