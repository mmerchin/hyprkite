/*
    SPDX-FileCopyrightText: 2026 Mustafa Erçin <mmerchin@gmail.com>

    SPDX-License-Identifier: MIT
*/

#include <KAboutData>
#include <KLocalizedQmlContext>
#include <KLocalizedString>

#include <QApplication>
#include <QCommandLineParser>
#include <QIcon>
#include <QQmlApplicationEngine>
#include <QQuickStyle>
#include <QQuickWindow>
#include <QTimer>

int main(int argc, char **argv)
{
    QApplication app(argc, argv);
    KLocalizedString::setApplicationDomain("plasmyr-settings");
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
    about.addAuthor(QStringLiteral("Mustafa Erçin"), {}, QStringLiteral("mmerchin@gmail.com"));
    about.setDesktopFileName(QStringLiteral("org.plasmyr.settings"));
    KAboutData::setApplicationData(about);
    app.setWindowIcon(QIcon::fromTheme(QStringLiteral("plasmyr")));

    QCommandLineParser parser;
    about.setupCommandLine(&parser);
    // Development aid: render one page to an image and quit.
    QCommandLineOption screenshot(QStringLiteral("screenshot"), QStringLiteral("Save the window to <file> and quit."), QStringLiteral("file"));
    QCommandLineOption page(QStringLiteral("page"), QStringLiteral("Open page <index>."), QStringLiteral("index"), QStringLiteral("0"));
    parser.addOption(screenshot);
    parser.addOption(page);
    parser.process(app);
    about.processCommandLine(&parser);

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
