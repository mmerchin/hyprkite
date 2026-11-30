/*
    SPDX-FileCopyrightText: 2026 Krohnkite contributors

    SPDX-License-Identifier: MIT
*/

/** One column of the scrolling tape. */
interface ScrollingColumn {
  /** Width as a fraction of the view, clamped to SCROLLING_MIN_WIDTH..1. */
  width: number;
  /** Window ids from top to bottom. */
  windows: string[];
  /** Height fractions of `windows`, in the same order, summing to 1. */
  heights: number[];
}

const SCROLLING_MIN_WIDTH = 0.05;
const SCROLLING_MIN_HEIGHT = 0.1;
const SCROLLING_WIDTH_STEP = 0.05;
const SCROLLING_HEIGHT_STEP = 0.05;
/* Relative tolerance when matching a width against a preset. */
const SCROLLING_EPSILON = 0.001;
/* Share of a drop target's width that creates a new column beside it. */
const SCROLLING_DROP_EDGE = 0.3;

/**
 * Scrolling (niri-style) layout, after Hyprland's scrolling layout.
 *
 * Windows sit in columns on a horizontal tape that is wider than the screen.
 * Each column has a width relative to the view and stacks its windows
 * vertically. The view scrolls along the tape to keep the focused column
 * visible (`scrollingFocusFitMethod`), and a new window opens in a new column
 * right after the focused one.
 *
 * Gaps follow the other layouts: `area` already excludes the outer gaps and
 * `gap` separates neighbors. Widths and heights are fractions of the area
 * plus one gap, so two half-width columns fill the area with one gap between
 * them, and a full-width column is exactly as wide as the area.
 *
 * Columns outside the view keep their tape position, which is off screen on a
 * lone monitor. Where that position would show up on, or belong to, another
 * output the engine parks the window outside every output instead (see
 * `placeScrolledRect`).
 */
class ScrollingLayout implements ILayout {
  public static readonly id = "ScrollingLayout";

  public readonly classID = ScrollingLayout.id;
  public readonly description: string = "Scrolling";

  private columns: ScrollingColumn[];
  /** Scroll position of the view along the tape, in pixels. */
  private offset: number;
  private focusedId: string | null;
  /** The active window seen by the last pass, to notice focus changes. */
  private lastActiveId: string | null;
  /** The next pass brings the focused column into view even when it is
   * already visible (a "hard" focus: shortcuts and new windows). */
  private revealPending: boolean;
  private surfaceId: string | null;
  /** Tape geometry of the last pass, used by shortcuts and resizes. */
  private lastArea: Rect | null;
  private lastGap: number;
  private rendered: Map<string, Rect>;
  private dragSession: DragAction | null;
  private dragKey: string | null;

  constructor() {
    this.columns = [];
    this.offset = 0;
    this.focusedId = null;
    this.lastActiveId = null;
    this.revealPending = false;
    this.surfaceId = null;
    this.lastArea = null;
    this.lastGap = 0;
    this.rendered = new Map();
    this.dragSession = null;
    this.dragKey = null;
  }

  public apply(
    ctx: EngineContext,
    tileables: WindowClass[],
    area: Rect,
    gap: number,
  ): void {
    tileables.forEach((tileable) => {
      tileable.state = WindowState.Tiled;
      /* The tape runs past the screen edge on purpose. */
      tileable.allowProtrusion = true;
    });
    if (tileables.length > 0) this.surfaceId = tileables[0].surface.id;
    this.lastArea = area;
    this.lastGap = gap;

    const present = new Set(tileables.map((tileable) => tileable.id));
    this.removeMissing(ctx, present);
    this.followActiveWindow(ctx);
    this.insertNew(ctx, tileables);

    const focused = this.findWindow(this.focusedId);
    if (focused !== null) {
      this.bringIntoView(focused.column, this.revealPending, present);
    }
    this.revealPending = false;
    if (this.offset < 0) this.offset = 0;

    this.render(ctx, tileables, area, gap, present);
  }

  public adjust(
    area: Rect,
    tiles: WindowClass[],
    basis: WindowClass,
    delta: RectDelta,
    gap: number,
  ): void {
    const position = this.findWindow(basis.id);
    if (position === null) return;
    const column = this.columns[position.column];
    const view = this.viewLength(area, gap);

    if (delta.east !== 0 || delta.west !== 0) {
      const present = new Set(tiles.map((tile) => tile.id));
      const sizes = this.slotSizes(view, present);
      const starts = this.slotStarts(sizes);
      let size = sizes[position.column] + delta.east + delta.west;
      if (delta.east !== 0) {
        /* The right edge stops at the end of the view; a column that already
         * reaches past it does not shrink when its edge is pulled outwards. */
        const limit = this.offset + view - starts[position.column];
        size = Math.min(
          size,
          Math.max(limit, sizes[position.column], view * SCROLLING_MIN_WIDTH),
        );
      }
      const width = clip(size / view, SCROLLING_MIN_WIDTH, 1);
      if (delta.west !== 0) {
        /* Dragging the left edge keeps the right edge in place. */
        this.offset += width * view - sizes[position.column];
      }
      column.width = width;
    }

    if (delta.south !== 0 || delta.north !== 0) {
      const height = Math.max(1, area.height + gap);
      if (delta.south !== 0)
        this.tradeHeight(column, position.row, 1, delta.south / height);
      if (delta.north !== 0)
        this.tradeHeight(column, position.row, -1, delta.north / height);
    }
  }

  /**
   * Rearrange the tape while a tiled window is dragged. The outer 30 % of
   * the window under the pointer drops into a new column before or after its
   * column; the middle drops into that column above or below the window.
   */
  public drag(_ctx: EngineContext, dragAction: DragAction): void {
    if (!dragAction.window.isTiled) return;
    if (this.dragSession !== dragAction) {
      this.dragSession = dragAction;
      this.dragKey = null;
    }
    const windowId = dragAction.window.id;
    if (this.findWindow(windowId) === null) return;

    const pointer = dragAction.mousePointer;
    let target: { id: string; rect: Rect } | null = null;
    for (const [id, rect] of this.rendered) {
      if (id !== windowId && rect.includesPoint(pointer)) {
        target = { id, rect };
        break;
      }
    }
    if (target === null) return;

    const relX = (pointer.x - target.rect.x) / Math.max(1, target.rect.width);
    let zone: "before" | "after" | "above" | "below";
    if (relX < SCROLLING_DROP_EDGE) zone = "before";
    else if (relX > 1 - SCROLLING_DROP_EDGE) zone = "after";
    else
      zone =
        pointer.y < target.rect.y + target.rect.height / 2 ? "above" : "below";
    const key = `${target.id}:${zone}`;
    if (key === this.dragKey) return;
    this.dragKey = key;

    /* A window that had a column to itself takes its width along. */
    const own = this.columnOf(windowId)!;
    const width =
      own.windows.length === 1 ? own.width : KWINCONFIG.scrollingColumnWidth;
    this.takeOut(windowId);
    const goal = this.findWindow(target.id)!;
    if (zone === "before" || zone === "after") {
      this.insertColumn(
        goal.column + (zone === "after" ? 1 : 0),
        windowId,
        width,
      );
    } else {
      this.insertIntoColumn(
        goal.column,
        goal.row + (zone === "below" ? 1 : 0),
        windowId,
      );
    }
    this.focusedId = windowId;
    dragAction.result.isArrangeNeeded = true;
  }

  public handleShortcut(ctx: EngineContext, input: HyprkiteAction): boolean {
    const window = ctx.currentWindow;
    if (window === null || !window.isTiled) return false;
    const position = this.findWindow(window.id);
    if (position === null) return false;
    /* Shortcuts act on the window the user sees as focused. */
    this.focusedId = window.id;
    this.lastActiveId = window.id;

    switch (input) {
      case HyprkiteAction.FocusLeft:
        return this.focusColumn(ctx, position, -1);
      case HyprkiteAction.FocusRight:
        return this.focusColumn(ctx, position, 1);
      case HyprkiteAction.FocusUp:
        return this.focusInColumn(ctx, position, -1);
      case HyprkiteAction.FocusDown:
        return this.focusInColumn(ctx, position, 1);
      case HyprkiteAction.FocusNext:
        return this.focusInTape(ctx, window.id, 1);
      case HyprkiteAction.FocusPrev:
        return this.focusInTape(ctx, window.id, -1);
      case HyprkiteAction.MoveLeft:
        return this.moveToColumn(window.id, -1);
      case HyprkiteAction.MoveRight:
        return this.moveToColumn(window.id, 1);
      case HyprkiteAction.MoveUp:
        return this.moveInColumn(window.id, -1);
      case HyprkiteAction.MoveDown:
        return this.moveInColumn(window.id, 1);
      case HyprkiteAction.GrowWidth:
        return this.resizeColumn(position.column, SCROLLING_WIDTH_STEP);
      case HyprkiteAction.ShrinkWidth:
        return this.resizeColumn(position.column, -SCROLLING_WIDTH_STEP);
      case HyprkiteAction.GrowHeight:
        return this.resizeWindow(position, SCROLLING_HEIGHT_STEP);
      case HyprkiteAction.ShrinkHeight:
        return this.resizeWindow(position, -SCROLLING_HEIGHT_STEP);
      case HyprkiteAction.Increase:
        return this.cyclePresetWidth(position.column, 1);
      case HyprkiteAction.Decrease:
        return this.cyclePresetWidth(position.column, -1);
      case HyprkiteAction.ScrollingSwapColumnLeft:
        return this.swapColumn(position.column, -1);
      case HyprkiteAction.ScrollingSwapColumnRight:
        return this.swapColumn(position.column, 1);
      case HyprkiteAction.ScrollingFitActive:
        return this.fitActive(position.column);
      case HyprkiteAction.ScrollingFitVisible:
        return this.fitColumns(true);
      case HyprkiteAction.ScrollingFitAll:
        return this.fitColumns(false);
      case HyprkiteAction.ScrollingPromote:
        return this.promote(window.id);
      case HyprkiteAction.ScrollingConsumeOrExpelLeft:
        return this.consumeOrExpel(window.id, -1);
      case HyprkiteAction.ScrollingConsumeOrExpelRight:
        return this.consumeOrExpel(window.id, 1);
      case HyprkiteAction.ScrollingCenterColumn:
        return this.centerColumn(position.column);
      default:
        return false;
    }
  }

  /**
   * Whether focusing this window has to scroll the view: its column is not
   * fully visible and no pass is already on its way to reveal it.
   */
  public needsScrollTo(windowId: string): boolean {
    if (this.revealPending && windowId === this.focusedId) return false;
    const area = this.lastArea;
    const rect = this.rendered.get(windowId);
    if (area === null || rect === undefined) return false;
    return !this.isInView(rect, area);
  }

  public clone(): ILayout {
    const other = new ScrollingLayout();
    other.columns = this.columns.map((column) => ({
      width: column.width,
      windows: [...column.windows],
      heights: [...column.heights],
    }));
    other.offset = this.offset;
    other.focusedId = this.focusedId;
    other.lastActiveId = this.lastActiveId;
    return other;
  }

  public toString(): string {
    return (
      "ScrollingLayout(" +
      this.columns.map((column) => column.windows.length).join(",") +
      ` offset=${Math.round(this.offset)})`
    );
  }

  //#region Tape bookkeeping

  /**
   * Drop windows that left the layout. A window that went natively
   * fullscreen or maximized on this surface keeps its slot, so that it comes
   * back to the same place; its column takes no space meanwhile.
   */
  private removeMissing(ctx: EngineContext, present: Set<string>): void {
    const original = this.columns.slice();
    const focused = this.findWindow(this.focusedId);
    const focusedColumn = focused !== null ? original[focused.column] : null;

    for (const column of original) {
      for (let r = column.windows.length - 1; r >= 0; r--) {
        const id = column.windows[r];
        if (!present.has(id) && !this.isSuspended(ctx, id))
          this.removeRow(column, r);
      }
    }
    this.columns = original.filter((column) => column.windows.length > 0);

    if (focused !== null && this.findWindow(this.focusedId) === null) {
      /* Focus the window next to the closed one until KWin activates one:
       * the same column if it is left, else the column before it. */
      if (focusedColumn !== null && focusedColumn.windows.length > 0) {
        const row = Math.min(focused.row, focusedColumn.windows.length - 1);
        this.focusedId = focusedColumn.windows[row];
      } else {
        const before = original
          .slice(0, focused.column)
          .filter((column) => column.windows.length > 0).length;
        const neighbor =
          this.columns[before - 1] !== undefined
            ? this.columns[before - 1]
            : this.columns[before];
        this.focusedId = neighbor !== undefined ? neighbor.windows[0] : null;
      }
    }

    if (this.columns.length < original.length) {
      /* A column disappeared: do not leave the view past the tape's end. */
      const view = this.viewLength();
      const extent = this.slotSizes(view, present).reduce((a, b) => a + b, 0);
      this.offset = clip(this.offset, 0, Math.max(0, extent - view));
    }
  }

  private isSuspended(ctx: EngineContext, id: string): boolean {
    const window = ctx.getWindowById(id);
    return (
      window !== null &&
      window.isAlive() &&
      (window.state === WindowState.NativeFullscreen ||
        window.state === WindowState.NativeMaximized) &&
      window.surface.id === this.surfaceId
    );
  }

  /** Follow focus changes that happened outside the layout. */
  private followActiveWindow(ctx: EngineContext): void {
    const active = ctx.currentWindow;
    const activeId = active !== null ? active.id : null;
    if (activeId === this.lastActiveId) return;
    this.lastActiveId = activeId;
    if (activeId !== null && this.findWindow(activeId) !== null)
      this.focusedId = activeId;
  }

  /** Open every window that is new to the tape in a column after the focus. */
  private insertNew(ctx: EngineContext, tileables: WindowClass[]): void {
    const fresh = tileables.filter(
      (tileable) => this.findWindow(tileable.id) === null,
    );
    if (fresh.length === 0) return;
    const wasEmpty = this.columns.length === 0;

    for (const tileable of fresh) {
      const focused = this.findWindow(this.focusedId);
      const index = focused !== null ? focused.column + 1 : this.columns.length;
      this.insertColumn(index, tileable.id, KWINCONFIG.scrollingColumnWidth);
      this.focusedId = tileable.id;
    }
    this.revealPending = true;

    /* A layout that starts with existing windows keeps the active one. */
    if (wasEmpty) {
      const active = ctx.currentWindow;
      if (active !== null && this.findWindow(active.id) !== null)
        this.focusedId = active.id;
    }
  }

  private findWindow(
    id: string | null,
  ): { column: number; row: number } | null {
    if (id === null) return null;
    for (let c = 0; c < this.columns.length; c++) {
      const row = this.columns[c].windows.indexOf(id);
      if (row >= 0) return { column: c, row };
    }
    return null;
  }

  private columnOf(id: string): ScrollingColumn | null {
    const position = this.findWindow(id);
    return position !== null ? this.columns[position.column] : null;
  }

  private insertColumn(index: number, id: string, width: number): void {
    this.columns.splice(index, 0, {
      width: clip(width, SCROLLING_MIN_WIDTH, 1),
      windows: [id],
      heights: [1],
    });
  }

  /** Add a window to a column: the others shrink to n/(n+1) of their height. */
  private insertIntoColumn(index: number, row: number, id: string): void {
    const column = this.columns[index];
    const count = column.windows.length;
    column.heights = column.heights.map((height) => (height * count) / (count + 1));
    column.windows.splice(row, 0, id);
    column.heights.splice(row, 0, 1 / (count + 1));
  }

  private removeRow(column: ScrollingColumn, row: number): void {
    column.windows.splice(row, 1);
    column.heights.splice(row, 1);
    const total = column.heights.reduce((a, b) => a + b, 0);
    if (total > 0) column.heights = column.heights.map((h) => h / total);
  }

  /** Remove a window from its column and drop the column if it empties. */
  private takeOut(id: string): void {
    const position = this.findWindow(id);
    if (position === null) return;
    const column = this.columns[position.column];
    this.removeRow(column, position.row);
    if (column.windows.length === 0) this.columns.splice(position.column, 1);
  }

  //#endregion

  //#region Geometry

  /** The view in tape units: the area plus the one gap a column carries. */
  private viewLength(area?: Rect, gap?: number): number {
    const a = area !== undefined ? area : this.lastArea!;
    const g = gap !== undefined ? gap : this.lastGap;
    return Math.max(1, a.width + g);
  }

  /** Slot length of each column, gap included; suspended columns take none. */
  private slotSizes(view: number, present: Set<string>): number[] {
    const visible = this.columns.map((column) =>
      column.windows.some((id) => present.has(id)),
    );
    const lone =
      KWINCONFIG.scrollingFullscreenOnOneColumn &&
      visible.filter((isVisible) => isVisible).length === 1;
    return this.columns.map((column, i) => {
      if (!visible[i]) return 0;
      return lone ? view : view * column.width;
    });
  }

  private slotStarts(sizes: number[]): number[] {
    const starts: number[] = [];
    let start = 0;
    for (const size of sizes) {
      starts.push(start);
      start += size;
    }
    return starts;
  }

  /** The tape slots of the last pass, or null before the first pass. */
  private lastSlots(): { sizes: number[]; starts: number[]; view: number } | null {
    if (this.lastArea === null) return null;
    const view = this.viewLength();
    const present = new Set<string>(this.rendered.keys());
    const sizes = this.slotSizes(view, present);
    return { sizes, starts: this.slotStarts(sizes), view };
  }

  /**
   * Scroll the column into view. A soft request leaves a fully visible column
   * alone; a hard one applies the fit method anyway (it matters for
   * centering).
   */
  private bringIntoView(
    index: number,
    hard: boolean,
    present: Set<string>,
  ): void {
    if (this.lastArea === null) return;
    const view = this.viewLength();
    const sizes = this.slotSizes(view, present);
    const size = sizes[index];
    if (size === 0) return;
    const start = this.slotStarts(sizes)[index];
    const tolerance = 0.5;
    const visible =
      start >= this.offset - tolerance &&
      start + size <= this.offset + view + tolerance;
    if (visible && !hard) return;

    const centered = start - (view - size) / 2;
    switch (KWINCONFIG.scrollingFocusFitMethod) {
      case 0:
        this.offset = centered;
        break;
      case 2: {
        const extent = sizes.reduce((a, b) => a + b, 0);
        this.offset = clip(centered, 0, Math.max(0, extent - view));
        break;
      }
      default:
        if (size >= view) this.offset = centered;
        else if (start < this.offset) this.offset = start;
        else if (start + size > this.offset + view)
          this.offset = start + size - view;
        break;
    }
    if (this.offset < 0) this.offset = 0;
  }

  private render(
    ctx: EngineContext,
    tileables: WindowClass[],
    area: Rect,
    gap: number,
    present: Set<string>,
  ): void {
    const view = this.viewLength(area, gap);
    const sizes = this.slotSizes(view, present);
    const starts = this.slotStarts(sizes);
    const byId = new Map(tileables.map((tileable) => [tileable.id, tileable]));

    this.rendered = new Map();
    this.columns.forEach((column, c) => {
      if (sizes[c] === 0) return;
      const left = Math.round(area.x + starts[c] - this.offset);
      const right = Math.round(area.x + starts[c] + sizes[c] - this.offset);
      const rows = column.windows
        .map((id, r) => ({ id, height: column.heights[r] }))
        .filter((row) => present.has(row.id));
      const total = rows.reduce((sum, row) => sum + row.height, 0);
      const columnHeight = area.height + gap;
      let top = 0;
      for (const row of rows) {
        const y0 = Math.round(area.y + (top / total) * columnHeight);
        top += row.height;
        const y1 = Math.round(area.y + (top / total) * columnHeight);
        this.rendered.set(
          row.id,
          new Rect(left, y0, Math.max(1, right - left - gap), Math.max(1, y1 - y0 - gap)),
        );
      }
    });

    const focused = this.focusedId !== null ? this.rendered.get(this.focusedId) : undefined;
    for (const [id, rect] of this.rendered) {
      const tileable = byId.get(id);
      if (tileable === undefined) continue;
      if (this.isInView(rect, area)) {
        tileable.geometry = rect;
        continue;
      }
      const placed = ctx.placeOutsideView(tileable, rect);
      if (placed !== null) {
        tileable.geometry = placed;
      } else {
        /* Nowhere outside the view is safe: tuck the window behind the
         * focused one on its own output. */
        const anchor = focused !== undefined ? focused : area;
        tileable.geometry = new Rect(
          anchor.x + Math.floor((anchor.width - rect.width) / 2),
          anchor.y + Math.floor((anchor.height - rect.height) / 2),
          rect.width,
          rect.height,
        );
        const focusedWindow =
          this.focusedId !== null ? byId.get(this.focusedId) : undefined;
        if (focusedWindow !== undefined) ctx.raiseWindow(focusedWindow);
      }
    }
  }

  private isInView(rect: Rect, area: Rect): boolean {
    return rect.x >= area.x - 1 && rect.maxX <= area.maxX + 1;
  }

  //#endregion

  //#region Shortcuts

  /** Focus a window, scroll to it on the next pass and tell KWin. */
  private focus(ctx: EngineContext, id: string): boolean {
    const window = ctx.getWindowById(id);
    if (window === null) return false;
    this.focusedId = id;
    this.lastActiveId = id;
    this.revealPending = true;
    ctx.currentWindow = window;
    return true;
  }

  private focusColumn(
    ctx: EngineContext,
    position: { column: number; row: number },
    step: -1 | 1,
  ): boolean {
    const count = this.columns.length;
    let target = position.column + step;
    if (target < 0 || target >= count) {
      /* Past the end the engine may move the focus to another output. */
      if (!KWINCONFIG.scrollingWrapFocus || count < 2) return false;
      target = wrapIndex(target, count);
    }
    return this.focus(ctx, this.rowAcross(position, target));
  }

  /**
   * The window of another column that overlaps the middle of the given
   * window, so that moving across columns keeps the vertical position.
   */
  private rowAcross(
    position: { column: number; row: number },
    target: number,
  ): string {
    const source = this.columns[position.column];
    const column = this.columns[target];
    const before = source.heights
      .slice(0, position.row)
      .reduce((a, b) => a + b, 0);
    const middle = before + source.heights[position.row] / 2;
    let top = 0;
    for (let r = 0; r < column.windows.length; r++) {
      top += column.heights[r];
      if (middle < top) return column.windows[r];
    }
    return column.windows[column.windows.length - 1];
  }

  private focusInColumn(
    ctx: EngineContext,
    position: { column: number; row: number },
    step: -1 | 1,
  ): boolean {
    const column = this.columns[position.column];
    if (column.windows.length < 2) return false;
    const row = wrapIndex(position.row + step, column.windows.length);
    return this.focus(ctx, column.windows[row]);
  }

  /** Next or previous window in reading order of the tape, wrapping. */
  private focusInTape(ctx: EngineContext, id: string, step: -1 | 1): boolean {
    const order = this.columns.reduce(
      (ids, column) => ids.concat(column.windows),
      [] as string[],
    );
    if (order.length < 2) return false;
    const index = order.indexOf(id);
    return this.focus(ctx, order[wrapIndex(index + step, order.length)]);
  }

  /**
   * Move the window into the neighbor column, or into a new column at the
   * end of the tape when there is none and the window shares its column.
   */
  private moveToColumn(id: string, step: -1 | 1): boolean {
    const position = this.findWindow(id)!;
    const source = this.columns[position.column];
    const target = position.column + step;
    const alone = source.windows.length === 1;

    if (target < 0 || target >= this.columns.length) {
      /* Alone at the end: leave it to the engine (another output). */
      if (alone) return false;
      this.takeOut(id);
      this.insertColumn(
        step < 0 ? 0 : this.columns.length,
        id,
        KWINCONFIG.scrollingColumnWidth,
      );
    } else {
      const row = this.rowAcross(position, target);
      const goal = this.columns[target];
      const below = this.middleOf(position) >= this.middleOf(this.findWindow(row)!);
      this.takeOut(id);
      const index = this.columns.indexOf(goal);
      const at = goal.windows.indexOf(row) + (below ? 1 : 0);
      this.insertIntoColumn(index, at, id);
    }
    this.focusedId = id;
    this.revealPending = true;
    return true;
  }

  private middleOf(position: { column: number; row: number }): number {
    const column = this.columns[position.column];
    const before = column.heights
      .slice(0, position.row)
      .reduce((a, b) => a + b, 0);
    return before + column.heights[position.row] / 2;
  }

  /** Swap the window with its upper or lower neighbor, heights included. */
  private moveInColumn(id: string, step: -1 | 1): boolean {
    const position = this.findWindow(id)!;
    const column = this.columns[position.column];
    const target = position.row + step;
    if (target < 0 || target >= column.windows.length) return false;
    [column.windows[position.row], column.windows[target]] = [
      column.windows[target],
      column.windows[position.row],
    ];
    [column.heights[position.row], column.heights[target]] = [
      column.heights[target],
      column.heights[position.row],
    ];
    this.revealPending = true;
    return true;
  }

  private resizeColumn(index: number, step: number): boolean {
    const column = this.columns[index];
    const width = clip(column.width + step, SCROLLING_MIN_WIDTH, 1);
    if (Math.abs(width - column.width) < SCROLLING_EPSILON) return false;
    column.width = width;
    this.revealPending = true;
    return true;
  }

  /**
   * Grow or shrink a window inside its column. The height comes from, or
   * goes to, the window below it, or the one above for the last window.
   */
  private resizeWindow(
    position: { column: number; row: number },
    step: number,
  ): boolean {
    const column = this.columns[position.column];
    if (column.windows.length < 2) return false;
    const last = position.row === column.windows.length - 1;
    return this.tradeHeight(column, position.row, last ? -1 : 1, step);
  }

  /**
   * Move `amount` of height from the neighbor on side `side` to the window at
   * `row`; both keep SCROLLING_MIN_HEIGHT.
   */
  private tradeHeight(
    column: ScrollingColumn,
    row: number,
    side: -1 | 1,
    amount: number,
  ): boolean {
    const neighbor = row + side;
    if (neighbor < 0 || neighbor >= column.windows.length) return false;
    const pool = column.heights[row] + column.heights[neighbor];
    const height = clip(
      column.heights[row] + amount,
      SCROLLING_MIN_HEIGHT,
      pool - SCROLLING_MIN_HEIGHT,
    );
    if (Math.abs(height - column.heights[row]) < SCROLLING_EPSILON / 10)
      return false;
    column.heights[row] = height;
    column.heights[neighbor] = pool - height;
    return true;
  }

  /** The next wider (step 1) or narrower (step -1) preset width, wrapping. */
  private cyclePresetWidth(index: number, step: -1 | 1): boolean {
    const presets = KWINCONFIG.scrollingExplicitColumnWidths;
    if (presets.length === 0) return false;
    const column = this.columns[index];
    let width: number;
    if (step > 0) {
      const wider = presets.filter((p) => p > column.width + SCROLLING_EPSILON);
      width = wider.length > 0 ? wider[0] : presets[0];
    } else {
      const narrower = presets.filter(
        (p) => p < column.width - SCROLLING_EPSILON,
      );
      width =
        narrower.length > 0
          ? narrower[narrower.length - 1]
          : presets[presets.length - 1];
    }
    column.width = width;
    this.revealPending = true;
    return true;
  }

  private swapColumn(index: number, step: -1 | 1): boolean {
    const count = this.columns.length;
    let target = index + step;
    if (target < 0 || target >= count) {
      if (!KWINCONFIG.scrollingWrapSwapColumn || count < 2) return false;
      target = wrapIndex(target, count);
    }
    [this.columns[index], this.columns[target]] = [
      this.columns[target],
      this.columns[index],
    ];
    this.revealPending = true;
    return true;
  }

  /** Give the column the whole view and scroll to its start. */
  private fitActive(index: number): boolean {
    const slots = this.lastSlots();
    if (slots === null) return false;
    this.columns[index].width = 1;
    this.offset = this.lastSlots()!.starts[index];
    return true;
  }

  /**
   * Share the view equally among the visible columns (`onlyVisible`) or all
   * columns, and scroll to the first of them.
   */
  private fitColumns(onlyVisible: boolean): boolean {
    const slots = this.lastSlots();
    if (slots === null) return false;
    const { sizes, starts, view } = slots;
    const chosen: number[] = [];
    this.columns.forEach((_column, i) => {
      if (sizes[i] === 0) return;
      const visible =
        starts[i] < this.offset + view - 0.5 &&
        starts[i] + sizes[i] > this.offset + 0.5;
      if (!onlyVisible || visible) chosen.push(i);
    });
    if (chosen.length === 0) return false;
    const width = Math.max(SCROLLING_MIN_WIDTH, 1 / chosen.length);
    chosen.forEach((i) => (this.columns[i].width = width));
    this.offset = this.lastSlots()!.starts[chosen[0]];
    return true;
  }

  /** Move the window out of a shared column into its own, right after it. */
  private promote(id: string): boolean {
    const position = this.findWindow(id)!;
    if (this.columns[position.column].windows.length < 2) return false;
    this.takeOut(id);
    this.insertColumn(position.column + 1, id, KWINCONFIG.scrollingColumnWidth);
    this.focusedId = id;
    this.revealPending = true;
    return true;
  }

  /**
   * Hyprland's consume_or_expel: a window that shares its column leaves it
   * for a new column on that side; a lone window joins the neighbor column
   * on that side, at its bottom.
   */
  private consumeOrExpel(id: string, step: -1 | 1): boolean {
    const position = this.findWindow(id)!;
    const column = this.columns[position.column];
    if (column.windows.length > 1) {
      this.takeOut(id);
      this.insertColumn(
        position.column + (step > 0 ? 1 : 0),
        id,
        KWINCONFIG.scrollingColumnWidth,
      );
    } else {
      const target = this.columns[position.column + step];
      if (target === undefined) return false;
      this.takeOut(id);
      this.insertIntoColumn(
        this.columns.indexOf(target),
        target.windows.length,
        id,
      );
    }
    this.focusedId = id;
    this.revealPending = true;
    return true;
  }

  private centerColumn(index: number): boolean {
    const slots = this.lastSlots();
    if (slots === null) return false;
    const { sizes, starts, view } = slots;
    this.offset = Math.max(0, starts[index] - (view - sizes[index]) / 2);
    return true;
  }

  //#endregion
}
