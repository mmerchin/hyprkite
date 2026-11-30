# Hyprland: layout architecture and Dwindle

## Architecture

**Algorithm per workspace.** Each workspace has one `CSpace` owning one `CAlgorithm`, which holds one tiled and one floating algorithm. The tiled algorithm comes from the workspace rule `layout`, else `general:layout` (default `dwindle`); built-ins are `dwindle`, `master`, `scrolling`, `monocle`, Lua layouts are `lua:<name>`, unknown names fall back to dwindle (`src/layout/supplementary/WorkspaceAlgoMatcher.cpp:104,111`). Switching algorithms removes every tiled target from the old one and re-adds them to the new one in insertion order (`src/layout/algorithm/Algorithm.cpp:196`).

**Targets.** `ITarget` (`src/layout/target/Target.hpp`) is what a layout places: logical box, floating flag, `lastFloatingSize`, pseudo state/size (default 1280x720), `wasTiling`. `CWindowTarget` wraps one window; `CWindowGroupTarget` wraps a tabbed group that tiles as one cell (all members get the same box). Swapping two targets also swaps their floating flags.

**Floating vs tiled.** `CAlgorithm` keeps tiled and floating lists and routes every operation by `target->floating()` (`Algorithm.cpp:30-168`). Toggling float removes the target, flips the flag, then calls `movedTarget` on the other algorithm. The float is centred on the old tile centre with `lastFloatingSize` (+10 px if the size would not change). Dwindle floats a new window whose max size is smaller than its tile.

**Gaps and borders.**
- `gaps_out` is applied once: work area = monitor − reserved (bars) − `gaps_out` (`src/layout/space/Space.cpp:78`). Floating windows use `float_gaps` (falls back to `gaps_out`).
- `gaps_in` is applied per window: each tile edge is inset by `gaps_in` unless it lies within 2 px of a work-area edge (`src/layout/target/WindowTarget.cpp:152-202`). Neighbours end up `2*gaps_in` apart.
- The border is subtracted inside the allocation. `layout:single_window_aspect_ratio` pads a lone window; `misc:size_limits_tiled` clamps to min/max size and centres.

**Tiled algorithm interface** (`ModeAlgorithm.hpp`, `TiledAlgorithm.hpp`):

| Method | Purpose |
|---|---|
| `newTarget(t)` | new window |
| `movedTarget(t, focalPoint?)` | window arrives from another workspace or from floating |
| `removeTarget(t)` | window leaves |
| `resizeTarget(Δ, t, corner)` | resize by a pixel delta; `CORNER_NONE` = keyboard |
| `recalculate(reason)` | recompute all boxes |
| `swapTargets(a, b)` | swap two windows |
| `moveTargetInDirection(t, dir, silent)` | directional move |
| `getNextCandidate(old)` | focus after close |
| `layoutMsg(str)` | layout-specific commands |
| `predictSizeForNewTarget()` | expected size for the next window |

**Mouse drag and resize** (`src/layout/supplementary/DragController.cpp`). The grabbed corner is the quadrant clicked. Dragging a tiled window floats it at 0.8489 × tile size under the cursor; on drop it is re-tiled and the layout places it by cursor position. Resizing a tiled window passes each mouse tick's delta to `resizeTarget(Δ, t, corner)`.

**layoutmsg routing.** The focused monitor's special workspace if open, else its active workspace; the floating algorithm sees it first, then the tiled one.

## Dwindle (`src/layout/algorithm/tiled/dwindle/`)

**Tree.** Binary tree; leaves hold a window, internal nodes have `children[2]`, `splitTop` (true = top/bottom), `splitRatio` in [0.1, 1.9] (1.0 = 50/50, child 0 gets `dim/2*ratio`).

**Recalc** (`DwindleAlgorithm.cpp:28`):
```
if internal:
  if !preserve_split && !smart_split && !precise_mouse_move:
      splitTop = box.h*split_width_multiplier > box.w   // re-oriented on every pass
  apply one-shot override (preselect)
  split box by splitRatio, recurse
else: place window in box
```
So with defaults, `togglesplit` and preselect orientation do not stick; they only stick with `preserve_split=1` (or `smart_split` / `precise_mouse_move`).

**Insertion** (`addTarget`, cpp:67):
1. Node to split (`OPENINGON`): with `use_active_for_splits=0`, the node under the cursor; with `=1` (default) or a focal point, the node closest to the focal point, else the active tiled window, else the node closest to the cursor.
2. New window floats if its max size is smaller than that node's box.
3. First window gets the whole work area.
4. New parent takes the node's box; ratio = `clamp(default_split_ratio, 0.1, 1.9)`; `splitTop = !(w > h*split_width_multiplier)`.
5. Child order, by priority: preselect direction (up/left → new window first) → `smart_split` (cursor diagonal: side-by-side if `|dy/dx| < h/w`, new window on the cursor side) → `force_split==0`: cursor half decides → `force_split==1`: new window left/top → `==2`: right/bottom.
6. `split_bias==1` and new window first → `ratio = 2 − ratio` (existing window keeps the `ratio/2` share).

**Removal.** The sibling takes the parent's slot (the parent's ratio is lost); fullscreen is cleared first.

**Resize** (cpp:312). With `smart_resizing=1` (default): walking up from the leaf, per axis find OUTER (first ancestor whose divider is on the grabbed edge; keyboard: first same-axis split) and INNER (first same-axis ancestor before OUTER); `OUTER.parent.ratio += Δ*2/size`, then fix INNER's ratio so only the grabbed edge moves. Without it: parent ratio on one axis and first opposite-orientation ancestor on the other, clamped 0.1–1.9.

**Other operations.** Swap exchanges window pointers. Next focus after close = node closest to the closed window's centre (MRU with `input:focus_on_close=2`). Directional move: focal point 1 px beyond the edge; crosses monitors when `binds:window_direction_monitor_fallback` (default true); a leaf sibling in that direction sets a one-shot override; then remove + `movedTarget(focal)`.

**Pseudotile** (`pseudo` dispatcher). The window keeps its own pseudo size, centred in its tile, scaled down with aspect ratio kept if it does not fit. Resizing changes the pseudo size, clamped to the tile.

**layoutmsgs** (cpp:676):

| Message | Effect |
|---|---|
| `togglesplit` | flip parent orientation (sticks only with `preserve_split`) |
| `swapsplit` | swap the parent's two children |
| `rotatesplit [deg]` | 90/180/270° rotation of the parent split |
| `movetoroot [window] [unstable]` | swap the node's subtree with the other root child; stable keeps it on the same side |
| `preselect u/d/l/r` | direction for the next insert; other char clears |
| `splitratio ±d / v exact` | change or set parent ratio, clamped 0.1–1.9 |

**Config** (`src/config/values/ConfigValues.cpp:789-803`):

| Option | Default | Notes |
|---|---|---|
| `dwindle:force_split` | 0 | 0 follow mouse, 1 left/top, 2 right/bottom |
| `dwindle:preserve_split` | false | freezes orientation |
| `dwindle:smart_split` | false | cursor-diagonal placement |
| `dwindle:smart_resizing` | true | |
| `dwindle:permanent_direction_override` | false | preselect persists |
| `dwindle:split_width_multiplier` | 1.0 | 0.1–3 |
| `dwindle:use_active_for_splits` | true | |
| `dwindle:default_split_ratio` | 1.0 | 0.1–1.9 |
| `dwindle:split_bias` | 0 | 0 directional, 1 current |
| `dwindle:precise_mouse_move` | false | smart-split placement on drop |
| `general:gaps_in` / `gaps_out` / `float_gaps` | 5 / 20 / 0 | |
| `general:border_size` | 1 | |
| `binds:drag_threshold` | 0 | |
| `input:focus_on_close` | 0 | 0 next, 1 cursor, 2 MRU |

## Lua layouts (`src/config/lua/layout/`, `example/layouts/`)

`hl.layout.register(name, {recalculate=fn(ctx), layout_msg=fn(ctx,msg)?})`, selected as `general:layout = lua:<name>`. Stateless beyond an ordered target list: every event just calls `recalculate`; resize gets no delta; directional move swaps with the previous/next target. `ctx.area` (work area), `ctx.targets` (`.index`, `.window`, `.box`, `:place(box)`), helpers `grid_cell`, `column`, `row`, `split`. Examples: `columns.lua`, `grid.lua`, `spiral.lua`, `manual.lua`.
