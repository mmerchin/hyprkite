/*
    SPDX-FileCopyrightText: 2026 Krohnkite contributors

    SPDX-License-Identifier: MIT
*/

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');

const ROOT = path.resolve(__dirname, '..');

function transpile(...relativePaths) {
  return relativePaths
    .map((relativePath) =>
      ts.transpileModule(
        fs.readFileSync(path.join(ROOT, relativePath), 'utf8'),
        { compilerOptions: { target: ts.ScriptTarget.ES2015 } },
      ).outputText,
    )
    .join('\n');
}

/* Only the opacity bookkeeping is exercised here: the rest of DriverWindow
 * needs a live KWin session. The helpers are declared after the transpiled
 * code and are reached through the global scope only when a method runs. */
function loadDriverWindow() {
  const context = vm.createContext({
    CONFIG: {
      floatConfig: { config: [], sizeStepWidth: 20, sizeStepHeight: 20 },
      floatAsDefault: false,
      floatSkipPager: false,
    },
    KWINCONFIG: {
      ignoreClass: [],
      hardcodedIgnoreClass: [],
      matchResourceName: false,
      ignoreTitle: [],
      ignoreRole: [],
      tileNothing: false,
      floatUtility: false,
    },
    LOG: undefined,
    LogModules: { window: "window" },
  });
  return vm.runInContext(
    `${transpile('src/util/rect.ts', 'src/driver/kwinwindow.ts')}
    function toRect(r) {
      return new Rect(r.x, r.y, r.width, r.height);
    }
    function clip(value, min, max) {
      return Math.min(Math.max(value, min), max);
    }
    function getRandomInt() {
      return 0;
    }
    function matchWords() {
      return -1;
    }
    function resolveWindowOutput() {
      return { geometry: new Rect(0, 0, 1920, 1080) };
    }
    ({ DriverWindow, Rect });`,
    context,
  );
}

function kwinWindow(overrides = {}) {
  return {
    internalId: { toString: () => 'w1' },
    frameGeometry: { x: 100, y: 100, width: 800, height: 600 },
    opacity: 1,
    deleted: false,
    minimized: false,
    noBorder: false,
    keepAbove: false,
    keepBelow: false,
    caption: '',
    resourceClass: 'kitty',
    resourceName: 'kitty',
    windowRole: '',
    ...overrides,
  };
}

function newWindow(client = kwinWindow()) {
  const { DriverWindow } = loadDriverWindow();
  return new DriverWindow(client, {}, {});
}

function loadKWinDriver() {
  const context = vm.createContext({
    CONFIG: {},
    DBUS: {},
    LOG: undefined,
    getTime: () => 0,
  });
  return vm.runInContext(
    `${transpile('src/driver/kwindriver.ts')}\nKWinDriver`,
    context,
  );
}

test('a hidden window gets its previous opacity back on reveal', () => {
  const window = newWindow(kwinWindow({ opacity: 0.9 }));

  window.hideUntilGeometryApplied();
  assert.equal(window.isRevealPending, true);
  assert.equal(window.window.opacity, 0);

  window.reveal();
  assert.equal(window.isRevealPending, false);
  assert.equal(window.window.opacity, 0.9);
});

test('revealing twice keeps the captured opacity', () => {
  const window = newWindow(kwinWindow({ opacity: 0.75 }));

  window.hideUntilGeometryApplied();
  window.reveal();
  /* A second call must not write the value again: the user may have changed
   * the opacity in between. */
  window.window.opacity = 0.5;
  window.reveal();

  assert.equal(window.window.opacity, 0.5);
});

test('a deleted window is not hidden', () => {
  const client = kwinWindow({ deleted: true });
  const window = newWindow(client);

  window.hideUntilGeometryApplied();

  assert.equal(window.isRevealPending, false);
  assert.equal(client.opacity, 1);
});

test('dispose restores the opacity of a window that is still hidden', () => {
  const client = kwinWindow({ opacity: 0.8 });
  const window = newWindow(client);

  window.hideUntilGeometryApplied();
  window.dispose();

  assert.equal(client.opacity, 0.8);
});

test('an applied position counts as applied while the size may differ', () => {
  const { Rect } = loadDriverWindow();
  const window = newWindow();

  window.lastRequestedGeometry = null;
  assert.equal(window.isGeometryApplied(), true);

  /* Native maximized/fullscreen commits record an empty request. */
  window.lastRequestedGeometry = new Rect(0, 0, 0, 0);
  assert.equal(window.isGeometryApplied(), true);

  window.lastRequestedGeometry = new Rect(50, 60, 1000, 900);
  assert.equal(window.isGeometryApplied(), false);

  /* The client may snap the size, but the position must match. */
  window.window.frameGeometry = { x: 50, y: 60, width: 998, height: 896 };
  assert.equal(window.isGeometryApplied(), true);

  window.window.frameGeometry = { x: 60, y: 60, width: 1000, height: 900 };
  assert.equal(window.isGeometryApplied(), false);
});

test('a window whose geometry is already applied is revealed once it settles', () => {
  const KWinDriver = loadKWinDriver();
  const driver = Object.create(KWinDriver.prototype);
  const timers = [];
  driver.setTimeout = (func, timeout) => timers.push({ func, timeout });
  let revealed = 0;
  const window = {
    window: {
      isRevealPending: true,
      isGeometryApplied: () => true,
      reveal: () => revealed++,
    },
  };

  driver._revealIfGeometryApplied(window);

  assert.equal(revealed, 0);
  assert.deepEqual(
    timers.map((timer) => timer.timeout),
    [150, 1000],
  );
  timers[0].func();
  assert.equal(revealed, 1);
});

test('a change while settling restarts the wait', () => {
  const KWinDriver = loadKWinDriver();
  const driver = Object.create(KWinDriver.prototype);
  const timers = [];
  driver.setTimeout = (func) => timers.push(func);
  let revealed = 0;
  let applied = true;
  const window = {
    window: {
      isRevealPending: true,
      isGeometryApplied: () => applied,
      reveal: () => revealed++,
    },
  };

  /* Zen takes its tile, grows back to its old size, and is resized again. */
  driver._onHiddenWindowChanged(window);
  applied = false;
  driver._onHiddenWindowChanged(window);
  timers[0]();
  assert.equal(revealed, 0);

  applied = true;
  driver._onHiddenWindowChanged(window);
  assert.equal(timers.length, 2);
  timers[1]();
  assert.equal(revealed, 1);
});

test('a pending client commit is covered by a reveal timeout', () => {
  const KWinDriver = loadKWinDriver();
  const driver = Object.create(KWinDriver.prototype);
  const timers = [];
  driver.setTimeout = (func, timeout) => timers.push({ func, timeout });
  let revealed = 0;
  const window = {
    window: {
      isRevealPending: true,
      isGeometryApplied: () => false,
      reveal: () => revealed++,
    },
  };

  driver._revealIfGeometryApplied(window);

  assert.equal(revealed, 0);
  assert.equal(timers.length, 1);
  assert.equal(timers[0].timeout, 1000);

  /* The client answered with a geometry of its own: show it. */
  window.window.revealToken = 1;
  timers[0].func();
  assert.equal(revealed, 1);
});

test('a client that has not committed anything yet gets until the busy timeout', () => {
  const KWinDriver = loadKWinDriver();
  const driver = Object.create(KWinDriver.prototype);
  const timers = [];
  driver.setTimeout = (func, timeout) => timers.push({ func, timeout });
  let revealed = 0;
  let applied = false;
  const window = {
    window: {
      isRevealPending: true,
      isGeometryApplied: () => applied,
      reveal: () => revealed++,
    },
  };

  /* GIMP's main window stays silent for most of a second. */
  driver._revealIfGeometryApplied(window);
  timers.shift().func();
  assert.equal(revealed, 0);
  assert.equal(timers[0].timeout, 250);

  /* It never answers: shown once the busy timeout is over. */
  let elapsed = 1250;
  while (timers.length > 0 && revealed === 0) {
    timers.shift().func();
    elapsed += 250;
  }
  assert.equal(revealed, 1);
  assert.equal(elapsed, 3250);

  /* One that answers in time is shown by the settle wait instead. */
  revealed = 0;
  window.window.isRevealPending = true;
  window.window.revealToken = 0;
  timers.length = 0;
  driver._revealIfGeometryApplied(window);
  timers.shift().func();
  applied = true;
  driver._onHiddenWindowChanged(window);
  const settle = timers.find((timer) => timer.timeout === 150);
  settle.func();
  assert.equal(revealed, 1);
});

test('a window that is not hidden is left alone', () => {
  const KWinDriver = loadKWinDriver();
  const driver = Object.create(KWinDriver.prototype);
  const timers = [];
  driver.setTimeout = (func) => timers.push(func);
  let revealed = 0;
  const window = {
    window: {
      isRevealPending: false,
      isGeometryApplied: () => false,
      reveal: () => revealed++,
    },
  };

  driver._revealIfGeometryApplied(window);

  assert.equal(revealed, 0);
  assert.equal(timers.length, 0);
});

test('a few pixels off the requested position count as applied only with a tolerance', () => {
  const { Rect } = loadDriverWindow();
  const window = newWindow();
  window.lastRequestedGeometry = new Rect(1172, 56, 1143, 1386);

  /* Dolphin first shifts its frame at the size it was closed with. */
  window.window.frameGeometry = { x: 11, y: 52, width: 2304, height: 1386 };
  assert.equal(window.isGeometryApplied(16), false);

  /* A client-snapped size moves the gravity-based position a little. */
  window.window.frameGeometry = { x: 1175, y: 58, width: 1137, height: 1382 };
  assert.equal(window.isGeometryApplied(), false);
  assert.equal(window.isGeometryApplied(16), true);
});

test('a frame change reveals a new window only once it reached its place', () => {
  const driver = fs.readFileSync(path.join(ROOT, 'src/driver/kwindriver.ts'), 'utf8');
  const handler = driver.match(
    /private _onHiddenWindowChanged\([\s\S]*?\n  \}\n/,
  );
  assert.ok(handler, '_onHiddenWindowChanged missing');
  assert.match(handler[0], /isGeometryApplied\(/);
});

test('a window reopened in the corner of its tile at its old size is not placed yet', () => {
  const { Rect } = loadDriverWindow();
  const window = newWindow();
  window.window.minSize = { width: 450, height: 120 };
  window.window.maxSize = { width: 0, height: 0 };
  window.lastRequestedGeometry = new Rect(11, 52, 2304, 1386);

  /* Zen maps at the requested position with the size it was closed with. */
  window.window.frameGeometry = { x: 11, y: 52, width: 620, height: 760 };
  assert.equal(window.isGeometryApplied(16), true);
  assert.equal(window.isGeometryApplied(16, true), false);

  window.window.frameGeometry = { x: 12, y: 54, width: 2300, height: 1382 };
  assert.equal(window.isGeometryApplied(16, true), true);

  /* A tile below the minimum size is placed once the window hits that size. */
  window.lastRequestedGeometry = new Rect(11, 52, 300, 1386);
  window.window.frameGeometry = { x: 11, y: 52, width: 450, height: 1386 };
  assert.equal(window.isGeometryApplied(16, true), true);
});

test('a window of fixed client size counts as placed at that size plus its decoration', () => {
  const { Rect } = loadDriverWindow();
  const window = newWindow();
  /* Obsidian's vault picker: an 800x650 client in an 808x684 frame. */
  window.window.minSize = { width: 800, height: 650 };
  window.window.maxSize = { width: 800, height: 650 };
  window.window.frameGeometry = { x: 876, y: 458, width: 808, height: 684 };
  window.window.clientGeometry = { x: 880, y: 488, width: 800, height: 650 };
  window.lastRequestedGeometry = new Rect(876, 458, 1259, 775);
  assert.equal(window.isGeometryApplied(16, true), true);

  /* Plasmyr may already clip its request to the client-size hint. */
  window.lastRequestedGeometry = new Rect(876, 458, 800, 650);
  assert.equal(window.isGeometryApplied(16, true), true);

  /* The old size of a resizable window still does not count. */
  window.window.maxSize = { width: 0, height: 0 };
  window.lastRequestedGeometry = new Rect(876, 458, 1259, 775);
  assert.equal(window.isGeometryApplied(16, true), false);
});
