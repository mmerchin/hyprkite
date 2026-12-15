/*
    SPDX-FileCopyrightText: 2021 Peter Fajdiga <peter.fajdiga@gmail.com>
    SPDX-FileCopyrightText: 2026 MerchiN Studios <merchinstudios@gmail.com>

    SPDX-License-Identifier: GPL-3.0-only
*/

// Plasmyr Motion: animates windows moved or resized by Plasmyr.
//
// Based on Peter Fajdiga's Geometry Change effect, which skips every window
// while any window is dragged, so tiles making room for a dragged window jump
// to their new places. This one only skips the dragged window itself (it
// follows the pointer) and, while a window is resized by hand, the others
// (they follow the pointer too). A window that is moved again before its
// animation ends starts the next one from where it is on screen, so quick
// swaps glide instead of jumping back.

"use strict";

// Progress of QEasingCurve.OutExpo at linear time t in [0, 1].
function outExpo(t) {
    return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function lerp(a, b, p) {
    return a + (b - a) * p;
}

class MotionEffect {
    constructor() {
        this.resizing = false;
        effect.configChanged.connect(this.loadConfig.bind(this));
        effect.animationEnded.connect(this.onAnimationEnded.bind(this));
        effects.windowAdded.connect(this.manage.bind(this));
        effects.stackingOrder.forEach(this.manage.bind(this));
        this.loadConfig();
    }

    loadConfig() {
        this.duration = animationTime(effect.readConfig("Duration", 250));
        this.excluded = effect.readConfig("ExcludedWindowClasses", "krunner,yakuake")
            .split(",").map(name => name.trim()).filter(name => name.length > 0);
    }

    manage(window) {
        window.plasmyrMotion = {
            createdTime: Date.now(),
            maximizing: false,
            // The running animation: ids, start time, the rect it started
            // from on screen and the rect it ends at.
            running: null,
        };
        window.windowFrameGeometryChanged.connect(this.onGeometryChanged.bind(this));
        window.windowMaximizedStateAboutToChange.connect(() => {
            window.plasmyrMotion.maximizing = true;
        });
        window.windowStartUserMovedResized.connect(() => {
            if (window.resize) this.resizing = true;
        });
        window.windowFinishUserMovedResized.connect(() => {
            this.resizing = false;
        });
    }

    isExcluded(window) {
        return window.windowClass.split(" ").some(part => this.excluded.includes(part));
    }

    // Where the window is drawn right now: its running animation's rect at
    // the current progress, or its old frame geometry when it is still.
    visibleRect(window, oldGeometry) {
        const running = window.plasmyrMotion.running;
        if (running === null) return oldGeometry;
        const p = outExpo((Date.now() - running.start) / running.duration);
        return {
            x: lerp(running.from.x, running.to.x, p),
            y: lerp(running.from.y, running.to.y, p),
            width: lerp(running.from.width, running.to.width, p),
            height: lerp(running.from.height, running.to.height, p),
        };
    }

    stop(window) {
        const running = window.plasmyrMotion.running;
        if (running === null) return;
        window.plasmyrMotion.running = null;
        cancel(running.ids);
        window.setData(Effect.WindowForceBlurRole, null);
    }

    onGeometryChanged(window, oldGeometry) {
        const data = window.plasmyrMotion;
        if (data === undefined) return;
        const maximizing = data.maximizing;
        data.maximizing = false;

        const userMoveResize = window.move || window.resize || this.resizing;
        const age = Date.now() - data.createdTime;
        if (age < 0) data.createdTime = Date.now();
        if (
            this.duration <= 0 ||
            !window.managed ||
            !window.visible ||
            !window.onCurrentDesktop ||
            window.minimized ||
            window.fullScreen ||
            !(window.normalWindow || window.dialog || window.modal) ||
            (userMoveResize && !maximizing) ||
            // A new window is placed right after it is created, often hidden
            // by Plasmyr until it gets there: animating that would show the
            // size it was last closed with.
            (age >= 0 && age < 300) ||
            window.opacity < 0.01 ||
            this.isExcluded(window)
        ) {
            this.stop(window);
            return;
        }

        const from = this.visibleRect(window, oldGeometry);
        const to = window.geometry;
        this.stop(window);
        if (from.width <= 0 || from.height <= 0 || to.width <= 0 || to.height <= 0) return;
        const still = ["x", "y", "width", "height"].every(key => Math.abs(from[key] - to[key]) < 1);
        if (still) return;

        const ids = animate({
            window: window,
            duration: this.duration,
            curve: QEasingCurve.OutExpo,
            animations: [
                {
                    type: Effect.Translation,
                    from: {
                        value1: from.x + from.width / 2 - (to.x + to.width / 2),
                        value2: from.y + from.height / 2 - (to.y + to.height / 2),
                    },
                    to: { value1: 0, value2: 0 },
                },
                {
                    type: Effect.Scale,
                    from: { value1: from.width / to.width, value2: from.height / to.height },
                    to: { value1: 1, value2: 1 },
                },
            ],
        });
        data.running = {
            ids: Array.isArray(ids) ? ids : [ids],
            start: Date.now(),
            duration: this.duration,
            from: { x: from.x, y: from.y, width: from.width, height: from.height },
            to: { x: to.x, y: to.y, width: to.width, height: to.height },
        };
        window.setData(Effect.WindowForceBlurRole, true);
    }

    onAnimationEnded(window, id) {
        const data = window.plasmyrMotion;
        if (data === undefined || data.running === null) return;
        const ids = data.running.ids.filter(other => other !== id);
        data.running.ids = ids;
        if (ids.length > 0) return;
        data.running = null;
        window.setData(Effect.WindowForceBlurRole, null);
    }
}

new MotionEffect();
