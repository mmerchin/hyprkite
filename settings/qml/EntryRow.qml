/*
    SPDX-FileCopyrightText: 2026 MerchiN Studios <merchinstudios@gmail.com>

    SPDX-License-Identifier: MIT
*/

import QtQuick
import QtQuick.Controls as QQC2
import QtQuick.Dialogs
import QtQuick.Layouts
import org.kde.kirigami as Kirigami
import org.plasmyr.settings

// One setting laid out like a wide Kirigami.FormLayout row in System
// Settings: a right-aligned label column (empty for a check box, which carries
// its own text), the editor beside it, then a help button for the longer
// explanation and a button that returns a changed setting to its default.
// FormLayout itself is not used because these labels are whole sentences and
// would push it into its narrow, label-above layout; here they wrap instead.
// With `section` set the row is a section heading instead.
RowLayout {
    id: row

    required property string file
    required property string group
    required property var entry
    property string section: ""
    property real labelWidth: Kirigami.Units.gridUnit * 18

    property var current: section ? undefined : Backend.value(file, group, entry)
    property bool changedFromDefault: !section && !Backend.isDefault(file, group, entry.key)
    readonly property string type: entry.type
    // Comma-separated lists of window classes, edited with a picker.
    readonly property var classListKeys: ["ignoreClass", "tilingClass"]

    function save(value) {
        Backend.setValue(file, group, entry, value);
        reload();
    }
    function reload() {
        current = Backend.value(file, group, entry);
        changedFromDefault = !Backend.isDefault(file, group, entry.key);
    }

    spacing: Kirigami.Units.smallSpacing

    Kirigami.Heading {
        visible: row.section.length > 0
        Layout.topMargin: Kirigami.Units.gridUnit
        Layout.leftMargin: row.labelWidth + Kirigami.Units.largeSpacing
        level: 3
        text: row.section
    }

    QQC2.Label {
        visible: !row.section
        Layout.preferredWidth: row.labelWidth
        Layout.rightMargin: Kirigami.Units.largeSpacing - row.spacing
        horizontalAlignment: Text.AlignRight
        wrapMode: Text.Wrap
        text: row.type === "bool" ? "" : row.entry.label + ":"
    }

    Loader {
        id: editor
        visible: !row.section
        active: !row.section
        sourceComponent: {
            switch (row.type) {
            case "bool": return boolEditor;
            case "int": case "uint": return intEditor;
            case "double": return doubleEditor;
            case "enum": return enumEditor;
            case "color": return colorEditor;
            default: return row.classListKeys.includes(row.entry.key) ? classListEditor : textEditor;
            }
        }
    }

    Kirigami.ContextualHelpButton {
        visible: !row.section && row.entry.tooltip.length > 0
        toolTipText: row.entry.tooltip
    }

    QQC2.ToolButton {
        visible: !row.section && row.changedFromDefault
        icon.name: "edit-reset"
        display: QQC2.AbstractButton.IconOnly
        text: i18n("Reset to default")
        QQC2.ToolTip.text: text
        QQC2.ToolTip.visible: hovered
        onClicked: {
            Backend.reset(row.file, row.group, row.entry.key);
            row.reload();
        }
    }

    Component {
        id: boolEditor
        // A plain CheckBox does not wrap its text, so the text is a label of
        // its own that toggles the box as well.
        RowLayout {
            spacing: 0
            QQC2.CheckBox {
                id: box
                Accessible.name: row.entry.label
                checked: row.current === true
                onToggled: row.save(checked)
            }
            QQC2.Label {
                Layout.maximumWidth: Kirigami.Units.gridUnit * 24
                wrapMode: Text.Wrap
                text: row.entry.label
                TapHandler {
                    onTapped: row.save(!box.checked)
                }
            }
        }
    }

    Component {
        id: intEditor
        QQC2.SpinBox {
            editable: true
            from: row.entry.min !== undefined ? row.entry.min : -100000
            to: row.entry.max !== undefined ? row.entry.max : 100000
            value: row.current
            onValueModified: row.save(value)
        }
    }

    Component {
        id: doubleEditor
        QQC2.SpinBox {
            readonly property int scale: 100
            editable: true
            from: (row.entry.min !== undefined ? row.entry.min : -1000) * scale
            to: (row.entry.max !== undefined ? row.entry.max : 1000) * scale
            stepSize: 5
            value: Math.round(row.current * scale)
            textFromValue: (v, locale) => Number(v / scale).toLocaleString(locale, "f", 2)
            valueFromText: (text, locale) => Math.round(Number.fromLocaleString(locale, text) * scale)
            onValueModified: row.save(value / scale)
        }
    }

    Component {
        id: enumEditor
        QQC2.ComboBox {
            model: row.entry.choices.map(c => c.label)
            currentIndex: row.current
            onActivated: index => row.save(index)
        }
    }

    Component {
        id: colorEditor
        QQC2.Button {
            implicitWidth: Kirigami.Units.gridUnit * 4
            contentItem: Rectangle {
                color: row.current
                radius: Kirigami.Units.cornerRadius
                border.color: Kirigami.Theme.textColor
                border.width: 1
                implicitHeight: Kirigami.Units.gridUnit
            }
            onClicked: dialog.open()
            ColorDialog {
                id: dialog
                selectedColor: row.current
                options: ColorDialog.ShowAlphaChannel
                onAccepted: row.save(selectedColor)
            }
        }
    }

    Component {
        id: classListEditor
        ClassListEditor {
            value: row.current
            title: row.entry.label
            onEdited: value => row.save(value)
        }
    }

    Component {
        id: textEditor
        QQC2.TextField {
            implicitWidth: Kirigami.Units.gridUnit * 16
            text: row.current
            onEditingFinished: if (text !== row.current) row.save(text)
        }
    }
}
