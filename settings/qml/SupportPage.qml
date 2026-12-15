/*
    SPDX-FileCopyrightText: 2026 MerchiN Studios <merchinstudios@gmail.com>

    SPDX-License-Identifier: MIT
*/

import QtQuick
import QtQuick.Controls as QQC2
import QtQuick.Layouts
import org.kde.kirigami as Kirigami

Kirigami.ScrollablePage {
    title: i18n("Support")

    ColumnLayout {
        spacing: Kirigami.Units.largeSpacing

        Kirigami.Icon {
            Layout.alignment: Qt.AlignHCenter
            Layout.topMargin: Kirigami.Units.gridUnit * 2
            source: "love"
            implicitWidth: Kirigami.Units.iconSizes.huge
            implicitHeight: implicitWidth
        }
        Kirigami.Heading {
            Layout.alignment: Qt.AlignHCenter
            text: i18n("Support Plasmyr Development")
        }
        QQC2.Label {
            Layout.alignment: Qt.AlignHCenter
            Layout.maximumWidth: Kirigami.Units.gridUnit * 24
            horizontalAlignment: Text.AlignHCenter
            wrapMode: Text.Wrap
            opacity: 0.8
            text: i18n("If you found this tool useful and want me to continue developing it, you can buy me a coffee!")
        }
        QQC2.Button {
            Layout.alignment: Qt.AlignHCenter
            font.bold: true
            text: i18n("☕ Buy Me a Coffee")
            onClicked: Qt.openUrlExternally("https://buymeacoffee.com/merchin")
        }
        Image {
            Layout.alignment: Qt.AlignHCenter
            source: "buymeacoffee-qr.png"
            smooth: false
            fillMode: Image.PreserveAspectFit
            Layout.preferredWidth: Kirigami.Units.gridUnit * 9
            Layout.preferredHeight: Layout.preferredWidth
        }
        QQC2.Label {
            Layout.alignment: Qt.AlignHCenter
            opacity: 0.7
            text: i18n("Scan the code with your phone to open the page.")
        }

        Kirigami.Separator { Layout.fillWidth: true; Layout.topMargin: Kirigami.Units.gridUnit }

        QQC2.Label {
            Layout.fillWidth: true
            wrapMode: Text.Wrap
            textFormat: Text.StyledText
            onLinkActivated: link => Qt.openUrlExternally(link)
            text: i18n("Plasmyr is built on <a href=\"https://codeberg.org/anametologin/Krohnkite\">Krohnkite</a> by Eon S. Jeon and anametologin (MIT) and <a href=\"https://github.com/paulmcauley/klassy\">Klassy</a> by Paul A McAuley (GPL). Thank you!")
        }
    }
}
