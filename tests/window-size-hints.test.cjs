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

const source = fs.readFileSync(
  path.join(__dirname, '../src/engine/window.ts'), 'utf8',
);
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2015 },
}).outputText;

// Instantiate the real WindowClass with a minimal driver stub.
const WindowClass = vm.runInNewContext(`${compiled}\nWindowClass;`, {
  Dock: class { constructor() {} },
  DefaultDockCfg: { instance: {} },
  WindowState: { Unmanaged: 'unmanaged', Tiled: 'tiled', Floating: 'floating' },
});

function createWindow() {
  const hints = {
    minSize: { width: 637, height: 492 },
    maxSize: { width: 1920, height: 1036 },
  };
  const driver = {
    id: 'window-1',
    geometry: { x: 0, y: 0, width: 900, height: 700 },
    shouldFloat: false,
    canClip: false,
    get minSize() { return hints.minSize; },
    get maxSize() { return hints.maxSize; },
  };
  return { window: new WindowClass(driver), hints, driver };
}

test('minimum size follows changes reported by the driver', () => {
  const { window, hints } = createWindow();
  assert.equal(window.minSize.width, 637);
  assert.equal(window.minSize.height, 492);

  hints.minSize = { width: 695, height: 500 };
  assert.equal(window.minSize.width, 695);
  assert.equal(window.minSize.height, 500);
});

test('maximum size follows changes reported by the driver', () => {
  const { window, hints } = createWindow();
  assert.equal(window.maxSize.width, 1920);
  assert.equal(window.maxSize.height, 1036);

  hints.maxSize = { width: 1600, height: 900 };
  assert.equal(window.maxSize.width, 1600);
  assert.equal(window.maxSize.height, 900);
});

test('a learned minimum size raises the reported one on each axis', () => {
  const { window, hints } = createWindow();
  assert.equal(window.learnMinSize({ width: 1150, height: 0 }), true);
  assert.equal(window.minSize.width, 1150);
  assert.equal(window.minSize.height, 492);

  /* A smaller refusal does not lower it again. */
  assert.equal(window.learnMinSize({ width: 900, height: 0 }), false);
  assert.equal(window.minSize.width, 1150);

  /* The reported minimum still wins when it is larger. */
  hints.minSize = { width: 1300, height: 500 };
  assert.equal(window.minSize.width, 1300);

  window.forgetLearnedMinSize();
  hints.minSize = { width: 637, height: 492 };
  assert.equal(window.minSize.width, 637);
});

test('a tiled window that can be clipped has no minimum size', () => {
  const { window, driver } = createWindow();
  driver.canClip = true;
  window.internalState = 'tiled';
  assert.equal(window.minSize.width, 0);
  assert.equal(window.minSize.height, 0);

  /* A floating window keeps it. */
  window.internalState = 'floating';
  assert.equal(window.minSize.width, 637);

  /* So does a tiled one when clipping is not available. */
  window.internalState = 'tiled';
  driver.canClip = false;
  assert.equal(window.minSize.width, 637);
});
