/*
    SPDX-FileCopyrightText: 2018 Eon S. Jeon <esjeon@hyunmu.am>
    SPDX-FileCopyrightText: 2024 Vjatcheslav V. Kolchkov <akl334@protonmail.ch>

    SPDX-License-Identifier: MIT
*/


import QtQuick;
import org.kde.kwin;

Item {
    id: shortcuts;

    ShortcutHandler {
        id: focusNext;

        name: "HyprkiteFocusNext";
        text: "Hyprkite: Focus Next";
        sequence: "Meta+.";
    }
    ShortcutHandler {
        id: focusPrev;

        name: "HyprkiteFocusPrev";
        text: "Hyprkite: Focus Previous";
        sequence: "Meta+,";
    }
    ShortcutHandler {
        id: focusLeft;

        name: "HyprkiteFocusLeft";
        text: "Hyprkite: Focus Left";
        sequence: "Meta+H";
    }
    ShortcutHandler {
        id: focusRight;

        name: "HyprkiteFocusRight";
        text: "Hyprkite: Focus Right";
        sequence: "Meta+L";
    }
    ShortcutHandler {
        id: toggleDock;

        name: "HyprkitetoggleDock";
        text: "Hyprkite: Toggle Dock";
        sequence: "";
    }
    ShortcutHandler {
        id: focusDown;

        name: "HyprkiteFocusDown";
        text: "Hyprkite: Focus Down";
        sequence: "Meta+J";
    }
    ShortcutHandler {
        id: focusUp;

        name: "HyprkiteFocusUp";
        text: "Hyprkite: Focus Up";
        sequence: "Meta+K";
    }
    ShortcutHandler {
        id: shiftDown;

        name: "HyprkiteShiftDown";
        text: "Hyprkite: Move Down/Next";
        sequence: "Meta+Shift+J";
    }
    ShortcutHandler {
        id: shiftUp;

        name: "HyprkiteShiftUp";
        text: "Hyprkite: Move Up/Prev";
        sequence: "Meta+Shift+K";
    }
    ShortcutHandler {
        id: shiftLeft;

        name: "HyprkiteShiftLeft";
        text: "Hyprkite: Move Left";
        sequence: "Meta+Shift+H";
    }
    ShortcutHandler {
        id: shiftRight;

        name: "HyprkiteShiftRight";
        text: "Hyprkite: Move Right";
        sequence: "Meta+Shift+L";
    }
    ShortcutHandler {
        id: growHeight;

        name: "HyprkiteGrowHeight";
        text: "Hyprkite: Grow Height";
        sequence: "Meta+Ctrl+J";
    }
    ShortcutHandler {
        id: shrinkHeight;

        name: "HyprkiteShrinkHeight";
        text: "Hyprkite: Shrink Height";
        sequence: "Meta+Ctrl+K";
    }
    ShortcutHandler {
        id: shrinkWidth;

        name: "HyprkiteShrinkWidth";
        text: "Hyprkite: Shrink Width";
        sequence: "Meta+Ctrl+H";
    }
    ShortcutHandler {
        id: growWidth;

        name: "HyprkitegrowWidth";
        text: "Hyprkite: Grow Width";
        sequence: "Meta+Ctrl+L";
    }
    ShortcutHandler {
        id: increase;

        name: "HyprkiteIncrease";
        text: "Hyprkite: Increase";
        sequence: "Meta+I";
    }
    ShortcutHandler {
        id: decrease;

        name: "HyprkiteDecrease";
        text: "Hyprkite: Decrease";
        sequence: "Meta+D";
    }
    ShortcutHandler {
        id: toggleFloat;

        name: "HyprkiteToggleFloat";
        text: "Hyprkite: Toggle Float";
        sequence: "Meta+F";
    }
    ShortcutHandler {
        id: floatAll;

        name: "HyprkiteFloatAll";
        text: "Hyprkite: Toggle Float All";
        sequence: "Meta+Shift+F";
    }
    ShortcutHandler {
        id: nextLayout;

        name: "HyprkiteNextLayout";
        text: "Hyprkite: Next Layout";
        sequence: "Meta+\\";
    }
    ShortcutHandler {
        id: previousLayout;

        name: "HyprkitePreviousLayout";
        text: "Hyprkite: Previous Layout";
        sequence: "Meta+|";
    }
    ShortcutHandler {
        id: layoutChooser;

        name: "HyprkiteLayoutChooser";
        text: "Hyprkite: Layout Chooser";
        sequence: "";
    }
    ShortcutHandler {
        id: rotate;

        name: "HyprkiteRotate";
        text: "Hyprkite: Rotate";
        sequence: "Meta+R";
    }
    ShortcutHandler {
        id: rotatePart;

        name: "HyprkiteRotatePart";
        text: "Hyprkite: Rotate Part";
        sequence: "Meta+Shift+R";
    }
    ShortcutHandler {
        id: increaseSplitRatio;

        name: "HyprkiteIncreaseSplitRatio";
        text: "Hyprkite: BTree: Increase Split Ratio";
        sequence: "";
    }
    ShortcutHandler {
        id: decreaseSplitRatio;

        name: "HyprkiteDecreaseSplitRatio";
        text: "Hyprkite: BTree: Decrease Split Ratio";
        sequence: "";
    }
    ShortcutHandler {
        id: preselectLeft;

        name: "HyprkitePreselectLeft";
        text: "Hyprkite: BTree: Preselect Left";
        sequence: "";
    }
    ShortcutHandler {
        id: preselectRight;

        name: "HyprkitePreselectRight";
        text: "Hyprkite: BTree: Preselect Right";
        sequence: "";
    }
    ShortcutHandler {
        id: preselectUp;

        name: "HyprkitePreselectUp";
        text: "Hyprkite: BTree: Preselect Up";
        sequence: "";
    }
    ShortcutHandler {
        id: preselectDown;

        name: "HyprkitePreselectDown";
        text: "Hyprkite: BTree: Preselect Down";
        sequence: "";
    }
    ShortcutHandler {
        id: preselectClear;

        name: "HyprkitePreselectClear";
        text: "Hyprkite: BTree: Clear Preselection";
        sequence: "";
    }
    ShortcutHandler {
        id: swapSplit;

        name: "HyprkiteSwapSplit";
        text: "Hyprkite: BTree: Swap Split";
        sequence: "";
    }
    ShortcutHandler {
        id: moveToRoot;

        name: "HyprkiteMoveToRoot";
        text: "Hyprkite: BTree: Move To Root";
        sequence: "";
    }
    ShortcutHandler {
        id: togglePseudotile;

        name: "HyprkiteTogglePseudotile";
        text: "Hyprkite: BTree: Toggle Pseudotile";
        sequence: "";
    }
    ShortcutHandler {
        id: setMaster;

        name: "HyprkiteSetMaster";
        text: "Hyprkite: Set master";
        sequence: "Meta+Return";
    }
    ShortcutHandler {
        id: raiseSurfaceCapacity;

        name: "HyprkiteRaiseSurfaceCapacity";
        text: "Hyprkite: Raise Surface Capacity";
        sequence: "";
    }
    ShortcutHandler {
        id: lowerSurfaceCapacity;

        name: "HyprkiteLowerSurfaceCapacity";
        text: "Hyprkite: Lower Surface Capacity";
        sequence: "";
    }
    ShortcutHandler {
        id: alterRegister;

        name: "HyprkiteMeta";
        text: "Hyprkite: Alter Register";
        sequence: "";
    }
    ShortcutHandler {
        id: tileLayout;

        name: "HyprkiteTileLayout";
        text: "Hyprkite: Select Layout - Tile";
        sequence: "Meta+T";
    }
    ShortcutHandler {
        id: monocleLayout;

        name: "HyprkiteMonocleLayout";
        text: "Hyprkite: Select Layout - Monocle";
        sequence: "Meta+M";
    }
    ShortcutHandler {
        id: treeColumnLayout;

        name: "HyprkiteTreeColumnLayout";
        text: "Hyprkite: Select Layout -  Three Column";
        sequence: "";
    }
    ShortcutHandler {
        id: spreadLayout;

        name: "HyprkiteSpreadLayout";
        text: "Hyprkite: Select Layout - Spread";
        sequence: "";
    }
    ShortcutHandler {
        id: stairLayout;

        name: "HyprkiteStairLayout";
        text: "Hyprkite: Select Layout - Stair";
        sequence: "";
    }
    ShortcutHandler {
        id: floatingLayout;

        name: "HyprkiteFloatingLayout";
        text: "Hyprkite: Select Layout - Floating";
        sequence: "";
    }
    ShortcutHandler {
        id: quarterLayout;

        name: "HyprkiteQuarterLayout";
        text: "Hyprkite: Select Layout - Quarter";
        sequence: "";
    }
    ShortcutHandler {
        id: stackedLayout;

        name: "HyprkiteStackedLayout";
        text: "Hyprkite: Select Layout - Stacked";
        sequence: "";
    }
    ShortcutHandler {
        id: bTreeLayout;

        name: "HyprkiteBTreeLayout";
        text: "Hyprkite: Select Layout - BTree";
        sequence: "";
    }
    ShortcutHandler {
        id: spiralLayout;

        name: "HyprkiteSpiralLayout";
        text: "Hyprkite: Select Layout - Spiral";
        sequence: "";
    }
    ShortcutHandler {
        id: columnsLayout;

        name: "HyprkiteColumnsLayout";
        text: "Hyprkite: Select Layout - Columns";
        sequence: "";
    }
    ShortcutHandler {
        id: cascadeLayout;

        name: "HyprkiteCascadeLayout";
        text: "Hyprkite: Select Layout - Cascade";
        sequence: "";
    }
    ShortcutHandler {
        id: scrollingLayout;

        name: "HyprkiteScrollingLayout";
        text: "Hyprkite: Select Layout - Scrolling";
        sequence: "";
    }
    ShortcutHandler {
        id: scrollingSwapColumnLeft;

        name: "HyprkiteScrollingSwapColumnLeft";
        text: "Hyprkite: Scrolling - Swap Column Left";
        sequence: "";
    }
    ShortcutHandler {
        id: scrollingSwapColumnRight;

        name: "HyprkiteScrollingSwapColumnRight";
        text: "Hyprkite: Scrolling - Swap Column Right";
        sequence: "";
    }
    ShortcutHandler {
        id: scrollingFitActive;

        name: "HyprkiteScrollingFitActive";
        text: "Hyprkite: Scrolling - Fit Active Column";
        sequence: "";
    }
    ShortcutHandler {
        id: scrollingFitVisible;

        name: "HyprkiteScrollingFitVisible";
        text: "Hyprkite: Scrolling - Fit Visible Columns";
        sequence: "";
    }
    ShortcutHandler {
        id: scrollingFitAll;

        name: "HyprkiteScrollingFitAll";
        text: "Hyprkite: Scrolling - Fit All Columns";
        sequence: "";
    }
    ShortcutHandler {
        id: scrollingPromote;

        name: "HyprkiteScrollingPromote";
        text: "Hyprkite: Scrolling - Promote Window to Column";
        sequence: "";
    }
    ShortcutHandler {
        id: scrollingConsumeOrExpelLeft;

        name: "HyprkiteScrollingConsumeOrExpelLeft";
        text: "Hyprkite: Scrolling - Consume or Expel Left";
        sequence: "";
    }
    ShortcutHandler {
        id: scrollingConsumeOrExpelRight;

        name: "HyprkiteScrollingConsumeOrExpelRight";
        text: "Hyprkite: Scrolling - Consume or Expel Right";
        sequence: "";
    }
    ShortcutHandler {
        id: scrollingCenterColumn;

        name: "HyprkiteScrollingCenterColumn";
        text: "Hyprkite: Scrolling - Center Column";
        sequence: "";
    }

    property var shortcutList: [
        { name: "FocusNextSC", hdl: focusNext },
        { name: "FocusPrevSC", hdl: focusPrev },
        { name: "FocusLeftSC", hdl: focusLeft },
        { name: "FocusRightSC", hdl: focusRight },
        { name: "ToggleDockSC", hdl: toggleDock },
        { name: "FocusDownSC", hdl: focusDown },
        { name: "FocusUpSC", hdl: focusUp },
        { name: "MoveDownSC", hdl: shiftDown },
        { name: "MoveUpSC", hdl: shiftUp },
        { name: "MoveLeftSC", hdl: shiftLeft },
        { name: "MoveRightSC", hdl: shiftRight },
        { name: "GrowHeightSC", hdl: growHeight },
        { name: "ShrinkHeightSC", hdl: shrinkHeight },
        { name: "ShrinkWidthSC", hdl: shrinkWidth },
        { name: "GrowWidthSC", hdl: growWidth },
        { name: "IncreaseSC", hdl: increase },
        { name: "DecreaseSC", hdl: decrease },
        { name: "ToggleFloatSC", hdl: toggleFloat },
        { name: "ToggleFloatAllSC", hdl: floatAll },
        { name: "NextLayoutSC", hdl: nextLayout },
        { name: "PreviousLayoutSC", hdl: previousLayout },
        { name: "LayoutChooserSC", hdl: layoutChooser },
        { name: "RotateSC", hdl: rotate },
        { name: "RotatePartSC", hdl: rotatePart },
        { name: "IncreaseSplitRatioSC", hdl: increaseSplitRatio },
        { name: "DecreaseSplitRatioSC", hdl: decreaseSplitRatio },
        { name: "PreselectLeftSC", hdl: preselectLeft },
        { name: "PreselectRightSC", hdl: preselectRight },
        { name: "PreselectUpSC", hdl: preselectUp },
        { name: "PreselectDownSC", hdl: preselectDown },
        { name: "PreselectClearSC", hdl: preselectClear },
        { name: "SwapSplitSC", hdl: swapSplit },
        { name: "MoveToRootSC", hdl: moveToRoot },
        { name: "TogglePseudotileSC", hdl: togglePseudotile },
        { name: "SetMasterSC", hdl: setMaster },
        { name: "RaiseSurfaceCapacitySC", hdl: raiseSurfaceCapacity },
        { name: "LowerSurfaceCapacitySC", hdl: lowerSurfaceCapacity },
        { name: "AlterRegisterSC", hdl: alterRegister },
        { name: "SetTileLayoutSC", hdl: tileLayout },
        { name: "SetMonocleLayoutSC", hdl: monocleLayout },
        { name: "SetThreeColumnLayoutSC", hdl: treeColumnLayout },
        { name: "SetSpreadLayoutSC", hdl: spreadLayout },
        { name: "SetStairLayoutSC", hdl: stairLayout },
        { name: "SetFloatingLayoutSC", hdl: floatingLayout },
        { name: "SetQuarterLayoutSC", hdl: quarterLayout },
        { name: "SetStackedLayoutSC", hdl: stackedLayout },
        { name: "SetColumnsLayoutSC", hdl: columnsLayout },
        { name: "SetSpiralLayoutSC", hdl: spiralLayout },
        { name: "SetBinaryTreeLayoutSC", hdl: bTreeLayout },
        { name: "SetCascadeLayoutSC", hdl: cascadeLayout },
        { name: "SetScrollingLayoutSC", hdl: scrollingLayout },
        { name: "ScrollingSwapColumnLeftSC", hdl: scrollingSwapColumnLeft },
        { name: "ScrollingSwapColumnRightSC", hdl: scrollingSwapColumnRight },
        { name: "ScrollingFitActiveSC", hdl: scrollingFitActive },
        { name: "ScrollingFitVisibleSC", hdl: scrollingFitVisible },
        { name: "ScrollingFitAllSC", hdl: scrollingFitAll },
        { name: "ScrollingPromoteSC", hdl: scrollingPromote },
        { name: "ScrollingConsumeOrExpelLeftSC", hdl: scrollingConsumeOrExpelLeft },
        { name: "ScrollingConsumeOrExpelRightSC", hdl: scrollingConsumeOrExpelRight },
        { name: "ScrollingCenterColumnSC", hdl: scrollingCenterColumn }
    ];

}
