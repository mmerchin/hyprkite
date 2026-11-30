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
#include <scene/borderradius.h>
#include <window.h>

#include <cmath>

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
     * The decoration draws its outline and shadow outside the frame, and KWin
     * rounds the content only at the real frame corners. Keep the left and
     * top edges as they are; round the corners at the cut like the real ones,
     * and paint the right and bottom outline (with its rounded corners) moved
     * from the real frame edge onto the cut edge.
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
        const BorderRadius radius = w->window() ? w->window()->borderRadius() : BorderRadius();
        const bool cutX = dx > 0.5;
        const bool cutY = dy > 0.5;

        const auto device = [&](const RectF &area) {
            return Region(viewport.mapToDeviceCoordinatesAligned(area));
        };
        /* The part of a corner square of the cut rectangle that lies outside
         * its rounded corner; KWin leaves that part to the outline. */
        const auto outsideCorner = [&](Qt::Corner corner, qreal logicalRadius) {
            const int r = std::lround(logicalRadius * viewport.scale());
            if (r <= 0) {
                return Region();
            }
            const Rect cut = viewport.mapToDeviceCoordinatesAligned(*clip);
            const bool right = corner == Qt::TopRightCorner || corner == Qt::BottomRightCorner;
            const bool bottom = corner == Qt::BottomLeftCorner || corner == Qt::BottomRightCorner;
            const int left = right ? cut.right() - r : cut.left();
            const int top = bottom ? cut.bottom() - r : cut.top();
            Region outside;
            for (int row = 0; row < r; ++row) {
                const qreal fromCenter = bottom ? row + 0.5 : r - row - 0.5;
                const int inside = int(std::ceil(std::sqrt(std::max(0.0, qreal(r) * r - fromCenter * fromCenter))));
                const int width = r - inside;
                if (width > 0) {
                    outside |= Rect(right ? left + inside : left, top + row, width, 1);
                }
            }
            return outside;
        };

        const auto paintPart = [&](const Region &area, qreal tx, qreal ty) {
            const Region part = deviceRegion & area;
            if (part.isEmpty()) {
                return;
            }
            WindowPaintData moved(data);
            moved.translate(tx, ty);
            effects->paintWindow(renderTarget, viewport, w, mask, part, moved);
        };

        const Region topRight = cutX ? outsideCorner(Qt::TopRightCorner, radius.topRight()) : Region();
        const Region bottomLeft = cutY ? outsideCorner(Qt::BottomLeftCorner, radius.bottomLeft()) : Region();
        const Region bottomRight = outsideCorner(Qt::BottomRightCorner, radius.bottomRight());
        /* Next to a cut corner the outline outside the frame curves too, so
         * that band also comes from the real corner. */
        const Region topRightBand = cutX
            ? device(RectF(QPointF(clip->right() - radius.topRight(), expanded.top()), QPointF(clip->right(), frame.top())))
            : Region();
        const Region bottomLeftBand = cutY
            ? device(RectF(QPointF(expanded.left(), clip->bottom() - radius.bottomLeft()), QPointF(frame.left(), clip->bottom())))
            : Region();
        const Region bottomRightBands = device(RectF(QPointF(clip->right() - radius.bottomRight(), clip->bottom()), QPointF(clip->right(), outerBottom)))
            | device(RectF(QPointF(clip->right(), clip->bottom() - radius.bottomRight()), QPointF(outerRight, clip->bottom())));

        /* The window up to the cut, with its left and top outline. */
        const Region main = device(RectF(expanded.topLeft(), QPointF(clip->right(), clip->bottom())))
                                .subtracted(topRight)
                                .subtracted(bottomLeft)
                                .subtracted(bottomRight)
                                .subtracted(topRightBand)
                                .subtracted(bottomLeftBand);
        const bool painted = effects->paintWindow(renderTarget, viewport, w, mask, deviceRegion & main, data);

        const Region rightEdge = device(RectF(QPointF(clip->right(), expanded.top()), QPointF(outerRight, clip->bottom())));
        const Region bottomEdge = device(RectF(QPointF(expanded.left(), clip->bottom()), QPointF(clip->right(), outerBottom)));
        const Region corner = device(RectF(QPointF(clip->right(), clip->bottom()), QPointF(outerRight, outerBottom)));
        paintPart(rightEdge.subtracted(bottomRightBands) | topRight | topRightBand, -dx, 0);
        paintPart(bottomEdge.subtracted(bottomRightBands) | bottomLeft | bottomLeftBand, 0, -dy);
        paintPart(corner | bottomRight | bottomRightBands, -dx, -dy);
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
