/*
    SPDX-FileCopyrightText: 2026 Hyprkite contributors
    SPDX-License-Identifier: MIT

    Hyprland draws a tiled window only inside its tile: when the client keeps a
    larger buffer than the tile, the rest is cut off. KWin scripts cannot change
    how a window is painted, so Hyprkite tells this effect the tile size of such
    windows over D-Bus and the effect clips them to it.

    D-Bus: org.kde.KWin /HyprkiteClip org.hyprkite.Clip
      setClip(QString internalId, double width, double height)
      clearClip(QString internalId)
    The clip rectangle starts at the window's frame position, so it follows the
    window when it moves.
*/

#include <QCoreApplication>

#include <effect/effect.h>
#include <effect/effecthandler.h>
#include <effect/effectwindow.h>
#include <core/renderviewport.h>

#include <QDBusConnection>
#include <QHash>
#include <QSizeF>
#include <QUuid>

namespace KWin
{

class HyprkiteClipEffect : public Effect
{
    Q_OBJECT
    Q_CLASSINFO("D-Bus Interface", "org.hyprkite.Clip")

public:
    HyprkiteClipEffect()
    {
        QDBusConnection::sessionBus().registerObject(QStringLiteral("/HyprkiteClip"), this,
                                                     QDBusConnection::ExportScriptableSlots);
        connect(effects, &EffectsHandler::windowClosed, this, [this](EffectWindow *w) {
            m_clips.remove(w->internalId());
        });
    }

    ~HyprkiteClipEffect() override
    {
        QDBusConnection::sessionBus().unregisterObject(QStringLiteral("/HyprkiteClip"));
    }

    /* KWin has no stable plugin ABI, so only load into the KWin this was
     * built against; after a KWin update the effect stays off until rebuilt. */
    static bool supported()
    {
        return QCoreApplication::applicationVersion() == QStringLiteral(HYPRKITE_KWIN_VERSION);
    }

    /* Kept in the paint chain while any window has a clip. */
    bool isActive() const override
    {
        return !m_clips.isEmpty();
    }

    int requestedEffectChainPosition() const override
    {
        /* Late, so the clip applies to what the other effects drew. */
        return 95;
    }

    void prePaintWindow(RenderView *view, EffectWindow *w, WindowPrePaintData &data) override
    {
        if (clipFor(w).has_value()) {
            /* Makes the renderer honour the device region as a scissor. */
            data.setTransformed();
        }
        effects->prePaintWindow(view, w, data);
    }

    /*
     * The decoration draws its outline and shadow outside the frame. Keep the
     * left and top ones where they are, and move the right and bottom ones
     * (and the corner between them) from the real frame edge to the cut edge,
     * so the clipped window keeps a complete outline.
     */
    bool paintWindow(const RenderTarget &renderTarget, const RenderViewport &viewport, EffectWindow *w, int mask,
                     const Region &deviceRegion, WindowPaintData &data) override
    {
        const std::optional<RectF> clip = clipFor(w);
        if (!clip.has_value()) {
            return effects->paintWindow(renderTarget, viewport, w, mask, deviceRegion, data);
        }
        const RectF frame = w->frameGeometry();
        const RectF expanded = w->expandedGeometry();
        const qreal dx = frame.right() - clip->right();
        const qreal dy = frame.bottom() - clip->bottom();
        const qreal outerRight = expanded.right() - dx;
        const qreal outerBottom = expanded.bottom() - dy;

        const auto paintPart = [&](const RectF &area, qreal tx, qreal ty) {
            if (area.width() <= 0 || area.height() <= 0) {
                return;
            }
            const Region part = deviceRegion & Region(viewport.mapToDeviceCoordinatesAligned(area));
            if (part.isEmpty()) {
                return;
            }
            WindowPaintData moved(data);
            moved.translate(tx, ty);
            effects->paintWindow(renderTarget, viewport, w, mask, part, moved);
        };

        /* The window up to the cut, with the outline on its left and top. */
        const RectF main(expanded.topLeft(), QPointF(clip->right(), clip->bottom()));
        const Region mainRegion = deviceRegion & Region(viewport.mapToDeviceCoordinatesAligned(main));
        const bool painted = effects->paintWindow(renderTarget, viewport, w, mask, mainRegion, data);

        paintPart(RectF(QPointF(clip->right(), expanded.top()), QPointF(outerRight, clip->bottom())), -dx, 0);
        paintPart(RectF(QPointF(expanded.left(), clip->bottom()), QPointF(clip->right(), outerBottom)), 0, -dy);
        paintPart(RectF(QPointF(clip->right(), clip->bottom()), QPointF(outerRight, outerBottom)), -dx, -dy);
        return painted;
    }

public Q_SLOTS:
    Q_SCRIPTABLE void setClip(const QString &internalId, double width, double height)
    {
        const QUuid id(internalId);
        EffectWindow *w = effects->findWindow(id);
        if (!w || width <= 0 || height <= 0) {
            return;
        }
        const QSizeF size(width, height);
        if (m_clips.value(id) == size) {
            return;
        }
        m_clips.insert(id, size);
        w->addRepaintFull();
        effects->addRepaint(w->expandedGeometry());
    }

    // KWin scripts send whole numbers as int, so accept those too.
    Q_SCRIPTABLE void setClip(const QString &internalId, int width, int height)
    {
        setClip(internalId, double(width), double(height));
    }

    Q_SCRIPTABLE void clearClip(const QString &internalId)
    {
        const QUuid id(internalId);
        if (!m_clips.remove(id)) {
            return;
        }
        if (EffectWindow *w = effects->findWindow(id)) {
            effects->addRepaint(w->expandedGeometry());
        }
    }

private:
    /* The clip in logical coordinates, or nothing when the window fits. */
    std::optional<RectF> clipFor(EffectWindow *w) const
    {
        const auto it = m_clips.constFind(w->internalId());
        if (it == m_clips.constEnd()) {
            return std::nullopt;
        }
        const RectF frame = w->frameGeometry();
        if (frame.width() <= it->width() + 1 && frame.height() <= it->height() + 1) {
            return std::nullopt;
        }
        return RectF(frame.topLeft(), QSizeF(std::min(frame.width(), it->width()), std::min(frame.height(), it->height())));
    }

    QHash<QUuid, QSizeF> m_clips;
};

KWIN_EFFECT_FACTORY_SUPPORTED(HyprkiteClipEffect, "metadata.json", return HyprkiteClipEffect::supported();)

} // namespace KWin

#include "main.moc"
