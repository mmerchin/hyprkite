/*
    SPDX-FileCopyrightText: 2026 MerchiN Studios <merchinstudios@gmail.com>

    SPDX-License-Identifier: MIT
*/

#include <KCModule>
#include <KLocalizedString>
#include <KPluginFactory>

#include <QDialog>
#include <QFileInfo>
#include <QIcon>
#include <QLabel>
#include <QProcess>
#include <QPushButton>
#include <QStandardPaths>
#include <QTimer>
#include <QVBoxLayout>

// The Configure button of the KWin Scripts page. Plasmyr's settings live in
// the Plasmyr Settings app, so this opens the app and closes the dialog it was
// shown in; the page itself is only seen when the app cannot be started.
class PlasmyrKcm : public KCModule
{
    Q_OBJECT

public:
    PlasmyrKcm(QObject *parent, const KPluginMetaData &data)
        : KCModule(parent, data)
    {
        setButtons(NoAdditionalButton);

        auto *layout = new QVBoxLayout(widget());
        layout->addStretch();

        auto *icon = new QLabel(widget());
        icon->setPixmap(QIcon::fromTheme(QStringLiteral("plasmyr")).pixmap(64));
        icon->setAlignment(Qt::AlignCenter);
        layout->addWidget(icon);

        auto *text = new QLabel(i18n("Plasmyr is set up in the Plasmyr Settings app."), widget());
        text->setAlignment(Qt::AlignCenter);
        text->setWordWrap(true);
        layout->addWidget(text);

        m_error = new QLabel(i18n("Plasmyr Settings could not be started."), widget());
        m_error->setAlignment(Qt::AlignCenter);
        m_error->setVisible(false);
        layout->addWidget(m_error);

        auto *open = new QPushButton(QIcon::fromTheme(QStringLiteral("plasmyr")), i18n("Open Plasmyr Settings"), widget());
        connect(open, &QPushButton::clicked, this, &PlasmyrKcm::openSettings);
        layout->addWidget(open, 0, Qt::AlignCenter);
        layout->addStretch();

        // Wait until the page sits in its dialog, so the dialog can be closed.
        QTimer::singleShot(0, this, &PlasmyrKcm::openSettings);
    }

private:
    void openSettings()
    {
        QString program = QStringLiteral(PLASMYR_BINARY);
        if (!QFileInfo::exists(program)) {
            program = QStandardPaths::findExecutable(QStringLiteral("plasmyr"));
        }
        if (program.isEmpty() || !QProcess::startDetached(program, {})) {
            m_error->setVisible(true);
            return;
        }
        // Only a dialog of its own is closed, never a window the page is embedded in.
        if (auto *dialog = qobject_cast<QDialog *>(widget()->window())) {
            QMetaObject::invokeMethod(dialog, &QDialog::reject, Qt::QueuedConnection);
        }
    }

    QLabel *m_error = nullptr;
};

K_PLUGIN_CLASS_WITH_JSON(PlasmyrKcm, "kcm_plasmyr.json")

#include "plasmyrkcm.moc"
