/*
    SPDX-FileCopyrightText: 2026 Vjatcheslav V. Kolchkov <akl334@protonmail.ch>

    SPDX-License-Identifier: MIT
*/

const Shortcuts = {
  AlterRegisterSC: {
    defaultAction: PlasmyrAction.AlterRegister,
    defaultRegisterAction: PlasmyrAction.AlterRegister,
  },
  FocusNextSC: {
    defaultAction: PlasmyrAction.FocusNext,
    defaultRegisterAction: PlasmyrAction.SwapUp,
  },
  FocusPrevSC: {
    defaultAction: PlasmyrAction.FocusPrev,
    defaultRegisterAction: PlasmyrAction.SwapDown,
  },
  FocusLeftSC: {
    defaultAction: PlasmyrAction.FocusLeft,
    defaultRegisterAction: PlasmyrAction.FocusLeft,
  },
  FocusRightSC: {
    defaultAction: PlasmyrAction.FocusRight,
    defaultRegisterAction: PlasmyrAction.FocusRight,
  },
  FocusDownSC: {
    defaultAction: PlasmyrAction.FocusDown,
    defaultRegisterAction: PlasmyrAction.FocusDown,
  },
  FocusUpSC: {
    defaultAction: PlasmyrAction.FocusUp,
    defaultRegisterAction: PlasmyrAction.FocusUp,
  },
  MoveDownSC: {
    defaultAction: PlasmyrAction.MoveDown,
    defaultRegisterAction: PlasmyrAction.SwapDown,
  },
  MoveUpSC: {
    defaultAction: PlasmyrAction.MoveUp,
    defaultRegisterAction: PlasmyrAction.SwapUp,
  },
  MoveLeftSC: {
    defaultAction: PlasmyrAction.MoveLeft,
    defaultRegisterAction: null,
  },
  MoveRightSC: {
    defaultAction: PlasmyrAction.MoveRight,
    defaultRegisterAction: null,
  },
  ToggleDockSC: {
    defaultAction: PlasmyrAction.ToggleDock,
    defaultRegisterAction: null,
  },
  GrowHeightSC: {
    defaultAction: PlasmyrAction.GrowHeight,
    defaultRegisterAction: null,
  },
  ShrinkHeightSC: {
    defaultAction: PlasmyrAction.ShrinkHeight,
    defaultRegisterAction: null,
  },
  ShrinkWidthSC: {
    defaultAction: PlasmyrAction.ShrinkWidth,
    defaultRegisterAction: null,
  },
  GrowWidthSC: {
    defaultAction: PlasmyrAction.GrowWidth,
    defaultRegisterAction: null,
  },
  IncreaseSC: {
    defaultAction: PlasmyrAction.Increase,
    defaultRegisterAction: PlasmyrAction.FocusNext,
  },
  DecreaseSC: {
    defaultAction: PlasmyrAction.Decrease,
    defaultRegisterAction: PlasmyrAction.FocusPrev,
  },
  ToggleFloatSC: {
    defaultAction: PlasmyrAction.ToggleFloat,
    defaultRegisterAction: null,
  },
  ToggleFloatAllSC: {
    defaultAction: PlasmyrAction.ToggleFloatAll,
    defaultRegisterAction: null,
  },
  ToggleFillSC: {
    defaultAction: PlasmyrAction.ToggleFill,
    defaultRegisterAction: null,
  },
  NextLayoutSC: {
    defaultAction: PlasmyrAction.NextLayout,
    defaultRegisterAction: null,
  },
  PreviousLayoutSC: {
    defaultAction: PlasmyrAction.PreviousLayout,
    defaultRegisterAction: null,
  },
  LayoutChooserSC: {
    defaultAction: PlasmyrAction.LayoutChooser,
    defaultRegisterAction: null,
  },
  RotateSC: {
    defaultAction: PlasmyrAction.Rotate,
    defaultRegisterAction: PlasmyrAction.RotatePart,
  },
  RotatePartSC: {
    defaultAction: PlasmyrAction.RotatePart,
    defaultRegisterAction: PlasmyrAction.Rotate,
  },
  IncreaseSplitRatioSC: {
    defaultAction: PlasmyrAction.IncreaseSplitRatio,
    defaultRegisterAction: null,
  },
  DecreaseSplitRatioSC: {
    defaultAction: PlasmyrAction.DecreaseSplitRatio,
    defaultRegisterAction: null,
  },
  PreselectLeftSC: {
    defaultAction: PlasmyrAction.PreselectLeft,
    defaultRegisterAction: null,
  },
  PreselectRightSC: {
    defaultAction: PlasmyrAction.PreselectRight,
    defaultRegisterAction: null,
  },
  PreselectUpSC: {
    defaultAction: PlasmyrAction.PreselectUp,
    defaultRegisterAction: null,
  },
  PreselectDownSC: {
    defaultAction: PlasmyrAction.PreselectDown,
    defaultRegisterAction: null,
  },
  PreselectClearSC: {
    defaultAction: PlasmyrAction.PreselectClear,
    defaultRegisterAction: null,
  },
  SwapSplitSC: {
    defaultAction: PlasmyrAction.SwapSplit,
    defaultRegisterAction: null,
  },
  MoveToRootSC: {
    defaultAction: PlasmyrAction.MoveToRoot,
    defaultRegisterAction: null,
  },
  TogglePseudotileSC: {
    defaultAction: PlasmyrAction.TogglePseudotile,
    defaultRegisterAction: null,
  },
  SetMasterSC: {
    defaultAction: PlasmyrAction.SetMaster,
    defaultRegisterAction: null,
  },
  RaiseSurfaceCapacitySC: {
    defaultAction: PlasmyrAction.RaiseSurfaceCapacity,
    defaultRegisterAction: PlasmyrAction.ShowCurrentCapacity,
  },
  LowerSurfaceCapacitySC: {
    defaultAction: PlasmyrAction.LowerSurfaceCapacity,
    defaultRegisterAction: PlasmyrAction.ResetSurfaceCapacity,
  },
  SetTileLayoutSC: {
    defaultAction: PlasmyrAction.SetTileLayout,
    defaultRegisterAction: null,
  },
  SetMonocleLayoutSC: {
    defaultAction: PlasmyrAction.SetMonocleLayout,
    defaultRegisterAction: null,
  },
  SetThreeColumnLayoutSC: {
    defaultAction: PlasmyrAction.SetThreeColumnLayout,
    defaultRegisterAction: null,
  },
  SetSpreadLayoutSC: {
    defaultAction: PlasmyrAction.SetSpreadLayout,
    defaultRegisterAction: null,
  },
  SetStairLayoutSC: {
    defaultAction: PlasmyrAction.SetStairLayout,
    defaultRegisterAction: null,
  },
  SetFloatingLayoutSC: {
    defaultAction: PlasmyrAction.SetFloatingLayout,
    defaultRegisterAction: null,
  },
  SetQuarterLayoutSC: {
    defaultAction: PlasmyrAction.SetQuarterLayout,
    defaultRegisterAction: null,
  },
  SetStackedLayoutSC: {
    defaultAction: PlasmyrAction.SetStackedLayout,
    defaultRegisterAction: null,
  },
  SetColumnsLayoutSC: {
    defaultAction: PlasmyrAction.SetColumnsLayout,
    defaultRegisterAction: null,
  },
  SetSpiralLayoutSC: {
    defaultAction: PlasmyrAction.SetSpiralLayout,
    defaultRegisterAction: null,
  },
  SetBinaryTreeLayoutSC: {
    defaultAction: PlasmyrAction.SetBinaryTreeLayout,
    defaultRegisterAction: null,
  },
  SetCascadeLayoutSC: {
    defaultAction: PlasmyrAction.SetCascadeLayout,
    defaultRegisterAction: null,
  },
  SetScrollingLayoutSC: {
    defaultAction: PlasmyrAction.SetScrollingLayout,
    defaultRegisterAction: null,
  },
  ScrollingSwapColumnLeftSC: {
    defaultAction: PlasmyrAction.ScrollingSwapColumnLeft,
    defaultRegisterAction: null,
  },
  ScrollingSwapColumnRightSC: {
    defaultAction: PlasmyrAction.ScrollingSwapColumnRight,
    defaultRegisterAction: null,
  },
  ScrollingFitActiveSC: {
    defaultAction: PlasmyrAction.ScrollingFitActive,
    defaultRegisterAction: null,
  },
  ScrollingFitVisibleSC: {
    defaultAction: PlasmyrAction.ScrollingFitVisible,
    defaultRegisterAction: null,
  },
  ScrollingFitAllSC: {
    defaultAction: PlasmyrAction.ScrollingFitAll,
    defaultRegisterAction: null,
  },
  ScrollingPromoteSC: {
    defaultAction: PlasmyrAction.ScrollingPromote,
    defaultRegisterAction: null,
  },
  ScrollingConsumeOrExpelLeftSC: {
    defaultAction: PlasmyrAction.ScrollingConsumeOrExpelLeft,
    defaultRegisterAction: null,
  },
  ScrollingConsumeOrExpelRightSC: {
    defaultAction: PlasmyrAction.ScrollingConsumeOrExpelRight,
    defaultRegisterAction: null,
  },
  ScrollingCenterColumnSC: {
    defaultAction: PlasmyrAction.ScrollingCenterColumn,
    defaultRegisterAction: null,
  },
} as const;
type ShortcutName = keyof typeof Shortcuts;

abstract class ShortcutBase {
  public action!: PlasmyrAction | null;
  public registerAction!: PlasmyrAction | null;

  public resolve(isRegister: boolean): PlasmyrAction | null {
    if (isRegister && this.registerAction !== null) return this.registerAction;
    return this.action;
  }
}

class Shortcut extends ShortcutBase {
  public name: ShortcutName;
  public hdl: ShortcutHandler;
  public defaultAction: PlasmyrAction;
  public defaultRegisterAction: PlasmyrAction | null;

  constructor(entry: IShortcutEntry) {
    super();
    const defaults = Shortcuts[entry.name];
    this.name = entry.name;
    this.hdl = entry.hdl;
    this.defaultAction = defaults.defaultAction;
    this.defaultRegisterAction = defaults.defaultRegisterAction;
    this.action = defaults.defaultAction;
    this.registerAction = defaults.defaultRegisterAction;
  }
}

type ShortcutSequenceState = "timeIsUp" | "finish" | "inProcess" | "failed";
class ShortcutSequence extends ShortcutBase {
  public get state() {
    if (
      this._state === "inProcess" &&
      getTime() - this.timeout > this._beginTime
    )
      this._state = "timeIsUp";
    return this._state;
  }
  public set state(s: ShortcutSequenceState) {
    this._state = s;
  }
  public sequence: ShortcutName[];
  public timeout: number;
  private _currentIndex: number;
  private _beginTime: number;
  private _state: ShortcutSequenceState;

  constructor(shortcutConf: IShortcutConfEntry) {
    super();
    this.sequence = shortcutConf.shortcuts;
    this.action = shortcutConf.mainAction ?? null;
    this.registerAction = shortcutConf.registerAction ?? null;
    this._currentIndex = 0;
    this.timeout =
      shortcutConf.sequenceTime !== null
        ? shortcutConf.sequenceTime
        : CONFIG.shortcutSequenceTime;
    this._beginTime = getTime();
    this._state = "inProcess";
  }
  public next(shortcut: Shortcut): ShortcutSequenceState {
    if (this.state !== "inProcess") return this.state;
    this._currentIndex++;
    this._beginTime = getTime();
    if (shortcut.name === this.sequence[this._currentIndex]) {
      if (this._currentIndex === this.sequence.length - 1) {
        this.state = "finish";
      } else {
        this.state = "inProcess";
      }
    } else {
      this.state = "failed";
    }
    return this.state;
  }
}
