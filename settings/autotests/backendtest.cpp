/*
    SPDX-FileCopyrightText: 2026 MerchiN Studios <merchinstudios@gmail.com>

    SPDX-License-Identifier: MIT
*/

#include "backend.h"

#include <KConfigGroup>
#include <KSharedConfig>

#include <QColor>
#include <QDir>
#include <QFile>
#include <QStandardPaths>
#include <QTemporaryDir>
#include <QTest>

class BackendTest : public QObject
{
    Q_OBJECT

private:
    QTemporaryDir m_home;

    QVariantMap entry(const QString &key) const
    {
        for (const QVariant &group : Backend().schema(QStringLiteral("config.kcfg/test.kcfg"))) {
            for (const QVariant &e : group.toMap().value(QStringLiteral("entries")).toList()) {
                if (e.toMap().value(QStringLiteral("key")) == key) {
                    return e.toMap();
                }
            }
        }
        return {};
    }

    QString raw(const QString &key) const
    {
        KSharedConfigPtr config = KSharedConfig::openConfig(QStringLiteral("testrc"), KConfig::NoGlobals);
        config->reparseConfiguration();
        return KConfigGroup(config, QStringLiteral("Main")).readEntry(key, QStringLiteral("<unset>"));
    }

private Q_SLOTS:
    void initTestCase()
    {
        // Never touch the real configuration.
        qputenv("XDG_CONFIG_HOME", m_home.filePath(QStringLiteral("config")).toUtf8());
        qputenv("XDG_DATA_HOME", m_home.filePath(QStringLiteral("data")).toUtf8());
        QStandardPaths::setTestModeEnabled(false);
        QDir().mkpath(m_home.filePath(QStringLiteral("data/config.kcfg")));
        QVERIFY(QFile::copy(QFINDTESTDATA("test.kcfg"), m_home.filePath(QStringLiteral("data/config.kcfg/test.kcfg"))));
    }

    void parsesLabelsLimitsAndParameters()
    {
        const QVariantMap gap = entry(QStringLiteral("Gap"));
        QCOMPARE(gap.value(QStringLiteral("label")).toString(), QStringLiteral("Gap size"));
        QCOMPARE(gap.value(QStringLiteral("max")).toInt(), 64);
        QCOMPARE(gap.value(QStringLiteral("defaultValue")).toInt(), 4);

        QCOMPARE(entry(QStringLiteral("WindowCornerRadius")).value(QStringLiteral("label")).toString(), QStringLiteral("Window corner radius"));
        QCOMPARE(entry(QStringLiteral("ColorsActive")).value(QStringLiteral("defaultValue")).toInt(), 1);
        QCOMPARE(entry(QStringLiteral("ColorsInactive")).value(QStringLiteral("defaultValue")).toInt(), 0);

        const QVariantList groups = Backend().schema(QStringLiteral("config.kcfg/test.kcfg"), {QStringLiteral("Skipped")});
        QCOMPARE(groups.size(), 1);
    }

    void writesNamesColorsAndDropsDefaults()
    {
        Backend backend;
        const QString file = QStringLiteral("testrc");
        const QString group = QStringLiteral("Main");

        backend.setValue(file, group, entry(QStringLiteral("Shape")), 1);
        QCOMPARE(raw(QStringLiteral("Shape")), QStringLiteral("RoundedRectangle"));
        QCOMPARE(backend.value(file, group, entry(QStringLiteral("Shape"))).toInt(), 1);

        backend.setValue(file, group, entry(QStringLiteral("Outline")), QColor(170, 108, 109));
        QCOMPARE(raw(QStringLiteral("Outline")), QStringLiteral("170,108,109"));

        backend.setValue(file, group, entry(QStringLiteral("Gap")), 12);
        QCOMPARE(raw(QStringLiteral("Gap")), QStringLiteral("12"));
        QVERIFY(!backend.isDefault(file, group, QStringLiteral("Gap")));

        backend.setValue(file, group, entry(QStringLiteral("Gap")), 4);
        QCOMPARE(raw(QStringLiteral("Gap")), QStringLiteral("<unset>"));
        QVERIFY(backend.isDefault(file, group, QStringLiteral("Gap")));

        backend.setValue(file, group, entry(QStringLiteral("Shape")), 1);
        backend.reset(file, group, QStringLiteral("Shape"));
        QCOMPARE(backend.value(file, group, entry(QStringLiteral("Shape"))).toInt(), 0);
    }

    void readsEnumsStoredAsNumbers()
    {
        KSharedConfigPtr config = KSharedConfig::openConfig(QStringLiteral("testrc"), KConfig::NoGlobals);
        KConfigGroup(config, QStringLiteral("Main")).writeEntry("Shape", 1);
        config->sync();
        QCOMPARE(Backend().value(QStringLiteral("testrc"), QStringLiteral("Main"), entry(QStringLiteral("Shape"))).toInt(), 1);
    }

    void windowsAreGroupedByApplication()
    {
        const QVariantList apps = Backend::windowsFromReport(QStringLiteral(
            R"([{"resourceClass":"zen","resourceName":"zen","caption":"GitHub","desktopFile":""},
                {"resourceClass":"org.kde.dolphin","resourceName":"dolphin","caption":"Home","desktopFile":""},
                {"resourceClass":"Zen","resourceName":"zen","caption":"Mail","desktopFile":""},
                {"resourceClass":"","resourceName":"x","caption":"nameless","desktopFile":""}])"));
        QCOMPARE(apps.size(), 2);
        const QVariantMap dolphin = apps.at(0).toMap();
        QCOMPARE(dolphin.value(QStringLiteral("resourceClass")).toString(), QStringLiteral("org.kde.dolphin"));
        QCOMPARE(dolphin.value(QStringLiteral("name")).toString(), QStringLiteral("org.kde.dolphin"));
        QCOMPARE(dolphin.value(QStringLiteral("count")).toInt(), 1);
        const QVariantMap zen = apps.at(1).toMap();
        QCOMPARE(zen.value(QStringLiteral("caption")).toString(), QStringLiteral("GitHub"));
        QCOMPARE(zen.value(QStringLiteral("count")).toInt(), 2);
        QVERIFY(!zen.value(QStringLiteral("iconName")).toString().isEmpty());
        QVERIFY(Backend::windowsFromReport(QStringLiteral("not json")).isEmpty());
    }
};

QTEST_GUILESS_MAIN(BackendTest)
#include "backendtest.moc"
