/*
    SPDX-FileCopyrightText: 2026 Vjatcheslav V. Kolchkov <akl334@protonmail.ch>

    SPDX-License-Identifier: MIT
*/

const Shortcuts = {
  AlterRegisterSC: {
    defaultAction: HyprkiteAction.AlterRegister,
    defaultRegisterAction: HyprkiteAction.AlterRegister,
  },
  FocusNextSC: {
    defaultAction: HyprkiteAction.FocusNext,
    defaultRegisterAction: HyprkiteAction.SwapUp,
  },
  FocusPrevSC: {
    defaultAction: HyprkiteAction.FocusPrev,
    defaultRegisterAction: HyprkiteAction.SwapDown,
  },
  FocusLeftSC: {
    defaultAction: HyprkiteAction.FocusLeft,
    defaultRegisterAction: HyprkiteAction.FocusLeft,
  },
  FocusRightSC: {
    defaultAction: HyprkiteAction.FocusRight,
    defaultRegisterAction: HyprkiteAction.FocusRight,
  },
  FocusDownSC: {
    defaultAction: HyprkiteAction.FocusDown,
    defaultRegisterAction: HyprkiteAction.FocusDown,
  },
  FocusUpSC: {
    defaultAction: HyprkiteAction.FocusUp,
    defaultRegisterAction: HyprkiteAction.FocusUp,
  },
  MoveDownSC: {
    defaultAction: HyprkiteAction.MoveDown,
    defaultRegisterAction: HyprkiteAction.SwapDown,
  },
  MoveUpSC: {
    defaultAction: HyprkiteAction.MoveUp,
    defaultRegisterAction: HyprkiteAction.SwapUp,
  },
  MoveLeftSC: {
    defaultAction: HyprkiteAction.MoveLeft,
    defaultRegisterAction: null,
  },
  MoveRightSC: {
    defaultAction: HyprkiteAction.MoveRight,
    defaultRegisterAction: null,
  },
  ToggleDockSC: {
    defaultAction: HyprkiteAction.ToggleDock,
    defaultRegisterAction: null,
  },
  GrowHeightSC: {
    defaultAction: HyprkiteAction.GrowHeight,
    defaultRegisterAction: null,
  },
  ShrinkHeightSC: {
    defaultAction: HyprkiteAction.ShrinkHeight,
    defaultRegisterAction: null,
  },
  ShrinkWidthSC: {
    defaultAction: HyprkiteAction.ShrinkWidth,
    defaultRegisterAction: null,
  },
  GrowWidthSC: {
    defaultAction: HyprkiteAction.GrowWidth,
    defaultRegisterAction: null,
  },
  IncreaseSC: {
    defaultAction: HyprkiteAction.Increase,
    defaultRegisterAction: HyprkiteAction.FocusNext,
  },
  DecreaseSC: {
    defaultAction: HyprkiteAction.Decrease,
    defaultRegisterAction: HyprkiteAction.FocusPrev,
  },
  ToggleFloatSC: {
    defaultAction: HyprkiteAction.ToggleFloat,
    defaultRegisterAction: null,
  },
  ToggleFloatAllSC: {
    defaultAction: HyprkiteAction.ToggleFloatAll,
    defaultRegisterAction: null,
  },
  NextLayoutSC: {
    defaultAction: HyprkiteAction.NextLayout,
    defaultRegisterAction: null,
  },
  PreviousLayoutSC: {
    defaultAction: HyprkiteAction.PreviousLayout,
    defaultRegisterAction: null,
  },
  LayoutChooserSC: {
    defaultAction: HyprkiteAction.LayoutChooser,
    defaultRegisterAction: null,
  },
  RotateSC: {
    defaultAction: HyprkiteAction.Rotate,
    defaultRegisterAction: HyprkiteAction.RotatePart,
  },
  RotatePartSC: {
    defaultAction: HyprkiteAction.RotatePart,
    defaultRegisterAction: HyprkiteAction.Rotate,
  },
  IncreaseSplitRatioSC: {
    defaultAction: HyprkiteAction.IncreaseSplitRatio,
    defaultRegisterAction: null,
  },
  DecreaseSplitRatioSC: {
    defaultAction: HyprkiteAction.DecreaseSplitRatio,
    defaultRegisterAction: null,
  },
  PreselectLeftSC: {
    defaultAction: HyprkiteAction.PreselectLeft,
    defaultRegisterAction: null,
  },
  PreselectRightSC: {
    defaultAction: HyprkiteAction.PreselectRight,
    defaultRegisterAction: null,
  },
  PreselectUpSC: {
    defaultAction: HyprkiteAction.PreselectUp,
    defaultRegisterAction: null,
  },
  PreselectDownSC: {
    defaultAction: HyprkiteAction.PreselectDown,
    defaultRegisterAction: null,
  },
  PreselectClearSC: {
    defaultAction: HyprkiteAction.PreselectClear,
    defaultRegisterAction: null,
  },
  SwapSplitSC: {
    defaultAction: HyprkiteAction.SwapSplit,
    defaultRegisterAction: null,
  },
  MoveToRootSC: {
    defaultAction: HyprkiteAction.MoveToRoot,
    defaultRegisterAction: null,
  },
  TogglePseudotileSC: {
    defaultAction: HyprkiteAction.TogglePseudotile,
    defaultRegisterAction: null,
  },
  SetMasterSC: {
    defaultAction: HyprkiteAction.SetMaster,
    defaultRegisterAction: null,
  },
  RaiseSurfaceCapacitySC: {
    defaultAction: HyprkiteAction.RaiseSurfaceCapacity,
    defaultRegisterAction: HyprkiteAction.ShowCurrentCapacity,
  },
  LowerSurfaceCapacitySC: {
    defaultAction: HyprkiteAction.LowerSurfaceCapacity,
    defaultRegisterAction: HyprkiteAction.ResetSurfaceCapacity,
  },
  SetTileLayoutSC: {
    defaultAction: HyprkiteAction.SetTileLayout,
    defaultRegisterAction: null,
  },
  SetMonocleLayoutSC: {
    defaultAction: HyprkiteAction.SetMonocleLayout,
    defaultRegisterAction: null,
  },
  SetThreeColumnLayoutSC: {
    defaultAction: HyprkiteAction.SetThreeColumnLayout,
    defaultRegisterAction: null,
  },
  SetSpreadLayoutSC: {
    defaultAction: HyprkiteAction.SetSpreadLayout,
    defaultRegisterAction: null,
  },
  SetStairLayoutSC: {
    defaultAction: HyprkiteAction.SetStairLayout,
    defaultRegisterAction: null,
  },
  SetFloatingLayoutSC: {
    defaultAction: HyprkiteAction.SetFloatingLayout,
    defaultRegisterAction: null,
  },
  SetQuarterLayoutSC: {
    defaultAction: HyprkiteAction.SetQuarterLayout,
    defaultRegisterAction: null,
  },
  SetStackedLayoutSC: {
    defaultAction: HyprkiteAction.SetStackedLayout,
    defaultRegisterAction: null,
  },
  SetColumnsLayoutSC: {
    defaultAction: HyprkiteAction.SetColumnsLayout,
    defaultRegisterAction: null,
  },
  SetSpiralLayoutSC: {
    defaultAction: HyprkiteAction.SetSpiralLayout,
    defaultRegisterAction: null,
  },
  SetBinaryTreeLayoutSC: {
    defaultAction: HyprkiteAction.SetBinaryTreeLayout,
    defaultRegisterAction: null,
  },
  SetCascadeLayoutSC: {
    defaultAction: HyprkiteAction.SetCascadeLayout,
    defaultRegisterAction: null,
  },
  SetScrollingLayoutSC: {
    defaultAction: HyprkiteAction.SetScrollingLayout,
    defaultRegisterAction: null,
  },
  ScrollingSwapColumnLeftSC: {
    defaultAction: HyprkiteAction.ScrollingSwapColumnLeft,
    defaultRegisterAction: null,
  },
  ScrollingSwapColumnRightSC: {
    defaultAction: HyprkiteAction.ScrollingSwapColumnRight,
    defaultRegisterAction: null,
  },
  ScrollingFitActiveSC: {
    defaultAction: HyprkiteAction.ScrollingFitActive,
    defaultRegisterAction: null,
  },
  ScrollingFitVisibleSC: {
    defaultAction: HyprkiteAction.ScrollingFitVisible,
    defaultRegisterAction: null,
  },
  ScrollingFitAllSC: {
    defaultAction: HyprkiteAction.ScrollingFitAll,
    defaultRegisterAction: null,
  },
  ScrollingPromoteSC: {
    defaultAction: HyprkiteAction.ScrollingPromote,
    defaultRegisterAction: null,
  },
  ScrollingConsumeOrExpelLeftSC: {
    defaultAction: HyprkiteAction.ScrollingConsumeOrExpelLeft,
    defaultRegisterAction: null,
  },
  ScrollingConsumeOrExpelRightSC: {
    defaultAction: HyprkiteAction.ScrollingConsumeOrExpelRight,
    defaultRegisterAction: null,
  },
  ScrollingCenterColumnSC: {
    defaultAction: HyprkiteAction.ScrollingCenterColumn,
    defaultRegisterAction: null,
  },
} as const;
type ShortcutName = keyof typeof Shortcuts;

abstract class ShortcutBase {
  public action!: HyprkiteAction | null;
  public registerAction!: HyprkiteAction | null;

  public resolve(isRegister: boolean): HyprkiteAction | null {
    if (isRegister && this.registerAction !== null) return this.registerAction;
    return this.action;
  }
}

class Shortcut extends ShortcutBase {
  public name: ShortcutName;
  public hdl: ShortcutHandler;
  public defaultAction: HyprkiteAction;
  public defaultRegisterAction: HyprkiteAction | null;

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
