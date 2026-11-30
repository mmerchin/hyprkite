# Hyprland: Scrolling layout

Files: `src/layout/algorithm/tiled/scrolling/` — `ScrollingAlgorithm.cpp` (SA), `ScrollTapeController.cpp` (TC), `ScrollingFullscreenHandler.cpp` (FS). Config: `src/config/values/ConfigValues.cpp:832-846`.

## Data model

- One tape per workspace: `columns[]` and an `offset` (camera position in px along the primary axis).
- Column width is a fraction of the usable primary length, clamped 0.05–1.0. A column holds an ordered window list; window heights are fractions summing to 1 (min 0.1). Adding a window scales existing heights by n/(n+1), the new one gets 1/(n+1); removal renormalises; an empty column is removed.
- Direction `right` (default), `left`, `down`, `up`; workspace `layoutopt direction` overrides.

## Geometry (TC:114-250, SA:451-576)

```
P = usable primary length, S = secondary length
size(i)  = (fullscreen_on_one_column && columns==1) ? P : P*width[i]
start(i) = sum of size(k) for k<i
x(i)     = workArea.x + start(i) - offset           // right/down
window j in a column: y = workArea.y + S*sum(h[k<j]), height S*h[j]
offset is clamped to ≥ 0 (a lone narrow column sits at the left, not centred);
no upper clamp, so the tape can scroll past its end
gaps_in on both primary sides always, between windows on the secondary axis
```

**Bring into view** (`focus_fit_method`):
- 0 center: `offset = start − (P − size)/2`, clamped ≥ 0
- 1 fit (default): minimal scroll so the column is fully visible; centres if wider than P
- 2 clamped_center: centre, clamped to `[0, max(0, extent − P)]`

## Lifecycle

- **New window** (SA:729-790): new column right after the focused column (else appended), width = window rule `scrolling_width` or `column_width`; always fitted into view. Drag-drop: outer 30 % of a target → new column before/after; elsewhere → into that column above/below by cursor y.
- **Remove** (SA:796-826): un-fullscreen first; if it was alone in the last column, `offset −= P*width`; when a column disappears, offset is clamped to `[0, max(extent − P, 1)]`. Next focus = window closest to the closed one's centre.
- **Following focus** (SA:640-727): keybind/new window = hard, click-up = click, focus-follows-mouse = soft. `follow_focus=0` follows only hard. Soft ignored if less than `follow_min_visible` of the window is visible. If the column is already fully visible and not hard, nothing happens; else bring into view.
- **Resize** (SA:828-955): left edge changes width and offset so the right edge stays; right edge changes width, capped at the viewport edge; width 0.05–1. Vertical resize trades height with the next/previous window (each ≥ 0.1).
- **movewindow** (SA:1032-1156): left/right takes the window out of its column and inserts it into the adjacent column at the cursor height, or creates a new column at the tape end; up/down swaps inside the column; monitor fallback optional.

## layoutmsgs (SA:1162-1709)

| msg | semantics |
|---|---|
| `move +col` / `-col` | focus next/previous column and bring it into view (past the last column the view scrolls empty) |
| `move ±px` | scroll the view by pixels, focus the column at the view centre |
| `colresize f / ±f` | set or change width (0.05–1), then fit |
| `colresize ±conf` | next/previous preset from `explicit_column_widths`, wrapping |
| `colresize all f` | every column to f |
| `fit active` | column width 1, view at its start |
| `fit expand` | fill the space not used by other partly visible columns |
| `fit all` / `toend` / `tobeg` / `visible` | share the screen equally among all / current→last / first→current / visible columns |
| `focus u/d` | previous/next window in the column (wraps) |
| `focus l/r` | adjacent column (wraps with `wrap_focus`), picks the vertically overlapping window |
| `swapcol l/r` | swap columns (wraps with `wrap_swapcol`) |
| `promote` | focused window to its own new column after the current one |
| `expel` / `consume` | last window out to a new column / first window of the next column in |
| `consume_or_expel prev/next` | expel if the column has several windows, else join the neighbour column |
| `center` / `fit_into_view` | centre / bring the current column into view |
| `inhibit_scroll [0/1]` | freeze the view offset |

## Fullscreen (FS)

Fullscreen promotes the window to its own column, sets width to cover the monitor, and gives it the monitor box when the column covers the view; maximized does the same with width 1.0 and the work area. Leaving restores the stored width. Scrolling onto or away from a covering fullscreen column toggles hiding of siblings and floats.

## Config

| option | default | notes |
|---|---|---|
| fullscreen_on_one_column | true | a lone column is full width |
| column_width | 0.5 | |
| focus_fit_method | 1 (fit) | 0 center, 2 clamped_center |
| follow_focus | 1 | 0 never, 1 click-up is hard, 2 click-up is not hard |
| follow_min_visible | 0.4 | soft focus only |
| explicit_column_widths | 0.333, 0.5, 0.667, 1.0 | presets for `colresize ±conf` |
| direction | right | left/down/up |
| wrap_focus / wrap_swapcol | true / true | |

## KWin portability

- **Columns out of view** are real windows in KWin. On one monitor, placing them beyond the screen edge maps 1:1; with several monitors they would appear on the neighbouring output, so they must be pushed clear of every output and/or minimised. Hyprland itself never draws tiled windows on another monitor.
- **Pure math, ports directly:** tape model, column start/size, the three fit methods, offset clamp, insert-after-focused, height renormalisation, all layoutmsgs (as shortcuts). Keep per-surface state `{columns, widths, heights, offset}`.
- **Approximate:** fullscreen (use KWin's own fullscreen; drop direct scanout/VRR/fade), cursor warps (not available to KWin scripts), trackpad snapping (shortcuts instead), soft vs click focus (treat every activation as soft unless it came from our shortcut).
- **Interactive resize:** KWin reports the new frame, not a delta; derive the delta from the old and new frames and the dragged edge.
