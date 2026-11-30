/*
    SPDX-FileCopyrightText: 2026 Krohnkite contributors

    SPDX-License-Identifier: MIT
*/

/**
 * Dwindle layout tree.
 *
 * The tree keeps window *ids*, not window objects: the engine reorders its
 * window list on swap/master/new-window actions, and the layout must not
 * depend on that order. Leaves hold one window id; internal nodes split the
 * area of their subtree in two.
 *
 * A split follows the longer edge of its area on every layout pass, unless it
 * is locked (`RotatePart`, `Rotate`, a preselected or dropped split) or
 * `preserveSplit` is on. This is what makes a subtree re-orient when the area
 * it occupies changes shape. `widthMultiplier` biases that choice like
 * Hyprland's `split_width_multiplier`: an area is split side by side when its
 * width is at least its height times the multiplier.
 *
 * A leaf whose window is currently absent from the tiled set (floating,
 * minimized, on another desktop, over capacity) takes no space: its sibling
 * expands, and the saved slot reappears when the window comes back.
 */

type DwindleDir = "h" | "v";

/** Split ratio limits, Hyprland's 0.1–1.9 in Hyprkite's 0..1 terms. */
const DWINDLE_MIN_RATIO = 0.05;
const DWINDLE_MAX_RATIO = 0.95;

function clampDwindleRatio(ratio: number): number {
  return Math.min(DWINDLE_MAX_RATIO, Math.max(DWINDLE_MIN_RATIO, ratio));
}
/** Minimum sizes of the windows that are currently part of the tiling. */
type DwindleMetrics = Map<string, ISize>;

class DwindleLeaf {
  public parent: DwindleSplit | null;

  constructor(public windowId: string) {
    this.parent = null;
  }
}

class DwindleSplit {
  public parent: DwindleSplit | null;

  constructor(
    public first: DwindleNode,
    public second: DwindleNode,
    public dir: DwindleDir,
    public ratio: number = 0.5,
    /** Locked splits keep their direction regardless of the area shape. */
    public locked: boolean = false,
  ) {
    this.parent = null;
    this.first.parent = this;
    this.second.parent = this;
  }

  public get horizontal(): boolean {
    return this.dir === "h";
  }
}

type DwindleNode = DwindleLeaf | DwindleSplit;

class DwindleTree {
  public root: DwindleNode | null;
  /** Unlocked splits keep the direction they were created with. */
  public preserveSplit: boolean;
  /** Bias of the longer-edge rule, see `orientation`. */
  public widthMultiplier: number;
  /** Resizing moves only the grabbed edge (Hyprland's `smart_resizing`). */
  public smartResizing: boolean;

  constructor() {
    this.root = null;
    this.preserveSplit = false;
    this.widthMultiplier = 1;
    this.smartResizing = false;
  }

  /** Split direction for an area: side by side when it is wide enough. */
  public static orientation(area: Rect, widthMultiplier: number): DwindleDir {
    return area.width >= area.height * widthMultiplier ? "h" : "v";
  }

  public get isEmpty(): boolean {
    return this.root === null;
  }

  /** Window ids in depth-first order: first subtree, then second. */
  public get order(): string[] {
    const order: string[] = [];
    const collect = (node: DwindleNode): void => {
      if (node instanceof DwindleLeaf) {
        order.push(node.windowId);
        return;
      }
      collect(node.first);
      collect(node.second);
    };
    if (this.root !== null) collect(this.root);
    return order;
  }

  public find(windowId: string): DwindleLeaf | null {
    return DwindleTree.findIn(this.root, windowId);
  }

  private static findIn(
    node: DwindleNode | null,
    windowId: string,
  ): DwindleLeaf | null {
    if (node === null) return null;
    if (node instanceof DwindleLeaf)
      return node.windowId === windowId ? node : null;
    return (
      DwindleTree.findIn(node.first, windowId) ??
      DwindleTree.findIn(node.second, windowId)
    );
  }

  /** Make the given window the only leaf of the tree. */
  public insertRoot(windowId: string): boolean {
    if (this.root !== null) return false;
    this.root = new DwindleLeaf(windowId);
    return true;
  }

  /**
   * Split the `anchorId` leaf and put the new window in one half of it.
   *
   * @param before when true the new window takes the first (left/top) half,
   *               otherwise the second (right/bottom) one.
   * @param ratio  share of the first half.
   */
  public insert(
    windowId: string,
    anchorId: string,
    before: boolean,
    dir: DwindleDir,
    locked: boolean = false,
    ratio: number = 0.5,
  ): boolean {
    if (this.find(windowId) !== null) return false;
    const anchor = this.find(anchorId);
    if (anchor === null) return this.insertRoot(windowId);

    const parent = anchor.parent;
    const leaf = new DwindleLeaf(windowId);
    const share = clampDwindleRatio(ratio);
    const split = before
      ? new DwindleSplit(leaf, anchor, dir, share, locked)
      : new DwindleSplit(anchor, leaf, dir, share, locked);
    this.link(parent, anchor, split);
    return true;
  }

  /** Remove the leaf of the given window; its sibling takes over the slot. */
  public remove(windowId: string): boolean {
    const leaf = this.find(windowId);
    if (leaf === null) return false;

    const parent = leaf.parent;
    if (parent === null) {
      this.root = null;
      return true;
    }

    const sibling = parent.first === leaf ? parent.second : parent.first;
    this.link(parent.parent, parent, sibling);
    leaf.parent = null;
    parent.parent = null;
    return true;
  }

  /**
   * Structurally move a window next to another one: the moved window's slot
   * collapses and it is re-inserted by splitting the neighbor's slot along
   * `dir`.
   */
  public move(
    windowId: string,
    neighborId: string,
    before: boolean,
    dir: DwindleDir,
    locked: boolean = false,
  ): boolean {
    if (windowId === neighborId) return false;
    if (this.find(windowId) === null || this.find(neighborId) === null)
      return false;
    this.remove(windowId);
    return this.insert(windowId, neighborId, before, dir, locked);
  }

  /**
   * Pull a window out of the tree and put it in an outer split on the given
   * side of the whole layout.
   */
  public moveToRoot(
    windowId: string,
    before: boolean,
    dir: DwindleDir,
    locked: boolean = true,
  ): boolean {
    const leaf = this.find(windowId);
    if (leaf === null || leaf === this.root) return false;

    this.remove(windowId);
    const root = this.root;
    if (root === null) {
      this.root = new DwindleLeaf(windowId);
      return true;
    }

    const dragged = new DwindleLeaf(windowId);
    const split = before
      ? new DwindleSplit(dragged, root, dir, 0.5, locked)
      : new DwindleSplit(root, dragged, dir, 0.5, locked);
    split.parent = null;
    this.root = split;
    return true;
  }

  /** Flip the split direction of the parent of the given window. */
  public toggleSplit(windowId: string): boolean {
    const leaf = this.find(windowId);
    const parent = leaf !== null ? leaf.parent : null;
    if (parent === null) return false;
    parent.dir = parent.horizontal ? "v" : "h";
    parent.locked = true;
    return true;
  }

  /**
   * Swap the two children of the parent of the given window.
   *
   * @param resetRatio when false the split keeps its ratio, so the two sides
   *                   also trade sizes (Hyprland's `swapsplit`).
   */
  public swapSides(windowId: string, resetRatio: boolean = true): boolean {
    const leaf = this.find(windowId);
    const parent = leaf !== null ? leaf.parent : null;
    if (parent === null) return false;
    const first = parent.first;
    parent.first = parent.second;
    parent.second = first;
    if (resetRatio) parent.ratio = 0.5;
    return true;
  }

  /**
   * Make the window a direct child of the root, keeping it on the side of the
   * screen it is on (Hyprland's stable `movetoroot`): the window trades places
   * with the root child it does not belong to, then the root's two children
   * swap so the window stays on its side.
   */
  public promoteToRoot(windowId: string): boolean {
    const leaf = this.find(windowId);
    if (leaf === null || leaf.parent === null) return false;

    let ancestor: DwindleNode = leaf;
    let root: DwindleSplit = leaf.parent;
    while (root.parent !== null) {
      ancestor = root;
      root = root.parent;
    }
    /* Already a child of the root. */
    if (ancestor === leaf) return false;

    const other = root.first === ancestor ? root.second : root.first;
    this.link(leaf.parent, leaf, other);
    if (root.first === ancestor) {
      root.first = leaf;
      root.second = ancestor;
    } else {
      root.first = ancestor;
      root.second = leaf;
    }
    leaf.parent = root;
    ancestor.parent = root;
    return true;
  }

  /**
   * Change the ratio of the split that holds the given window (Hyprland's
   * `splitratio`): the closest ancestor whose both sides are laid out, so a
   * split collapsed around a floating window is skipped.
   *
   * @param delta added to the share of the first (left/top) side.
   */
  public changeRatio(
    windowId: string,
    delta: number,
    metrics: DwindleMetrics | null,
  ): boolean {
    const leaf = this.find(windowId);
    if (leaf === null) return false;
    let split = leaf.parent;
    while (
      split !== null &&
      metrics !== null &&
      !(
        this.hasPresent(split.first, metrics) &&
        this.hasPresent(split.second, metrics)
      )
    )
      split = split.parent;
    if (split === null) return false;

    const ratio = clampDwindleRatio(split.ratio + delta);
    if (ratio === split.ratio) return false;
    split.ratio = ratio;
    return true;
  }

  /** Exchange the windows held by two leaves, leaving every tile in place. */
  public swapContents(firstId: string, secondId: string): boolean {
    const first = this.find(firstId);
    const second = this.find(secondId);
    if (first === null || second === null || first === second) return false;
    const windowId = first.windowId;
    first.windowId = second.windowId;
    second.windowId = windowId;
    return true;
  }

  /** Rotate every split in the tree. */
  public rotateAll(): boolean {
    let changed = false;
    const rotate = (node: DwindleNode): void => {
      if (node instanceof DwindleLeaf) return;
      node.dir = node.horizontal ? "v" : "h";
      node.locked = true;
      changed = true;
      rotate(node.first);
      rotate(node.second);
    };
    if (this.root !== null) rotate(this.root);
    return changed;
  }

  /**
   * Compute the geometry of every present window.
   *
   * Windows missing from `metrics` keep their slot in the tree but take no
   * space, so a sibling of a floating or minimized window fills the area.
   */
  public geometry(
    area: Rect,
    gap: number,
    metrics: DwindleMetrics,
  ): Map<string, Rect> {
    const result = new Map<string, Rect>();
    if (this.root !== null)
      this.layoutNode(this.root, area, gap, metrics, result);
    return result;
  }

  /** Recalculate ratios after the given window was resized. */
  public adjust(
    area: Rect,
    gap: number,
    metrics: DwindleMetrics,
    basisId: string,
    delta: RectDelta,
  ): void {
    if (this.root === null) return;
    if (this.smartResizing)
      this.adjustSmart(this.root, area, gap, metrics, basisId, delta);
    else this.adjustNode(this.root, area, gap, metrics, basisId, delta);
  }

  private link(
    parent: DwindleSplit | null,
    node: DwindleNode,
    replacement: DwindleNode,
  ): void {
    replacement.parent = parent;
    if (parent === null) this.root = replacement;
    else if (parent.first === node) parent.first = replacement;
    else parent.second = replacement;
  }

  private layoutNode(
    node: DwindleNode,
    area: Rect,
    gap: number,
    metrics: DwindleMetrics,
    result: Map<string, Rect>,
  ): boolean {
    if (node instanceof DwindleLeaf) {
      if (!metrics.has(node.windowId)) return false;
      result.set(node.windowId, area);
      return true;
    }

    const firstPresent = this.hasPresent(node.first, metrics);
    const secondPresent = this.hasPresent(node.second, metrics);
    if (!firstPresent && !secondPresent) return false;
    if (!firstPresent)
      return this.layoutNode(node.second, area, gap, metrics, result);
    if (!secondPresent)
      return this.layoutNode(node.first, area, gap, metrics, result);

    this.orient(node, area);

    const splitAxis = node.horizontal ? "x" : "y";
    const minFirst = this.minLength(node.first, splitAxis, gap, metrics);
    const minSecond = this.minLength(node.second, splitAxis, gap, metrics);
    const [firstArea, secondArea] = LayoutUtils.splitAreaWeighted(
      area,
      [node.ratio, 1 - node.ratio],
      gap,
      node.horizontal,
      [minFirst, minSecond],
    );
    this.layoutNode(node.first, firstArea, gap, metrics, result);
    this.layoutNode(node.second, secondArea, gap, metrics, result);
    return true;
  }

  private adjustNode(
    node: DwindleNode,
    area: Rect,
    gap: number,
    metrics: DwindleMetrics,
    basisId: string,
    delta: RectDelta,
  ): RectDelta {
    if (node instanceof DwindleLeaf) return delta;

    const firstContains = this.contains(node.first, basisId);
    const secondContains = this.contains(node.second, basisId);
    if (!firstContains && !secondContains) return delta;

    const firstPresent = this.hasPresent(node.first, metrics);
    const secondPresent = this.hasPresent(node.second, metrics);
    if (!firstPresent || !secondPresent) {
      /* The split is collapsed: the delta can only be consumed higher up. */
      const child = firstContains ? node.first : node.second;
      return this.adjustNode(child, area, gap, metrics, basisId, delta);
    }

    this.orient(node, area);

    const splitAxis = node.horizontal ? "x" : "y";
    const minFirst = this.minLength(node.first, splitAxis, gap, metrics);
    const minSecond = this.minLength(node.second, splitAxis, gap, metrics);
    const [firstArea, secondArea] = LayoutUtils.splitAreaWeighted(
      area,
      [node.ratio, 1 - node.ratio],
      gap,
      node.horizontal,
      [minFirst, minSecond],
    );

    const target = firstContains ? 0 : 1;
    const child = firstContains ? node.first : node.second;
    const childArea = firstContains ? firstArea : secondArea;
    const remainder = this.adjustNode(
      child,
      childArea,
      gap,
      metrics,
      basisId,
      delta,
    );

    const alongAxis = node.horizontal
      ? remainder.east !== 0 || remainder.west !== 0
      : remainder.south !== 0 || remainder.north !== 0;
    if (!alongAxis) return remainder;

    const axisLength = node.horizontal ? area.width : area.height;
    const minLengths =
      minFirst + minSecond <= axisLength - gap
        ? [minFirst, minSecond]
        : undefined;
    node.ratio = LayoutUtils.adjustAreaHalfWeights(
      area,
      node.ratio,
      gap,
      target,
      remainder,
      node.horizontal,
      minLengths,
    );

    return node.horizontal
      ? new RectDelta(0, 0, remainder.south, remainder.north)
      : new RectDelta(remainder.east, remainder.west, 0, 0);
  }

  /** An unlocked split follows the longer edge of its current area. */
  private orient(node: DwindleSplit, area: Rect): void {
    if (node.locked || this.preserveSplit) return;
    node.dir = DwindleTree.orientation(area, this.widthMultiplier);
  }

  /**
   * Resize so that only the grabbed edges of the window move, following
   * Hyprland's `smart_resizing`.
   *
   * Per axis, the split whose divider is the grabbed edge is the closest
   * ancestor that has the window on the near side of its divider. That
   * divider follows the delta. The same-axis splits below it keep their
   * dividers where they are on screen, so the opposite edge of the window
   * stays in place instead of drifting with the resized subtree.
   */
  private adjustSmart(
    root: DwindleNode,
    area: Rect,
    gap: number,
    metrics: DwindleMetrics,
    basisId: string,
    delta: RectDelta,
  ): void {
    /* The splits laid out on the way from the root to the window. */
    const path: Array<{ split: DwindleSplit; area: Rect; inFirst: boolean }> =
      [];
    let node = root;
    let nodeArea = area;
    while (node instanceof DwindleSplit) {
      const inFirst = this.contains(node.first, basisId);
      if (!inFirst && !this.contains(node.second, basisId)) return;
      const child = inFirst ? node.first : node.second;
      if (
        this.hasPresent(node.first, metrics) &&
        this.hasPresent(node.second, metrics)
      ) {
        this.orient(node, nodeArea);
        path.push({ split: node, area: nodeArea, inFirst });
        nodeArea = this.splitArea(node, nodeArea, gap, metrics)[
          inFirst ? 0 : 1
        ];
      }
      node = child;
    }
    if (!(node instanceof DwindleLeaf) || node.windowId !== basisId) return;

    for (const horizontal of [true, false]) {
      const steps = path.filter((step) => step.split.horizontal === horizontal);
      if (steps.length === 0) continue;
      const forward = horizontal ? delta.east : delta.south;
      const backward = horizontal ? delta.west : delta.north;
      const axis = horizontal ? "x" : "y";

      /* Old divider positions: the end of each first side. */
      const targets = steps.map((step) => {
        const [first] = this.splitArea(step.split, step.area, gap, metrics);
        return horizontal ? first.maxX : first.maxY;
      });
      let outerFw = -1;
      let outerBw = -1;
      steps.forEach((step, index) => {
        if (step.inFirst) outerFw = index;
        else outerBw = index;
      });
      if (forward !== 0 && outerFw >= 0) targets[outerFw] += forward;
      if (backward !== 0 && outerBw >= 0) targets[outerBw] -= backward;

      /* Walk down along this axis, re-deriving each ratio from its divider
       * once something above (or the split itself) moved. */
      let begin = horizontal ? steps[0].area.x : steps[0].area.y;
      let length = horizontal ? steps[0].area.width : steps[0].area.height;
      let moved = false;
      steps.forEach((step, index) => {
        const split = step.split;
        const isOuter =
          (forward !== 0 && index === outerFw) ||
          (backward !== 0 && index === outerBw);
        const stepBegin = horizontal ? step.area.x : step.area.y;
        const stepLength = horizontal ? step.area.width : step.area.height;
        if (!moved) {
          /* Nothing above changed: this split still has its old extent. */
          begin = stepBegin;
          length = stepLength;
        }
        const available = length - gap;
        if ((moved || isOuter) && available > 0) {
          const minFirst = this.minLength(split.first, axis, gap, metrics);
          const minSecond = this.minLength(split.second, axis, gap, metrics);
          let firstLength = targets[index] - begin;
          if (minFirst + minSecond <= available)
            firstLength = Math.min(
              available - minSecond,
              Math.max(minFirst, firstLength),
            );
          /* Half a pixel keeps the floor() in the split on the target. */
          split.ratio = clampDwindleRatio((firstLength + 0.5) / available);
          moved = true;
        }
        const current = horizontal
          ? new Rect(begin, step.area.y, length, step.area.height)
          : new Rect(step.area.x, begin, step.area.width, length);
        const child = this.splitArea(split, current, gap, metrics)[
          step.inFirst ? 0 : 1
        ];
        begin = horizontal ? child.x : child.y;
        length = horizontal ? child.width : child.height;
      });
    }
  }

  /** The two areas of a split, as the layout pass computes them. */
  private splitArea(
    node: DwindleSplit,
    area: Rect,
    gap: number,
    metrics: DwindleMetrics,
  ): Rect[] {
    const splitAxis = node.horizontal ? "x" : "y";
    return LayoutUtils.splitAreaWeighted(
      area,
      [node.ratio, 1 - node.ratio],
      gap,
      node.horizontal,
      [
        this.minLength(node.first, splitAxis, gap, metrics),
        this.minLength(node.second, splitAxis, gap, metrics),
      ],
    );
  }

  private hasPresent(node: DwindleNode, metrics: DwindleMetrics): boolean {
    if (node instanceof DwindleLeaf) return metrics.has(node.windowId);
    return (
      this.hasPresent(node.first, metrics) ||
      this.hasPresent(node.second, metrics)
    );
  }

  private contains(node: DwindleNode, windowId: string): boolean {
    if (node instanceof DwindleLeaf) return node.windowId === windowId;
    return (
      this.contains(node.first, windowId) ||
      this.contains(node.second, windowId)
    );
  }

  /** Minimum length of the subtree along the given screen axis. */
  private minLength(
    node: DwindleNode,
    axis: "x" | "y",
    gap: number,
    metrics: DwindleMetrics,
  ): number {
    if (node instanceof DwindleLeaf) {
      const size = metrics.get(node.windowId);
      if (size === undefined) return 0;
      return axis === "x" ? size.width : size.height;
    }

    const firstPresent = this.hasPresent(node.first, metrics);
    const secondPresent = this.hasPresent(node.second, metrics);
    const first = this.minLength(node.first, axis, gap, metrics);
    const second = this.minLength(node.second, axis, gap, metrics);

    const splitAxis = node.horizontal ? "x" : "y";
    if (axis !== splitAxis) return Math.max(first, second);
    if (!firstPresent) return second;
    if (!secondPresent) return first;
    return first + second + gap;
  }
}
