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

        name: "PlasmyrFocusNext";
        text: "Plasmyr: Focus Next";
        sequence: "Meta+.";
    }
    ShortcutHandler {
        id: focusPrev;

        name: "PlasmyrFocusPrev";
        text: "Plasmyr: Focus Previous";
        sequence: "Meta+,";
    }
    ShortcutHandler {
        id: focusLeft;

        name: "PlasmyrFocusLeft";
        text: "Plasmyr: Focus Left";
        sequence: "Meta+H";
    }
    ShortcutHandler {
        id: focusRight;

        name: "PlasmyrFocusRight";
        text: "Plasmyr: Focus Right";
        sequence: "Meta+L";
    }
    ShortcutHandler {
        id: toggleDock;

        name: "PlasmyrtoggleDock";
        text: "Plasmyr: Toggle Dock";
        sequence: "";
    }
    ShortcutHandler {
        id: focusDown;

        name: "PlasmyrFocusDown";
        text: "Plasmyr: Focus Down";
        sequence: "Meta+J";
    }
    ShortcutHandler {
        id: focusUp;

        name: "PlasmyrFocusUp";
        text: "Plasmyr: Focus Up";
        sequence: "Meta+K";
    }
    ShortcutHandler {
        id: shiftDown;

        name: "PlasmyrShiftDown";
        text: "Plasmyr: Move Down/Next";
        sequence: "Meta+Shift+J";
    }
    ShortcutHandler {
        id: shiftUp;

        name: "PlasmyrShiftUp";
        text: "Plasmyr: Move Up/Prev";
        sequence: "Meta+Shift+K";
    }
    ShortcutHandler {
        id: shiftLeft;

        name: "PlasmyrShiftLeft";
        text: "Plasmyr: Move Left";
        sequence: "Meta+Shift+H";
    }
    ShortcutHandler {
        id: shiftRight;

        name: "PlasmyrShiftRight";
        text: "Plasmyr: Move Right";
        sequence: "Meta+Shift+L";
    }
    ShortcutHandler {
        id: growHeight;

        name: "PlasmyrGrowHeight";
        text: "Plasmyr: Grow Height";
        sequence: "Meta+Ctrl+J";
    }
    ShortcutHandler {
        id: shrinkHeight;

        name: "PlasmyrShrinkHeight";
        text: "Plasmyr: Shrink Height";
        sequence: "Meta+Ctrl+K";
    }
    ShortcutHandler {
        id: shrinkWidth;

        name: "PlasmyrShrinkWidth";
        text: "Plasmyr: Shrink Width";
        sequence: "Meta+Ctrl+H";
    }
    ShortcutHandler {
        id: growWidth;

        name: "PlasmyrgrowWidth";
        text: "Plasmyr: Grow Width";
        sequence: "Meta+Ctrl+L";
    }
    ShortcutHandler {
        id: increase;

        name: "PlasmyrIncrease";
        text: "Plasmyr: Increase";
        sequence: "Meta+I";
    }
    ShortcutHandler {
        id: decrease;

        name: "PlasmyrDecrease";
        text: "Plasmyr: Decrease";
        sequence: "Meta+D";
    }
    ShortcutHandler {
        id: toggleFloat;

        name: "PlasmyrToggleFloat";
        text: "Plasmyr: Toggle Float";
        sequence: "Meta+F";
    }
    ShortcutHandler {
        id: floatAll;

        name: "PlasmyrFloatAll";
        text: "Plasmyr: Toggle Float All";
        sequence: "Meta+Shift+F";
    }
    ShortcutHandler {
        id: toggleFill;

        name: "PlasmyrToggleFill";
        text: "Plasmyr: Toggle Fill";
        sequence: "";
    }
    ShortcutHandler {
        id: nextLayout;

        name: "PlasmyrNextLayout";
        text: "Plasmyr: Next Layout";
        sequence: "Meta+\\";
    }
    ShortcutHandler {
        id: previousLayout;

        name: "PlasmyrPreviousLayout";
        text: "Plasmyr: Previous Layout";
        sequence: "Meta+|";
    }
    ShortcutHandler {
        id: layoutChooser;

        name: "PlasmyrLayoutChooser";
        text: "Plasmyr: Layout Chooser";
        sequence: "";
    }
    ShortcutHandler {
        id: rotate;

        name: "PlasmyrRotate";
        text: "Plasmyr: Rotate";
        sequence: "Meta+R";
    }
    ShortcutHandler {
        id: rotatePart;

        name: "PlasmyrRotatePart";
        text: "Plasmyr: Rotate Part";
        sequence: "Meta+Shift+R";
    }
    ShortcutHandler {
        id: increaseSplitRatio;

        name: "PlasmyrIncreaseSplitRatio";
        text: "Plasmyr: BTree: Increase Split Ratio";
        sequence: "";
    }
    ShortcutHandler {
        id: decreaseSplitRatio;

        name: "PlasmyrDecreaseSplitRatio";
        text: "Plasmyr: BTree: Decrease Split Ratio";
        sequence: "";
    }
    ShortcutHandler {
        id: preselectLeft;

        name: "PlasmyrPreselectLeft";
        text: "Plasmyr: BTree: Preselect Left";
        sequence: "";
    }
    ShortcutHandler {
        id: preselectRight;

        name: "PlasmyrPreselectRight";
        text: "Plasmyr: BTree: Preselect Right";
        sequence: "";
    }
    ShortcutHandler {
        id: preselectUp;

        name: "PlasmyrPreselectUp";
        text: "Plasmyr: BTree: Preselect Up";
        sequence: "";
    }
    ShortcutHandler {
        id: preselectDown;

        name: "PlasmyrPreselectDown";
        text: "Plasmyr: BTree: Preselect Down";
        sequence: "";
    }
    ShortcutHandler {
        id: preselectClear;

        name: "PlasmyrPreselectClear";
        text: "Plasmyr: BTree: Clear Preselection";
        sequence: "";
    }
    ShortcutHandler {
        id: swapSplit;

        name: "PlasmyrSwapSplit";
        text: "Plasmyr: BTree: Swap Split";
        sequence: "";
    }
    ShortcutHandler {
        id: moveToRoot;

        name: "PlasmyrMoveToRoot";
        text: "Plasmyr: BTree: Move To Root";
        sequence: "";
    }
    ShortcutHandler {
        id: togglePseudotile;

        name: "PlasmyrTogglePseudotile";
        text: "Plasmyr: BTree: Toggle Pseudotile";
        sequence: "";
    }
    ShortcutHandler {
        id: setMaster;

        name: "PlasmyrSetMaster";
        text: "Plasmyr: Set master";
        sequence: "Meta+Return";
    }
    ShortcutHandler {
        id: raiseSurfaceCapacity;

        name: "PlasmyrRaiseSurfaceCapacity";
        text: "Plasmyr: Raise Surface Capacity";
        sequence: "";
    }
    ShortcutHandler {
        id: lowerSurfaceCapacity;

        name: "PlasmyrLowerSurfaceCapacity";
        text: "Plasmyr: Lower Surface Capacity";
        sequence: "";
    }
    ShortcutHandler {
        id: alterRegister;

        name: "PlasmyrMeta";
        text: "Plasmyr: Alter Register";
        sequence: "";
    }
    ShortcutHandler {
        id: tileLayout;

        name: "PlasmyrTileLayout";
        text: "Plasmyr: Select Layout - Tile";
        sequence: "Meta+T";
    }
    ShortcutHandler {
        id: monocleLayout;

        name: "PlasmyrMonocleLayout";
        text: "Plasmyr: Select Layout - Monocle";
        sequence: "Meta+M";
    }
    ShortcutHandler {
        id: treeColumnLayout;

        name: "PlasmyrTreeColumnLayout";
        text: "Plasmyr: Select Layout -  Three Column";
        sequence: "";
    }
    ShortcutHandler {
        id: spreadLayout;

        name: "PlasmyrSpreadLayout";
        text: "Plasmyr: Select Layout - Spread";
        sequence: "";
    }
    ShortcutHandler {
        id: stairLayout;

        name: "PlasmyrStairLayout";
        text: "Plasmyr: Select Layout - Stair";
        sequence: "";
    }
    ShortcutHandler {
        id: floatingLayout;

        name: "PlasmyrFloatingLayout";
        text: "Plasmyr: Select Layout - Floating";
        sequence: "";
    }
    ShortcutHandler {
        id: quarterLayout;

        name: "PlasmyrQuarterLayout";
        text: "Plasmyr: Select Layout - Quarter";
        sequence: "";
    }
    ShortcutHandler {
        id: stackedLayout;

        name: "PlasmyrStackedLayout";
        text: "Plasmyr: Select Layout - Stacked";
        sequence: "";
    }
    ShortcutHandler {
        id: bTreeLayout;

        name: "PlasmyrBTreeLayout";
        text: "Plasmyr: Select Layout - BTree";
        sequence: "";
    }
    ShortcutHandler {
        id: spiralLayout;

        name: "PlasmyrSpiralLayout";
        text: "Plasmyr: Select Layout - Spiral";
        sequence: "";
    }
    ShortcutHandler {
        id: columnsLayout;

        name: "PlasmyrColumnsLayout";
        text: "Plasmyr: Select Layout - Columns";
        sequence: "";
    }
    ShortcutHandler {
        id: cascadeLayout;

        name: "PlasmyrCascadeLayout";
        text: "Plasmyr: Select Layout - Cascade";
        sequence: "";
    }
    ShortcutHandler {
        id: scrollingLayout;

        name: "PlasmyrScrollingLayout";
        text: "Plasmyr: Select Layout - Scrolling";
        sequence: "";
    }
    ShortcutHandler {
        id: scrollingSwapColumnLeft;

        name: "PlasmyrScrollingSwapColumnLeft";
        text: "Plasmyr: Scrolling - Swap Column Left";
        sequence: "";
    }
    ShortcutHandler {
        id: scrollingSwapColumnRight;

        name: "PlasmyrScrollingSwapColumnRight";
        text: "Plasmyr: Scrolling - Swap Column Right";
        sequence: "";
    }
    ShortcutHandler {
        id: scrollingFitActive;

        name: "PlasmyrScrollingFitActive";
        text: "Plasmyr: Scrolling - Fit Active Column";
        sequence: "";
    }
    ShortcutHandler {
        id: scrollingFitVisible;

        name: "PlasmyrScrollingFitVisible";
        text: "Plasmyr: Scrolling - Fit Visible Columns";
        sequence: "";
    }
    ShortcutHandler {
        id: scrollingFitAll;

        name: "PlasmyrScrollingFitAll";
        text: "Plasmyr: Scrolling - Fit All Columns";
        sequence: "";
    }
    ShortcutHandler {
        id: scrollingPromote;

        name: "PlasmyrScrollingPromote";
        text: "Plasmyr: Scrolling - Promote Window to Column";
        sequence: "";
    }
    ShortcutHandler {
        id: scrollingConsumeOrExpelLeft;

        name: "PlasmyrScrollingConsumeOrExpelLeft";
        text: "Plasmyr: Scrolling - Consume or Expel Left";
        sequence: "";
    }
    ShortcutHandler {
        id: scrollingConsumeOrExpelRight;

        name: "PlasmyrScrollingConsumeOrExpelRight";
        text: "Plasmyr: Scrolling - Consume or Expel Right";
        sequence: "";
    }
    ShortcutHandler {
        id: scrollingCenterColumn;

        name: "PlasmyrScrollingCenterColumn";
        text: "Plasmyr: Scrolling - Center Column";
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
        { name: "ToggleFillSC", hdl: toggleFill },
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
