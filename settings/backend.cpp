/*
    SPDX-FileCopyrightText: 2026 Mustafa Erçin <mmerchin@gmail.com>

    SPDX-License-Identifier: MIT
*/

#include "backend.h"

#include <KConfig>
#include <KConfigGroup>
#include <KLocalizedString>
#include <KSharedConfig>

#include <QColor>
#include <QCoreApplication>
#include <QDBusConnection>
#include <QDBusMessage>
#include <QDomDocument>
#include <QFile>
#include <QProcess>
#include <QRegularExpression>
#include <QStandardPaths>

namespace
{
const QString kwinrc = QStringLiteral("kwinrc");
const QString scriptGroup = QStringLiteral("Script-plasmyr");
const QString decorationFile = QStringLiteral("plasmyr/plasmyrrc");

// While set, translated() collects the strings it is asked for instead of
// translating them; Backend::translatableStrings() uses this.
QStringList *collected = nullptr;

/* The texts in the schemas are English and not part of any catalog of their
 * owners that this app could use, so they are translated in the app's own
 * catalog like its other strings. */
QString translated(const QString &text)
{
    if (text.isEmpty()) {
        return text;
    }
    if (collected) {
        collected->append(text);
        return text;
    }
    const QByteArray utf8 = text.toUtf8();
    return ki18nd("plasmyr-settings", utf8.constData()).toString();
}

/* "WindowOutlineThickness" -> "Window outline thickness" */
QString humanize(const QString &key)
{
    QString out;
    for (int i = 0; i < key.size(); ++i) {
        const QChar c = key.at(i);
        const bool boundary = i > 0 && c.isUpper() && (key.at(i - 1).isLower() || (i + 1 < key.size() && key.at(i + 1).isLower()));
        if (boundary || (i > 0 && c.isDigit() && !key.at(i - 1).isDigit())) {
            out += QLatin1Char(' ');
        }
        out += out.isEmpty() ? c.toUpper() : (boundary && !(i + 1 < key.size() && key.at(i + 1).isUpper()) ? c.toLower() : c);
    }
    return out;
}

QString childText(const QDomElement &element, const QString &tag)
{
    return element.firstChildElement(tag).text().trimmed();
}

QColor parseColor(const QString &text)
{
    const QStringList parts = text.split(QLatin1Char(','));
    if (parts.size() >= 3) {
        return QColor(parts[0].trimmed().toInt(), parts[1].trimmed().toInt(), parts[2].trimmed().toInt(), parts.size() > 3 ? parts[3].trimmed().toInt() : 255);
    }
    return QColor(text);
}

QVariant typedDefault(const QVariantMap &entry)
{
    const QString type = entry.value(QStringLiteral("type")).toString();
    const QString text = entry.value(QStringLiteral("default")).toString();
    if (type == QLatin1String("bool")) {
        return text == QLatin1String("true");
    }
    if (type == QLatin1String("int") || type == QLatin1String("uint")) {
        return text.toInt();
    }
    if (type == QLatin1String("double")) {
        return text.toDouble();
    }
    if (type == QLatin1String("color")) {
        return parseColor(text);
    }
    if (type == QLatin1String("enum")) {
        const QVariantList choices = entry.value(QStringLiteral("choices")).toList();
        for (int i = 0; i < choices.size(); ++i) {
            if (choices[i].toMap().value(QStringLiteral("name")).toString() == text) {
                return i;
            }
        }
        return text.toInt();
    }
    return text;
}

QVariantMap readEntry(const QDomElement &element, const QString &key, const QString &param)
{
    QVariantMap entry;
    entry[QStringLiteral("key")] = key;
    entry[QStringLiteral("type")] = element.attribute(QStringLiteral("type")).trimmed().toLower();
    const QString label = childText(element, QStringLiteral("label"));
    entry[QStringLiteral("label")] = translated(label.isEmpty() ? humanize(key) : label);
    const QString tooltip = childText(element, QStringLiteral("tooltip"));
    entry[QStringLiteral("tooltip")] = translated(tooltip.isEmpty() ? childText(element, QStringLiteral("whatsthis")) : tooltip);

    QString defaultText;
    for (QDomElement d = element.firstChildElement(QStringLiteral("default")); !d.isNull(); d = d.nextSiblingElement(QStringLiteral("default"))) {
        if (!d.hasAttribute(QStringLiteral("param")) || d.attribute(QStringLiteral("param")) == param) {
            defaultText = d.text().trimmed();
            if (d.hasAttribute(QStringLiteral("param"))) {
                break;
            }
        }
    }
    entry[QStringLiteral("default")] = defaultText;

    const QDomElement min = element.firstChildElement(QStringLiteral("min"));
    const QDomElement max = element.firstChildElement(QStringLiteral("max"));
    if (!min.isNull()) {
        entry[QStringLiteral("min")] = min.text().trimmed().toDouble();
    }
    if (!max.isNull()) {
        entry[QStringLiteral("max")] = max.text().trimmed().toDouble();
    }

    QVariantList choices;
    const QDomElement choicesElement = element.firstChildElement(QStringLiteral("choices"));
    for (QDomElement c = choicesElement.firstChildElement(QStringLiteral("choice")); !c.isNull(); c = c.nextSiblingElement(QStringLiteral("choice"))) {
        const QString name = c.attribute(QStringLiteral("name"));
        const QString choiceLabel = childText(c, QStringLiteral("label"));
        choices.append(QVariantMap{{QStringLiteral("name"), name}, {QStringLiteral("label"), translated(choiceLabel.isEmpty() ? humanize(name) : choiceLabel)}});
    }
    entry[QStringLiteral("choices")] = choices;
    entry[QStringLiteral("defaultValue")] = typedDefault(entry);
    return entry;
}
}

Backend::Backend(QObject *parent)
    : QObject(parent)
{
    m_applyTimer.setSingleShot(true);
    m_applyTimer.setInterval(400);
    connect(&m_applyTimer, &QTimer::timeout, this, &Backend::applyNow);
}

QVariantList Backend::schema(const QString &dataPath, const QStringList &skipGroups) const
{
    QFile file(QStandardPaths::locate(QStandardPaths::GenericDataLocation, dataPath));
    QDomDocument document;
    if (!file.open(QIODevice::ReadOnly) || !document.setContent(&file)) {
        return {};
    }

    static const QRegularExpression parameter(QStringLiteral("\\$\\(([^)]*)\\)"));
    QVariantList groups;
    const QDomElement root = document.documentElement();
    for (QDomElement g = root.firstChildElement(QStringLiteral("group")); !g.isNull(); g = g.nextSiblingElement(QStringLiteral("group"))) {
        const QString groupName = g.attribute(QStringLiteral("name"));
        if (skipGroups.contains(groupName)) {
            continue;
        }
        QVariantList entries;
        for (QDomElement e = g.firstChildElement(QStringLiteral("entry")); !e.isNull(); e = e.nextSiblingElement(QStringLiteral("entry"))) {
            const QString key = e.hasAttribute(QStringLiteral("key")) ? e.attribute(QStringLiteral("key")) : e.attribute(QStringLiteral("name"));
            const QDomElement param = e.firstChildElement(QStringLiteral("parameter"));
            if (param.isNull()) {
                entries.append(readEntry(e, key, {}));
                continue;
            }
            const QDomElement values = param.firstChildElement(QStringLiteral("values"));
            for (QDomElement v = values.firstChildElement(QStringLiteral("value")); !v.isNull(); v = v.nextSiblingElement(QStringLiteral("value"))) {
                QString expanded = key;
                expanded.replace(parameter, v.text().trimmed());
                entries.append(readEntry(e, expanded, v.text().trimmed()));
            }
        }
        groups.append(QVariantMap{{QStringLiteral("name"), groupName}, {QStringLiteral("label"), translated(humanize(groupName))}, {QStringLiteral("entries"), entries}});
    }
    return groups;
}

QVariant Backend::value(const QString &file, const QString &group, const QVariantMap &entry) const
{
    KSharedConfigPtr shared = KSharedConfig::openConfig(file, KConfig::NoGlobals);
    shared->reparseConfiguration();
    const KConfigGroup config(shared, group);
    const QString key = entry.value(QStringLiteral("key")).toString();
    const QString type = entry.value(QStringLiteral("type")).toString();
    const QVariant fallback = entry.value(QStringLiteral("defaultValue"));
    if (!config.hasKey(key)) {
        return fallback;
    }
    if (type == QLatin1String("bool")) {
        return config.readEntry(key, fallback.toBool());
    }
    if (type == QLatin1String("int") || type == QLatin1String("uint")) {
        return config.readEntry(key, fallback.toInt());
    }
    if (type == QLatin1String("double")) {
        return config.readEntry(key, fallback.toDouble());
    }
    if (type == QLatin1String("color")) {
        return config.readEntry(key, fallback.value<QColor>());
    }
    if (type == QLatin1String("enum")) {
        const QString raw = config.readEntry(key, QString());
        const QVariantList choices = entry.value(QStringLiteral("choices")).toList();
        for (int i = 0; i < choices.size(); ++i) {
            if (choices[i].toMap().value(QStringLiteral("name")).toString() == raw) {
                return i;
            }
        }
        bool ok = false;
        const int index = raw.toInt(&ok);
        return ok ? index : fallback;
    }
    return config.readEntry(key, fallback.toString());
}

void Backend::setValue(const QString &file, const QString &group, const QVariantMap &entry, const QVariant &value)
{
    KSharedConfigPtr shared = KSharedConfig::openConfig(file, KConfig::NoGlobals);
    KConfigGroup config(shared, group);
    const QString key = entry.value(QStringLiteral("key")).toString();
    const QString type = entry.value(QStringLiteral("type")).toString();

    if (value == entry.value(QStringLiteral("defaultValue"))) {
        config.deleteEntry(key);
    } else if (type == QLatin1String("enum")) {
        const QVariantList choices = entry.value(QStringLiteral("choices")).toList();
        const int index = value.toInt();
        if (index >= 0 && index < choices.size()) {
            config.writeEntry(key, choices[index].toMap().value(QStringLiteral("name")).toString());
        }
    } else if (type == QLatin1String("color")) {
        config.writeEntry(key, value.value<QColor>());
    } else {
        config.writeEntry(key, value);
    }
    shared->sync();
    touched(file, group);
}

bool Backend::isDefault(const QString &file, const QString &group, const QString &key) const
{
    const KConfigGroup config(KSharedConfig::openConfig(file, KConfig::NoGlobals), group);
    return !config.hasKey(key);
}

void Backend::reset(const QString &file, const QString &group, const QString &key)
{
    KSharedConfigPtr shared = KSharedConfig::openConfig(file, KConfig::NoGlobals);
    KConfigGroup(shared, group).deleteEntry(key);
    shared->sync();
    touched(file, group);
}

QString Backend::readString(const QString &file, const QString &group, const QString &key, const QString &fallback) const
{
    KSharedConfigPtr shared = KSharedConfig::openConfig(file, KConfig::NoGlobals);
    shared->reparseConfiguration();
    return KConfigGroup(shared, group).readEntry(key, fallback);
}

void Backend::writeString(const QString &file, const QString &group, const QString &key, const QString &value)
{
    KSharedConfigPtr shared = KSharedConfig::openConfig(file, KConfig::NoGlobals);
    KConfigGroup(shared, group).writeEntry(key, value);
    shared->sync();
    touched(file, group);
}

bool Backend::readBool(const QString &file, const QString &group, const QString &key, bool fallback) const
{
    KSharedConfigPtr shared = KSharedConfig::openConfig(file, KConfig::NoGlobals);
    shared->reparseConfiguration();
    return KConfigGroup(shared, group).readEntry(key, fallback);
}

void Backend::writeBool(const QString &file, const QString &group, const QString &key, bool value)
{
    KSharedConfigPtr shared = KSharedConfig::openConfig(file, KConfig::NoGlobals);
    KConfigGroup(shared, group).writeEntry(key, value);
    shared->sync();
    touched(file, group);
}

QVariantList Backend::shortcuts() const
{
    KSharedConfigPtr shared = KSharedConfig::openConfig(QStringLiteral("kglobalshortcutsrc"), KConfig::NoGlobals);
    shared->reparseConfiguration();
    const KConfigGroup kwin(shared, QStringLiteral("kwin"));
    QVariantList list;
    const QStringList keys = kwin.keyList();
    for (const QString &name : keys) {
        if (!name.startsWith(QLatin1String("Plasmyr"))) {
            continue;
        }
        const QString raw = kwin.readEntry(name, QString());
        const int first = raw.indexOf(QLatin1Char(','));
        const int second = first < 0 ? -1 : raw.indexOf(QLatin1Char(','), first + 1);
        QString active = first < 0 ? raw : raw.left(first);
        if (active == QLatin1String("none")) {
            active.clear();
        }
        QString label = second < 0 ? name : raw.mid(second + 1);
        label.remove(QRegularExpression(QStringLiteral("^Plasmyr:\\s*")));
        label = translated(label);
        list.append(QVariantMap{{QStringLiteral("name"), name}, {QStringLiteral("keys"), active.replace(QLatin1Char('\t'), QStringLiteral(", "))}, {QStringLiteral("label"), label}});
    }
    std::sort(list.begin(), list.end(), [](const QVariant &a, const QVariant &b) {
        return a.toMap().value(QStringLiteral("label")).toString().localeAwareCompare(b.toMap().value(QStringLiteral("label")).toString()) < 0;
    });
    return list;
}

void Backend::run(const QString &program, const QStringList &arguments) const
{
    QProcess::startDetached(program, arguments);
}

void Backend::touched(const QString &file, const QString &group)
{
    m_dirty.insert(file + QLatin1Char('|') + group);
    m_applyTimer.start();
    Q_EMIT changed();
}

void Backend::applyNow()
{
    m_applyTimer.stop();
    if (m_dirty.isEmpty()) {
        return;
    }
    const QSet<QString> dirty = std::exchange(m_dirty, {});
    QDBusConnection bus = QDBusConnection::sessionBus();
    auto call = [&bus](const QString &path, const QString &interface, const QString &method, const QVariantList &args = {}) {
        QDBusMessage message = QDBusMessage::createMethodCall(QStringLiteral("org.kde.KWin"), path, interface, method);
        message.setArguments(args);
        bus.call(message, QDBus::Block, 2000);
    };
    auto signal = [&bus](const QString &path, const QString &interface, const QString &name, const QVariantList &args = {}) {
        QDBusMessage message = QDBusMessage::createSignal(path, interface, name);
        message.setArguments(args);
        bus.send(message);
    };

    bool reconfigure = false;
    for (const QString &item : dirty) {
        const QString file = item.section(QLatin1Char('|'), 0, 0);
        const QString group = item.section(QLatin1Char('|'), 1);
        if (file == kwinrc && group == scriptGroup) {
            // A KWin script reads its configuration when it starts.
            call(QStringLiteral("/Scripting"), QStringLiteral("org.kde.kwin.Scripting"), QStringLiteral("unloadScript"), {QStringLiteral("plasmyr")});
            call(QStringLiteral("/Scripting"), QStringLiteral("org.kde.kwin.Scripting"), QStringLiteral("start"));
        } else if (file == decorationFile) {
            signal(QStringLiteral("/KWin"), QStringLiteral("org.kde.KWin"), QStringLiteral("reloadConfig"));
            signal(QStringLiteral("/PlasmyrDecoration"), QStringLiteral("org.kde.Plasmyr.Style"), QStringLiteral("reparseConfiguration"));
            signal(QStringLiteral("/PlasmyrStyle"), QStringLiteral("org.kde.Plasmyr.Style"), QStringLiteral("reparseConfiguration"));
        } else if (file == QLatin1String("kdeglobals")) {
            // KGlobalSettings::StyleChanged
            signal(QStringLiteral("/KGlobalSettings"), QStringLiteral("org.kde.KGlobalSettings"), QStringLiteral("notifyChange"), {2, 0});
        } else if (file == kwinrc && group == QLatin1String("Plugins")) {
            // Switch the script and the effect on and off in the running KWin
            // right away, so neither needs a new session. A freshly installed
            // effect loads like this too; only an updated one waits for the
            // next session, as KWin never unloads a library it has loaded.
            const KConfigGroup plugins(KSharedConfig::openConfig(kwinrc, KConfig::NoGlobals), group);
            if (plugins.readEntry("plasmyrEnabled", false)) {
                call(QStringLiteral("/Scripting"), QStringLiteral("org.kde.kwin.Scripting"), QStringLiteral("start"));
            } else {
                call(QStringLiteral("/Scripting"), QStringLiteral("org.kde.kwin.Scripting"), QStringLiteral("unloadScript"), {QStringLiteral("plasmyr")});
            }
            const auto effect = [&plugins, &call](const QString &id, bool byDefault) {
                call(QStringLiteral("/Effects"),
                     QStringLiteral("org.kde.kwin.Effects"),
                     plugins.readEntry(id + QLatin1String("Enabled"), byDefault) ? QStringLiteral("loadEffect") : QStringLiteral("unloadEffect"),
                     {id});
            };
            effect(QStringLiteral("plasmyrclip"), true);
            effect(QStringLiteral("plasmyrmotion"), true);
            effect(QStringLiteral("kwin4_effect_geometry_change"), false);
            reconfigure = true;
        } else if (file == kwinrc) {
            reconfigure = true;
        }
    }
    if (reconfigure) {
        call(QStringLiteral("/KWin"), QStringLiteral("org.kde.KWin"), QStringLiteral("reconfigure"));
    }
}

QStringList Backend::translatableStrings(const QStringList &schemaPaths)
{
    QStringList out;
    collected = &out;
    Backend backend;
    for (const QString &path : schemaPaths) {
        backend.schema(path);
    }
    backend.shortcuts();
    collected = nullptr;
    out.removeDuplicates();
    return out;
}

void Backend::restart() const
{
    QProcess::startDetached(QCoreApplication::applicationFilePath(), QCoreApplication::arguments().mid(1));
    QCoreApplication::quit();
}
