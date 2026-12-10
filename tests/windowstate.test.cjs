/*
    SPDX-FileCopyrightText: 2026 Krohnkite contributors

    SPDX-License-Identifier: MIT
*/

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");
const ts = require("typescript");

const ROOT = path.resolve(__dirname, "..");

function transpile(...relativePaths) {
  return relativePaths
    .map(
      (relativePath) =>
        ts.transpileModule(
          fs.readFileSync(path.join(ROOT, relativePath), "utf8"),
          { compilerOptions: { target: ts.ScriptTarget.ES2015 } },
        ).outputText,
    )
    .join("\n");
}

/* The engine needs a driver window and a few globals that only the running
 * KWin session provides. Only the state transitions are exercised here, so the
 * driver is a plain object that records the calls the engine makes. */
function setup() {
  const context = vm.createContext({
    CONFIG: {},
    LOG: undefined,
    LogModules: {},
    WindowLayer: { Normal: 0 },
    RectDelta: { fromRects: () => null },
    DefaultDockCfg: { instance: {} },
    Dock: class {
      clone() {
        return this;
      }
    },
  });
  return vm.runInContext(
    `${transpile("src/util/rect.ts", "src/_types.ts", "src/engine/window.ts")}
    ({ WindowClass, WindowState, Rect })`,
    context,
  );
}

function fakeWindow(Rect) {
  return {
    id: "w1",
    geometry: new Rect(10, 10, 800, 600),
    floatGeometry: new Rect(100, 100, 400, 300),
    minSize: { width: 0, height: 0 },
    maxSize: { width: 1e9, height: 1e9 },
    shouldFloat: false,
    shouldIgnore: false,
    fullScreen: false,
    maximized: false,
    forgets: 0,
    forgetRequestedGeometry() {
      this.forgets++;
    },
  };
}

test("leaving the floating state forgets the committed geometry", () => {
  const { WindowClass, WindowState, Rect } = setup();
  const driver = fakeWindow(Rect);
  const window = new WindowClass(driver);

  window.state = WindowState.Floating;
  assert.equal(driver.forgets, 0);

  window.state = WindowState.Tiled;
  assert.equal(driver.forgets, 1);
  assert.equal(window.state, WindowState.Tiled);
  assert.equal(driver.floatGeometry, driver.geometry);
});

test("entering the floating state keeps the committed geometry", () => {
  const { WindowClass, WindowState, Rect } = setup();
  const driver = fakeWindow(Rect);
  const window = new WindowClass(driver);

  window.state = WindowState.Tiled;
  window.state = WindowState.Floating;

  assert.equal(driver.forgets, 0);
});

test("docking a floating window forgets the committed geometry", () => {
  const { WindowClass, WindowState, Rect } = setup();
  const driver = fakeWindow(Rect);
  const window = new WindowClass(driver);

  window.state = WindowState.Floating;
  window.state = WindowState.Docked;

  assert.equal(driver.forgets, 1);
});

test("repeating the same state does not forget again", () => {
  const { WindowClass, WindowState, Rect } = setup();
  const driver = fakeWindow(Rect);
  const window = new WindowClass(driver);

  window.state = WindowState.Floating;
  window.state = WindowState.Tiled;
  window.state = WindowState.Tiled;

  assert.equal(driver.forgets, 1);
});

test("filling a tiled window floats it over the area and tiles it on undo", () => {
  const { WindowClass, WindowState, Rect } = setup();
  const driver = fakeWindow(Rect);
  const window = new WindowClass(driver);
  const area = new Rect(12, 20, 1576, 868);
  const floatGeometry = driver.floatGeometry;

  window.state = WindowState.Tiled;
  assert.equal(window.toggleFill(area), true);
  assert.equal(window.state, WindowState.Floating);
  assert.equal(driver.floatGeometry, area);

  assert.equal(window.toggleFill(area), true);
  assert.equal(window.state, WindowState.Tiled);
  /* Floating it by hand later must not bring back the filled size. */
  assert.equal(driver.floatGeometry, floatGeometry);
});

test("filling a floating window puts it back where it was on undo", () => {
  const { WindowClass, WindowState, Rect } = setup();
  const driver = fakeWindow(Rect);
  const window = new WindowClass(driver);
  const area = new Rect(12, 20, 1576, 868);

  window.state = WindowState.Floating;
  window.toggleFill(area);
  assert.equal(driver.floatGeometry, area);

  window.toggleFill(area);
  assert.equal(window.state, WindowState.Floating);
  assert.deepEqual(driver.floatGeometry, new Rect(10, 10, 800, 600));
});

test("a fill is forgotten once the window is tiled some other way", () => {
  const { WindowClass, WindowState, Rect } = setup();
  const driver = fakeWindow(Rect);
  const window = new WindowClass(driver);
  const area = new Rect(12, 20, 1576, 868);

  window.state = WindowState.Tiled;
  window.toggleFill(area);
  window.state = WindowState.Tiled;

  /* The next press fills again instead of undoing. */
  window.toggleFill(area);
  assert.equal(window.state, WindowState.Floating);
  assert.equal(driver.floatGeometry, area);
});

test("a filled window drops its border and gets it back on undo", () => {
  const { WindowClass, WindowState, Rect } = setup();
  const driver = fakeWindow(Rect);
  const window = new WindowClass(driver);
  const area = new Rect(10, 10, 1580, 880);

  window.state = WindowState.Tiled;
  assert.equal(window.isFilled, false);
  window.toggleFill(area);
  assert.equal(window.isFilled, true);

  window.toggleFill(area);
  assert.equal(window.isFilled, false);
});

test("a fill floated again by hand keeps its border", () => {
  const { WindowClass, WindowState, Rect } = setup();
  const driver = fakeWindow(Rect);
  const window = new WindowClass(driver);
  const area = new Rect(10, 10, 1580, 880);

  window.state = WindowState.Tiled;
  window.toggleFill(area);
  window.state = WindowState.Tiled;
  window.state = WindowState.Floating;

  assert.equal(window.isFilled, false);
});

test("a natively maximized window is not filled", () => {
  const { WindowClass, WindowState, Rect } = setup();
  const driver = fakeWindow(Rect);
  const window = new WindowClass(driver);
  window.state = WindowState.Tiled;
  driver.maximized = true;

  assert.equal(window.toggleFill(new Rect(0, 0, 10, 10)), false);
});

/* A driver window that records the stacking requests of a commit. */
function stackingWindow(Rect) {
  return Object.assign(fakeWindow(Rect), {
    isCommittedEver: true,
    stacked: [],
    commit() {},
    setClip() {},
    stackBelow(windows) {
      this.stacked.push(windows);
    },
  });
}

test("a window that goes full screen leaves the order that kept it below its neighbours", () => {
  const { WindowClass, WindowState, Rect } = setup();
  const driver = stackingWindow(Rect);
  const window = new WindowClass(driver);
  window.state = WindowState.Tiled;
  driver.fullScreen = true;
  assert.equal(window.state, WindowState.NativeFullscreen);
  window.commit({});
  /* The list comes from the engine's own context, so compare its shape. */
  assert.deepEqual(driver.stacked.map((list) => list.length), [0]);
});

test("a tiled commit leaves the stacking to the clipped restack", () => {
  const { WindowClass, WindowState, Rect } = setup();
  const driver = stackingWindow(Rect);
  const window = new WindowClass(driver);
  window.state = WindowState.Tiled;
  window.commit({});
  assert.equal(driver.stacked.length, 0);
});
