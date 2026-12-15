/*
    SPDX-FileCopyrightText: 2026 MerchiN Studios <merchinstudios@gmail.com>

    SPDX-License-Identifier: MIT
*/

#pragma once

#include <QObject>
#include <QSet>
#include <QTimer>
#include <QVariant>
#include <QtQml/qqmlregistration.h>

/* Reads and writes every Plasmyr setting for the QML pages.
 *
 * Settings live where their owners read them: the tiling script in kwinrc
 * [Script-plasmyr], the decoration and the application style in
 * plasmyr/plasmyrrc, desktop effects and the decoration choice in kwinrc.
 * Their descriptions come from the KConfigXT files the components install,
 * so every option shows up here without being listed twice. Changes are
 * written at once and applied after a short pause. */
class Backend : public QObject
{
    Q_OBJECT
    Q_CLASSINFO("D-Bus Interface", "org.plasmyr.settings.Backend")
    QML_ELEMENT
    QML_SINGLETON

public:
    explicit Backend(QObject *parent = nullptr);

    /* Groups of entries from an installed .kcfg/.xml file, located in the
     * XDG data directories. Each entry: key, type, label, tooltip, default,
     * min, max, choices [{name, label}]. Parameterised entries are expanded. */
    Q_INVOKABLE QVariantList schema(const QString &dataPath, const QStringList &skipGroups = {}) const;

    Q_INVOKABLE QVariant value(const QString &file, const QString &group, const QVariantMap &entry) const;
    Q_INVOKABLE void setValue(const QString &file, const QString &group, const QVariantMap &entry, const QVariant &value);
    Q_INVOKABLE bool isDefault(const QString &file, const QString &group, const QString &key) const;
    Q_INVOKABLE void reset(const QString &file, const QString &group, const QString &key);

    Q_INVOKABLE QString readString(const QString &file, const QString &group, const QString &key, const QString &fallback = {}) const;
    Q_INVOKABLE void writeString(const QString &file, const QString &group, const QString &key, const QString &value);
    Q_INVOKABLE bool readBool(const QString &file, const QString &group, const QString &key, bool fallback) const;
    Q_INVOKABLE void writeBool(const QString &file, const QString &group, const QString &key, bool value);

    /* Plasmyr's global shortcuts as [{name, keys, label}]. */
    Q_INVOKABLE QVariantList shortcuts() const;
    Q_INVOKABLE void run(const QString &program, const QStringList &arguments = {}) const;

    Q_INVOKABLE void applyNow();

    /* Asks KWin for the windows open right now; the answer arrives as
     * windowsListed(). */
    Q_INVOKABLE void listWindows();

    /* The report of the KWin script started by listWindows() as one entry
     * per application: name (from its desktop file, else the class),
     * resourceClass, resourceName, caption (of its first window), iconName,
     * count. Sorted by name. */
    static QVariantList windowsFromReport(const QString &json);

    /* Starts the app again, for a new language to take effect. */
    Q_INVOKABLE void restart() const;

    /* Every schema and shortcut text the pages show, untranslated, for the
     * translation template (plasmyr --dump-strings). */
    static QStringList translatableStrings(const QStringList &schemaPaths);

public Q_SLOTS:
    /* Called over D-Bus by the KWin script that listWindows() loads. */
    Q_SCRIPTABLE void reportWindows(const QString &json);

Q_SIGNALS:
    void changed();
    void windowsListed(const QVariantList &windows);

private:
    void touched(const QString &file, const QString &group);
    void finishWindowList();

    QTimer m_windowListTimer;
    bool m_windowListExported = false;

    QTimer m_applyTimer;
    QSet<QString> m_dirty;
};
