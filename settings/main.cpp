/*
    SPDX-FileCopyrightText: 2026 MerchiN Studios <merchinstudios@gmail.com>

    SPDX-License-Identifier: MIT
*/

#include "backend.h"

#include <KAboutData>
#include <KConfig>
#include <KConfigGroup>
#include <KLocalizedQmlContext>
#include <KLocalizedString>
#include <KSharedConfig>

#include <QApplication>
#include <QCommandLineParser>
#include <QIcon>
#include <QQmlApplicationEngine>
#include <QQuickStyle>
#include <QQuickWindow>
#include <QTimer>

#include <cstdio>

int main(int argc, char **argv)
{
    QApplication app(argc, argv);
    KLocalizedString::setApplicationDomain("plasmyr-settings");
    // The language picked on the Overview page; empty follows the system.
    const QString language = KConfigGroup(KSharedConfig::openConfig(QStringLiteral("plasmyrsettingsrc")), QStringLiteral("General")).readEntry("Language", QString());
    if (!language.isEmpty()) {
        KLocalizedString::setLanguages({language});
    }
    if (qEnvironmentVariableIsEmpty("QT_QUICK_CONTROLS_STYLE")) {
        QQuickStyle::setStyle(QStringLiteral("org.kde.desktop"));
    }

    KAboutData about(QStringLiteral("plasmyr"),
                     i18n("Plasmyr Settings"),
                     QStringLiteral(PLASMYR_VERSION),
                     i18n("Tiling, window decoration, application style and shortcuts in one place"),
                     KAboutLicense::MIT,
                     i18n("Based on Krohnkite and Klassy"),
                     {},
                     QStringLiteral("https://github.com/mmerchin/hyprkite"));
    about.addAuthor(QStringLiteral("MerchiN Studios"), {}, QStringLiteral("merchinstudios@gmail.com"));
    about.setDesktopFileName(QStringLiteral("org.plasmyr.settings"));
    KAboutData::setApplicationData(about);
    app.setWindowIcon(QIcon::fromTheme(QStringLiteral("plasmyr")));

    QCommandLineParser parser;
    about.setupCommandLine(&parser);
    // Development aid: render one page to an image and quit.
    QCommandLineOption screenshot(QStringLiteral("screenshot"), QStringLiteral("Save the window to <file> and quit."), QStringLiteral("file"));
    QCommandLineOption page(QStringLiteral("page"), QStringLiteral("Open page <index>."), QStringLiteral("index"), QStringLiteral("0"));
    // Translation aid: print the schema and shortcut texts as a POT body.
    QCommandLineOption dumpStrings(QStringLiteral("dump-strings"), QStringLiteral("Print the translatable schema texts and quit."));
    parser.addOption(screenshot);
    parser.addOption(page);
    parser.addOption(dumpStrings);
    parser.process(app);
    about.processCommandLine(&parser);

    if (parser.isSet(dumpStrings)) {
        const QStringList texts = Backend::translatableStrings({QStringLiteral("kwin/scripts/plasmyr/contents/config/main.xml"),
                                                                QStringLiteral("kwin/effects/plasmyrmotion/contents/config/main.xml"),
                                                                QStringLiteral("config.kcfg/plasmyr-decoration.kcfg"),
                                                                QStringLiteral("config.kcfg/plasmyr.kcfg")});
        for (QString text : texts) {
            text.replace(QLatin1Char('\\'), QStringLiteral("\\\\")).replace(QLatin1Char('"'), QStringLiteral("\\\"")).replace(QLatin1Char('\n'), QStringLiteral("\\n"));
            std::printf("\nmsgid \"%s\"\nmsgstr \"\"\n", qUtf8Printable(text));
        }
        return 0;
    }

    QQmlApplicationEngine engine;
    KLocalization::setupLocalizedContext(&engine);
    engine.setInitialProperties({{QStringLiteral("startPage"), parser.value(page).toInt()}});
    engine.loadFromModule("org.plasmyr.settings", "Main");
    if (engine.rootObjects().isEmpty()) {
        return 1;
    }

    if (parser.isSet(screenshot)) {
        auto *window = qobject_cast<QQuickWindow *>(engine.rootObjects().constFirst());
        const QString file = parser.value(screenshot);
        QTimer::singleShot(1500, window, [window, file]() {
            window->grabWindow().save(file);
            QCoreApplication::quit();
        });
    }
    return app.exec();
}
