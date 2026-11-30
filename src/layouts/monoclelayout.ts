/*
    SPDX-FileCopyrightText: 2018 Eon S. Jeon <esjeon@hyunmu.am>
    SPDX-FileCopyrightText: 2024 Vjatcheslav V. Kolchkov <akl334@protonmail.ch>

    SPDX-License-Identifier: MIT
*/

class MonocleLayout implements ILayout {
  public static readonly id = "MonocleLayout";
  public readonly description: string = "Monocle";

  public readonly classID = MonocleLayout.id;

  public apply(
    ctx: EngineContext,
    tileables: WindowClass[],
    area: Rect,
    gap: number,
  ): void {
    /* Tile all tileables */
    tileables.forEach((tile) => {
      tile.state = CONFIG.monocleMaximize
        ? WindowState.Maximized
        : WindowState.Tiled;
      tile.geometry = area;
    });

    /* KWin-specific `monocleMinimizeRest` option */
    if (
      ctx.backend === KWinDriver.backendName &&
      KWINCONFIG.monocleMinimizeRest
    ) {
      const tiles = [...tileables];
      ctx.setTimeout(() => {
        const current = ctx.currentWindow;
        if (current && current.isTiled) {
          tiles.forEach((window) => {
            if (window !== current)
              (window.window as DriverWindow).setMinimizedByScript(true);
          });
        }
      }, 50);
    }
  }

  public clone(): this {
    /* fake clone */
    return this;
  }

  public handleShortcut(ctx: EngineContext, input: HyprkiteAction): boolean {
    switch (input) {
      // case HyprkiteAction.Up:
      // case HyprkiteAction.Left:
      case HyprkiteAction.DWMLeft:
      case HyprkiteAction.FocusNext:
      case HyprkiteAction.FocusUp:
      case HyprkiteAction.FocusLeft:
        ctx.cycleFocus(-1);
        return true;
      // case HyprkiteAction.Down:
      // case HyprkiteAction.Right:
      case HyprkiteAction.DWMRight:
      case HyprkiteAction.FocusPrev:
      case HyprkiteAction.FocusDown:
      case HyprkiteAction.FocusRight:
        ctx.cycleFocus(1);
        return true;
      default:
        return false;
    }
  }

  public toString(): string {
    return "MonocleLayout()";
  }
}
