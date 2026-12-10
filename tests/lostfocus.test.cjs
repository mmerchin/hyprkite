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
    .map(
      (relativePath) =>
        ts.transpileModule(
          fs.readFileSync(path.join(ROOT, relativePath), 'utf8'),
          { compilerOptions: { target: ts.ScriptTarget.ES2015 } },
        ).outputText,
    )
    .join('\n');
}

/* A KWinDriver with only what the lost-focus restore touches: a workspace with
 * one screen and the pointer over an empty spot of it. Timers are queued so a
 * test can flush them explicitly. */
function setup() {
  const env = { timers: [] };
  const context = vm.createContext({ CONFIG: {}, LOG: undefined });
  const driver = vm.runInContext(`${transpile('src/_types.ts', 'src/extern/enums.ts', 'src/util/rect.ts', 'src/util/kwinutil.ts', 'src/driver/kwindriver.ts')}\n(() => {
    const driver = Object.create(KWinDriver.prototype);
    driver._lastActiveClient = null;
    return driver;
  })()`, context);
  driver.workspace = {
    activeWindow: null,
    showingDesktop: false,
    cursorPos: { x: 1900, y: 1300 },
    currentDesktop: 'd1',
    currentActivity: 'a1',
    stackingOrder: [],
    screenAt: () => 'eDP-1',
  };
  driver.setTimeout = (func) => env.timers.push(func);
  env.flush = () => {
    for (const func of env.timers.splice(0)) func();
  };
  return { driver, env };
}

function client(props = {}) {
  return {
    deleted: false,
    managed: true,
    minimized: false,
    hidden: false,
    wantsInput: true,
    normalWindow: true,
    onAllDesktops: false,
    desktops: ['d1'],
    activities: [],
    output: 'eDP-1',
    frameGeometry: { x: 0, y: 0, width: 1200, height: 1400 },
    ...props,
  };
}

test('a focus left for the desktop or a shell bar stays there', () => {
  const { driver, env } = setup();
  const window = client();
  driver.workspace.stackingOrder = [window];
  driver._lastActiveClient = window;
  driver._restoreLostFocus();
  env.flush();
  assert.equal(driver.workspace.activeWindow, null);
});

test('a focus lost with a closed window goes to the topmost window', () => {
  const { driver, env } = setup();
  const closed = client({ deleted: true });
  const other = client();
  driver.workspace.stackingOrder = [other];
  driver._lastActiveClient = closed;
  driver._restoreLostFocus();
  env.flush();
  assert.equal(driver.workspace.activeWindow, other);
});

test('a focus lost with a minimized window goes to the topmost window', () => {
  const { driver, env } = setup();
  const minimized = client({ minimized: true });
  const other = client();
  driver.workspace.stackingOrder = [other];
  driver._lastActiveClient = minimized;
  driver._restoreLostFocus();
  env.flush();
  assert.equal(driver.workspace.activeWindow, other);
});

test('a focus left on another desktop goes to a window of this one', () => {
  const { driver, env } = setup();
  const elsewhere = client({ desktops: ['d2'] });
  const here = client();
  driver.workspace.stackingOrder = [elsewhere, here];
  driver._lastActiveClient = elsewhere;
  driver._restoreLostFocus();
  env.flush();
  assert.equal(driver.workspace.activeWindow, here);
});
