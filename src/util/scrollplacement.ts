/*
    SPDX-FileCopyrightText: 2026 Krohnkite contributors

    SPDX-License-Identifier: MIT
*/

/**
 * Placement of windows that the scrolling layout moved (partly) out of view.
 *
 * KWin assigns a window to the output nearest to the center of its frame
 * (Workspace::outputAt() measures the distance from the point to each output
 * rect). A column scrolled off a lone monitor can therefore stay at its tape
 * position: KWin keeps it on that monitor and nothing draws it. With several
 * monitors the same position may lie on, or nearer to, another output, which
 * would show the window there and make Hyprkite tile it on that surface.
 *
 * Such a window is parked instead: moved right outside its own output, below
 * or above it first, so that it touches no output and its center still is
 * nearest to its own output. The window keeps its size, so scrolling it back
 * is only a move.
 */

/** Squared distance from a point to a rect, as KWin's outputAt() measures it. */
function scrollPointDistanceSq(point: QPoint, rect: Rect): number {
  const x = Math.min(Math.max(point.x, rect.x), rect.maxX - 1);
  const y = Math.min(Math.max(point.y, rect.y), rect.maxY - 1);
  return (x - point.x) ** 2 + (y - point.y) ** 2;
}

function scrollRectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.maxX && b.x < a.maxX && a.y < b.maxY && b.y < a.maxY;
}

/**
 * Whether KWin would keep `rect` on `own` and no other output would show
 * any part of it.
 */
function isScrollPlacementSafe(rect: Rect, own: Rect, others: Rect[]): boolean {
  if (others.some((other) => scrollRectsOverlap(rect, other))) return false;
  const center: QPoint = {
    x: rect.x + rect.width / 2,
    y: rect.y + rect.height / 2,
  };
  const ownDistance = scrollPointDistanceSq(center, own);
  /* KWin keeps the first output on a tie, and the output order is not ours
   * to rely on: a tie counts as unsafe. */
  return others.every(
    (other) => scrollPointDistanceSq(center, other) > ownDistance,
  );
}

/**
 * Where to put a window whose tape position is `rect` when that position is
 * not fully inside the view.
 *
 * Returns `rect` itself when KWin keeps it on `own` and no other output shows
 * it (always the case with one output), otherwise a parking rect outside every
 * output, or null when no tried position is safe.
 */
function placeScrolledRect(
  rect: Rect,
  own: Rect,
  others: Rect[],
): Rect | null {
  if (isScrollPlacementSafe(rect, own, others)) return rect;

  const width = rect.width;
  const height = rect.height;
  const centeredX = own.x + Math.floor((own.width - width) / 2);
  const centeredY = own.y + Math.floor((own.height - height) / 2);
  /* Side-by-side monitors are the common setup, so the free edges below and
   * above come first; the far side of the scroll direction comes next. */
  const leftFirst = rect.x + width / 2 < own.x + own.width / 2;
  const left = new Rect(own.x - width, centeredY, width, height);
  const right = new Rect(own.maxX, centeredY, width, height);
  const candidates = [
    new Rect(centeredX, own.maxY, width, height),
    new Rect(centeredX, own.y - height, width, height),
    leftFirst ? left : right,
    leftFirst ? right : left,
  ];
  for (const candidate of candidates) {
    if (isScrollPlacementSafe(candidate, own, others)) return candidate;
  }
  return null;
}
