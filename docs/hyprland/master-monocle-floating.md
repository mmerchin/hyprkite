# Hyprland: Master, Monocle and default floating

Short names: `M` = `src/layout/algorithm/tiled/master/MasterAlgorithm.cpp`, `Mo` = `.../monocle/MonocleAlgorithm.cpp`, `F` = `src/layout/algorithm/floating/default/DefaultFloatingAlgorithm.cpp`. Defaults: `src/config/values/ConfigValues.cpp:806-826`. `master:special_scale_factor` is registered but unused; `master:inherit_fullscreen` does not exist.

## Master

**Data model.** One ordered `nodes[]` list per workspace, masters and slaves mixed, each group laid out in list order. Node: `isMaster`, `percMaster` (only the first master's value is used as the master-area fraction), `percSize` (weight in its column/row). Per workspace: `explicitOrientation?` and `focusMasterPrev`. Orientation = explicit ?? workspace rule `layoutopts.orientation` ?? `master:orientation`.

**Config**

| option | default | used for |
|---|---|---|
| mfact | 0.55 | master-area fraction for new nodes |
| new_status | slave | master / slave / inherit |
| new_on_top | false | insert at list front |
| new_on_active | none | before / after the focused node |
| orientation | left | left/right/top/bottom/center |
| slave_count_for_center_master | 2 | center only if slaves ≥ N |
| center_master_fallback | left | orientation when slaves < N; side for the odd slave |
| center_ignores_reserved | false | center mode ignores side reserved areas |
| smart_resizing | true | see Resize |
| drop_at_cursor | true | drag-drop position |
| always_keep_position | false | lone window keeps its mfact width and side |
| allow_small_split | false | allow all windows to be masters |
| focus_master_on_close | false | focus master after close |

**Geometry** (`M:1027-1330`), `WA` = work area:
```
if CENTER and slaves < slave_count_for_center_master: o = fallback
if N==1 and not centered: whole WA (or mfact width at its side if always_keep_position)
masters LEFT/RIGHT/CENTER: width = WA.w * percMaster if slaves>0 or centered; x at left/right/centre;
  stacked vertically by percSize weights (each ≤ 0.9 of what is left; smart_resizing renormalises)
masters TOP/BOTTOM: height = WA.h * percMaster; laid out left→right
slaves: the remaining strip, stacked the other way with the same weight rules
CENTER: slaves alternate left/right columns starting at the fallback side;
  first side ceil(S/2), other floor(S/2); each column stacked independently
```

**New window** (`M:46-271`): becomes master if `new_status=master`, it is the only window, `inherit` and opened on a master, or dropped onto a master; then the first master is demoted and the new one inherits its `percMaster`. Otherwise a slave, inserted before/after the focused node (`new_on_active`), else front (`new_on_top`) or back. Drag-drop with `drop_at_cursor` inserts at the slot under the cursor. A window whose max size is smaller than its slot is floated.

**Remove** (`M:273-316`): if the only master leaves, the first slave is promoted and inherits `percMaster`; if all remaining are masters, the last is demoted; one window left → master.

**Resize** (`M:318-458`): horizontal (left/right) or vertical (top/bottom) delta / monitor size changes all masters' `percMaster`, clamped 0.05–0.95; center mode doubles it. Along the stack: without smart_resizing `percSize += Δ/SIZE` (0.05–1.95); with it, only neighbours on the grabbed side shrink, in proportion to their slack, each ≥ 20 % of the average.

**layoutmsgs** (`M:520-881`)

| msg | semantics |
|---|---|
| `swapwithmaster [master\|child\|auto] [ignoremaster]` | slave ↔ first master, or master ↔ first slave; option picks where focus goes |
| `focusmaster [master\|previous\|auto]` | focus master; `previous` toggles back |
| `cyclenext/cycleprev [noloop]` | focus next/prev of the same type, then wrap to the other type |
| `swapnext/swapprev [noloop]` | same order, swap windows, focus stays on the moved window |
| `addmaster` / `removemaster` | grow/shrink the master group |
| `orientationleft/right/top/bottom/center` | set orientation |
| `orientationnext/prev` / `orientationcycle a b…` | cycle orientations |
| `mfact [exact] f` | change/set first master's fraction, 0.05–0.95 |
| `rollnext` / `rollprev` | rotate the window order through the master slot |

Directional move swaps with the window in that direction (monitor fallback optional). Focus after close: master (if `focus_master_on_close`) else closest window.

## Monocle (no config)

All windows get the full work area; only `currentVisibleIndex` is shown, the rest are made transparent and input-blocked. New window → appended and shown. Removing the visible one shows the most recent in focus history. Focusing any window makes it visible. Resize does nothing. layoutmsgs: `cyclenext`, `cycleprev` (wrap).

## Default floating

- Default size 640x400. New window: use the client's position/size hint, else centre in the work area; window rules `size`, `move`, `center` apply on first map. Re-floating reuses `lastFloatingSize`.
- `misc:new_float_force_onscreen` (default 2): 0 none, 1 keep at least partly on screen, 2 clamp fully inside.
- From tiling: `lastFloatingSize` (else hint, else default), +10 px if within 5 px of the tile size, centred on the old tile centre.
- Resize grows around the centre; directional move snaps to that work-area edge; `recenter` restores the last box.
