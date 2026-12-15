/*
    SPDX-FileCopyrightText: 2026 MerchiN Studios <merchinstudios@gmail.com>

    SPDX-License-Identifier: MIT
*/

import QtQuick
import QtQuick.Controls as QQC2
import QtQuick.Layouts
import org.kde.kirigami as Kirigami
import org.plasmyr.settings

// Every entry of one KConfigXT description, grouped and searchable.
Kirigami.ScrollablePage {
    id: page

    required property string file
    required property string schemaPath
    property string group: ""          // config group; empty: the schema's own
    property var skipGroups: []
    // [[section title, RegExp on the key]]; the first match wins.
    property var categories: []
    // Config group name -> section title, for schemas without group labels.
    property var groupTitles: ({})
    property Component intro: null

    readonly property var schema: Backend.schema(schemaPath, skipGroups)
    readonly property var rows: {
        const out = [];
        for (const g of schema) {
            for (const e of g.entries) {
                let section = groupTitles[g.name] || g.label;
                for (const [title, pattern] of categories) {
                    if (pattern.test(e.key)) {
                        section = title;
                        break;
                    }
                }
                out.push({ section: section, group: group.length > 0 ? group : g.name, entry: e });
            }
        }
        if (categories.length > 0) {
            const order = categories.map(c => c[0]);
            out.forEach((r, i) => r.position = i);
            out.sort((a, b) => (order.indexOf(a.section) - order.indexOf(b.section)) || (a.position - b.position));
        }
        return out;
    }
    readonly property var filtered: {
        const query = search.text.trim().toLowerCase();
        if (!query) {
            return rows;
        }
        return rows.filter(r => (r.entry.label + " " + r.entry.key + " " + r.entry.tooltip + " " + r.section).toLowerCase().includes(query));
    }

    header: QQC2.ToolBar {
        contentItem: RowLayout {
            Kirigami.SearchField {
                id: search
                Layout.fillWidth: true
                placeholderText: i18n("Search %1 settings", page.rows.length)
            }
        }
    }

    // Section headings are rows of their own so the whole page is one form.
    readonly property var formRows: {
        const out = [];
        filtered.forEach((r, i) => {
            if (i === 0 || filtered[i - 1].section !== r.section) {
                out.push({ section: r.section, group: "", entry: { key: "", type: "", label: "", tooltip: "" } });
            }
            out.push(r);
        });
        return out;
    }

    ColumnLayout {
        spacing: Kirigami.Units.largeSpacing

        Loader {
            Layout.fillWidth: true
            active: page.intro !== null
            visible: active
            sourceComponent: page.intro
        }

        Kirigami.PlaceholderMessage {
            Layout.fillWidth: true
            Layout.topMargin: Kirigami.Units.gridUnit * 4
            visible: page.schema.length === 0
            icon.name: "dialog-warning"
            text: i18n("This component is not installed")
            explanation: i18n("Could not find %1. Reinstall the Plasmyr package.", page.schemaPath)
        }

        Kirigami.PlaceholderMessage {
            Layout.fillWidth: true
            Layout.topMargin: Kirigami.Units.gridUnit * 4
            visible: page.schema.length > 0 && page.filtered.length === 0
            icon.name: "edit-find"
            text: i18n("No setting matches the search")
        }

        ColumnLayout {
            Layout.alignment: Qt.AlignHCenter
            spacing: Kirigami.Units.smallSpacing

            Repeater {
                model: page.formRows
                delegate: EntryRow {
                    required property var modelData
                    file: page.file
                    group: modelData.group
                    entry: modelData.entry
                    section: modelData.section !== undefined && modelData.group === "" ? modelData.section : ""
                }
            }
        }
    }
}
