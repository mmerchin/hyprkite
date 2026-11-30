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

const SOURCES = [
  'src/util/func.ts',
  'src/util/rect.ts',
  'src/util/rectdelta.ts',
  'src/util/scrollplacement.ts',
  'src/layouts/scrollinglayout.ts',
];

const DEFAULT_CONFIG = {
  scrollingColumnWidth: 0.5,
  scrollingFullscreenOnOneColumn: true,
  scrollingFocusFitMethod: 1,
  scrollingExplicitColumnWidths: [0.333, 0.5, 0.667, 1],
  scrollingWrapFocus: true,
  scrollingWrapSwapColumn: true,
};

function buildScene(config = {}) {
  const context = vm.createContext({
    KWINCONFIG: { ...DEFAULT_CONFIG, ...config },
    WindowState: {
      Tiled: 'Tiled',
      Floating: 'Floating',
      NativeFullscreen: 'NativeFullscreen',
      NativeMaximized: 'NativeMaximized',
    },
    HyprkiteAction: new Proxy(
      {},
      { get: (_target, property) => String(property) },
    ),
    RectParts: { Top: 0, Bottom: 1, Left: 2, Right: 3, Whole: 4 },
    print: () => {},
  });
  const source = SOURCES.map((file) =>
    fs.readFileSync(path.join(ROOT, file), 'utf8'),
  ).join('\n');
  vm.runInContext(
    ts.transpileModule(source, {
      compilerOptions: { target: ts.ScriptTarget.ES2015 },
    }).outputText,
    context,
  );
  vm.runInContext(
    `this.Rect = Rect; this.RectDelta = RectDelta;
     this.ScrollingLayout = ScrollingLayout;
     this.placeScrolledRect = placeScrolledRect;`,
    context,
  );

  const registry = new Map();
  const makeWindow = (id) => {
    const window = {
      id,
      state: 'Undecided',
      geometry: null,
      allowProtrusion: false,
      surface: { id: 'srf' },
      alive: true,
      isAlive() {
        return this.alive;
      },
      get isTiled() {
        return this.state === 'Tiled';
      },
    };
    registry.set(id, window);
    return window;
  };

  const placements = [];
  const raised = [];
  const ctx = {
    currentWindow: null,
    getWindowById: (id) => registry.get(id) || null,
    /* A lone output by default: KWin keeps every tape position. */
    placeOutsideView: (window, rect) => {
      placements.push([window.id, rect]);
      return rect;
    },
    raiseWindow: (window) => raised.push(window.id),
    showNotification: () => {},
  };

  const layout = new context.ScrollingLayout();
  const area = new context.Rect(0, 0, 1000, 500);
  const scene = {
    api: context,
    layout,
    area,
    ctx,
    placements,
    raised,
    makeWindow,
    /* Arrange with these windows; KWin activates nothing on its own. */
    apply(windows, gap = 0, applyArea = area) {
      placements.length = 0;
      layout.apply(ctx, windows, applyArea, gap);
    },
    /* Open windows one by one, as KWin would add them. */
    open(ids, gap = 0) {
      const windows = [];
      for (const id of ids) {
        windows.push(makeWindow(id));
        scene.apply(windows, gap);
      }
      return windows;
    },
    shortcut(action) {
      return layout.handleShortcut(ctx, action);
    },
    rect(window) {
      const g = window.geometry;
      return [g.x, g.y, g.width, g.height];
    },
  };
  return scene;
}

/** Column layout as arrays of window ids. */
function tape(layout) {
  return plain(layout.columns.map((column) => column.windows));
}

/** Copy a value out of the vm realm so deepStrictEqual compares structure. */
function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

test('a lone column fills the area', () => {
  const scene = buildScene();
  const [a] = scene.open(['a']);

  assert.deepEqual(scene.rect(a), [0, 0, 1000, 500]);
  assert.equal(a.state, 'Tiled');
  assert.equal(a.allowProtrusion, true);
});

test('a lone column keeps its width without fullscreen_on_one_column', () => {
  const scene = buildScene({ scrollingFullscreenOnOneColumn: false });
  const [a] = scene.open(['a']);

  /* The view does not center a narrow lone column: it stays at the left. */
  assert.deepEqual(scene.rect(a), [0, 0, 500, 500]);
});

test('two half-width columns fill the area', () => {
  const scene = buildScene();
  const [a, b] = scene.open(['a', 'b']);

  assert.deepEqual(scene.rect(a), [0, 0, 500, 500]);
  assert.deepEqual(scene.rect(b), [500, 0, 500, 500]);
  assert.equal(scene.placements.length, 0);
});

test('a third column scrolls the view just enough to show it', () => {
  const scene = buildScene();
  const [a, b, c] = scene.open(['a', 'b', 'c']);

  assert.deepEqual(scene.rect(a), [-500, 0, 500, 500]);
  assert.deepEqual(scene.rect(b), [0, 0, 500, 500]);
  assert.deepEqual(scene.rect(c), [500, 0, 500, 500]);
  assert.equal(scene.layout.offset, 500);
  /* Only the column outside the view asks for a placement. */
  assert.deepEqual(
    scene.placements.map(([id]) => id),
    ['a'],
  );
});

test('gaps separate columns and windows like the other layouts', () => {
  const scene = buildScene();
  const [a, b] = scene.open(['a', 'b'], 10);

  assert.deepEqual(scene.rect(a), [0, 0, 495, 500]);
  assert.deepEqual(scene.rect(b), [505, 0, 495, 500]);

  scene.ctx.currentWindow = b;
  scene.shortcut('ScrollingConsumeOrExpelLeft');
  scene.apply([a, b], 10);
  /* b joined a's column, which is alone and therefore full width. */
  assert.deepEqual(scene.rect(a), [0, 0, 1000, 245]);
  assert.deepEqual(scene.rect(b), [0, 255, 1000, 245]);
});

test('the center fit method centers the focused column', () => {
  const scene = buildScene({ scrollingFocusFitMethod: 0 });
  const [, b, c] = scene.open(['a', 'b', 'c']);

  assert.equal(scene.layout.offset, 750);
  assert.deepEqual(scene.rect(c), [250, 0, 500, 500]);
  assert.deepEqual(scene.rect(b), [-250, 0, 500, 500]);
});

test('the center fit method never scrolls before the tape start', () => {
  const scene = buildScene({ scrollingFocusFitMethod: 0 });
  const [a, b] = scene.open(['a', 'b']);

  scene.ctx.currentWindow = b;
  scene.shortcut('FocusLeft');
  scene.apply([a, b]);
  assert.equal(scene.layout.offset, 0);
  assert.deepEqual(scene.rect(a), [0, 0, 500, 500]);
});

test('the clamped center fit method stops at the tape end', () => {
  const scene = buildScene({ scrollingFocusFitMethod: 2 });
  const [, , c] = scene.open(['a', 'b', 'c']);

  assert.equal(scene.layout.offset, 500);
  assert.deepEqual(scene.rect(c), [500, 0, 500, 500]);
});

test('the fit method leaves a fully visible column alone', () => {
  const scene = buildScene();
  const [a, b, c] = scene.open(['a', 'b', 'c']);

  /* Focus b, which is already fully visible: no scrolling. */
  scene.ctx.currentWindow = b;
  scene.apply([a, b, c]);
  assert.equal(scene.layout.offset, 500);

  /* Focus a from outside (a click, Alt+Tab): scroll to the left. */
  assert.equal(scene.layout.needsScrollTo('a'), true);
  scene.ctx.currentWindow = a;
  scene.apply([a, b, c]);
  assert.equal(scene.layout.offset, 0);
  assert.deepEqual(scene.rect(a), [0, 0, 500, 500]);
  assert.equal(scene.layout.needsScrollTo('a'), false);
});

test('a new window opens in a column right after the focused one', () => {
  const scene = buildScene();
  const [a, b, c] = scene.open(['a', 'b', 'c']);

  scene.ctx.currentWindow = a;
  scene.apply([a, b, c]);
  const d = scene.makeWindow('d');
  scene.apply([a, b, c, d]);

  assert.deepEqual(tape(scene.layout), [['a'], ['d'], ['b'], ['c']]);
  assert.equal(scene.layout.focusedId, 'd');
  /* The new window is brought into view. */
  assert.deepEqual(scene.rect(d), [500, 0, 500, 500]);
});

test('windows present at startup keep their order and the active window', () => {
  const scene = buildScene();
  const windows = ['a', 'b', 'c'].map((id) => scene.makeWindow(id));
  scene.ctx.currentWindow = windows[1];

  scene.apply(windows);

  assert.deepEqual(tape(scene.layout), [['a'], ['b'], ['c']]);
  assert.equal(scene.layout.focusedId, 'b');
  assert.equal(scene.layout.offset, 0);
});

test('closing a window removes its column and clamps the view', () => {
  const scene = buildScene();
  const [a, b, c] = scene.open(['a', 'b', 'c']);
  c.alive = false;

  scene.apply([a, b]);

  assert.deepEqual(tape(scene.layout), [['a'], ['b']]);
  assert.equal(scene.layout.offset, 0);
  assert.equal(scene.layout.focusedId, 'b');
  assert.deepEqual(scene.rect(a), [0, 0, 500, 500]);
  assert.deepEqual(scene.rect(b), [500, 0, 500, 500]);
});

test('closing a window in a shared column renormalises the heights', () => {
  const scene = buildScene();
  const [a, b, c] = scene.open(['a', 'b', 'c']);
  scene.ctx.currentWindow = b;
  scene.shortcut('ScrollingConsumeOrExpelLeft');
  scene.ctx.currentWindow = c;
  scene.shortcut('ScrollingConsumeOrExpelLeft');
  scene.apply([a, b, c]);
  assert.deepEqual(tape(scene.layout), [['a', 'b', 'c']]);
  assert.deepEqual(
    plain(scene.layout.columns[0].heights.map((h) => h.toFixed(4))),
    ['0.3333', '0.3333', '0.3333'],
  );

  scene.apply([a, c]);
  assert.deepEqual(tape(scene.layout), [['a', 'c']]);
  assert.deepEqual(plain(scene.layout.columns[0].heights), [0.5, 0.5]);
  assert.deepEqual(scene.rect(c), [0, 250, 1000, 250]);
});

test('closing the focused window focuses the column before it', () => {
  const scene = buildScene();
  const [a, b, c] = scene.open(['a', 'b', 'c']);
  scene.ctx.currentWindow = b;
  scene.apply([a, b, c]);

  scene.apply([a, c]);

  assert.equal(scene.layout.focusedId, 'a');
});

test('a natively fullscreen window keeps its slot', () => {
  const scene = buildScene();
  const [a, b, c] = scene.open(['a', 'b', 'c']);
  b.state = 'NativeFullscreen';

  scene.apply([a, c]);
  assert.deepEqual(tape(scene.layout), [['a'], ['b'], ['c']]);
  /* Its column takes no space while it is fullscreen; the view stays put. */
  assert.deepEqual(scene.rect(c), [0, 0, 500, 500]);
  assert.deepEqual(scene.rect(a), [-500, 0, 500, 500]);

  b.state = 'Tiled';
  scene.apply([a, b, c]);
  assert.deepEqual(tape(scene.layout), [['a'], ['b'], ['c']]);
});

test('a floating or minimized window leaves the tape', () => {
  const scene = buildScene();
  const [a, b, c] = scene.open(['a', 'b', 'c']);
  b.state = 'Floating';

  scene.apply([a, c]);

  assert.deepEqual(tape(scene.layout), [['a'], ['c']]);
});

test('focus left and right walk the columns and wrap', () => {
  const scene = buildScene();
  const [a, b, c] = scene.open(['a', 'b', 'c']);
  scene.ctx.currentWindow = c;

  assert.equal(scene.shortcut('FocusLeft'), true);
  assert.equal(scene.ctx.currentWindow, b);
  assert.equal(scene.shortcut('FocusLeft'), true);
  assert.equal(scene.ctx.currentWindow, a);
  scene.apply([a, b, c]);
  assert.equal(scene.layout.offset, 0);

  assert.equal(scene.shortcut('FocusLeft'), true);
  assert.equal(scene.ctx.currentWindow, c);
  scene.apply([a, b, c]);
  assert.equal(scene.layout.offset, 500);
});

test('focus past the tape end is left to the engine without wrap_focus', () => {
  const scene = buildScene({ scrollingWrapFocus: false });
  const [a, b] = scene.open(['a', 'b']);
  scene.ctx.currentWindow = b;

  assert.equal(scene.shortcut('FocusRight'), false);
  assert.equal(scene.ctx.currentWindow, b);
  scene.ctx.currentWindow = a;
  assert.equal(scene.shortcut('FocusLeft'), false);
});

test('focus across columns keeps the vertical position', () => {
  const scene = buildScene();
  const [a, b, c, d] = scene.open(['a', 'b', 'c', 'd']);
  /* [a] [b c d]: three windows stacked in the second column. */
  scene.ctx.currentWindow = c;
  scene.shortcut('ScrollingConsumeOrExpelLeft');
  scene.ctx.currentWindow = d;
  scene.shortcut('ScrollingConsumeOrExpelLeft');
  scene.apply([a, b, c, d]);
  assert.deepEqual(tape(scene.layout), [['a'], ['b', 'c', 'd']]);

  scene.ctx.currentWindow = d;
  scene.shortcut('FocusLeft');
  assert.equal(scene.ctx.currentWindow, a);
  scene.shortcut('FocusRight');
  /* a's middle is at half the height, which is c's slot. */
  assert.equal(scene.ctx.currentWindow, c);
});

test('focus up and down cycle inside a column', () => {
  const scene = buildScene();
  const [a, b] = scene.open(['a', 'b']);
  scene.ctx.currentWindow = b;
  scene.shortcut('ScrollingConsumeOrExpelLeft');
  scene.apply([a, b]);

  scene.ctx.currentWindow = b;
  assert.equal(scene.shortcut('FocusDown'), true);
  assert.equal(scene.ctx.currentWindow, a);
  assert.equal(scene.shortcut('FocusUp'), true);
  assert.equal(scene.ctx.currentWindow, b);

  /* A lone window has nothing to cycle: the engine may change outputs. */
  const c = scene.makeWindow('c');
  scene.apply([a, b, c]);
  scene.ctx.currentWindow = c;
  assert.equal(scene.shortcut('FocusUp'), false);
});

test('focus next and previous follow the tape order', () => {
  const scene = buildScene();
  const [a, b, c] = scene.open(['a', 'b', 'c']);
  scene.ctx.currentWindow = a;
  scene.apply([a, b, c]);
  const d = scene.makeWindow('d');
  scene.apply([a, b, c, d]);
  /* Tape order a d b c differs from the window list a b c d. */
  scene.ctx.currentWindow = d;

  scene.shortcut('FocusNext');
  assert.equal(scene.ctx.currentWindow, b);
  scene.shortcut('FocusPrev');
  scene.shortcut('FocusPrev');
  assert.equal(scene.ctx.currentWindow, a);
  scene.shortcut('FocusPrev');
  assert.equal(scene.ctx.currentWindow, c);
});

test('move left and right join the neighbor column', () => {
  const scene = buildScene();
  const [a, b, c] = scene.open(['a', 'b', 'c']);
  scene.ctx.currentWindow = b;

  assert.equal(scene.shortcut('MoveLeft'), true);
  assert.deepEqual(tape(scene.layout), [['a', 'b'], ['c']]);
  assert.deepEqual(plain(scene.layout.columns[0].heights), [0.5, 0.5]);

  assert.equal(scene.shortcut('MoveRight'), true);
  assert.deepEqual(tape(scene.layout), [['a'], ['c', 'b']]);
  scene.apply([a, b, c]);
  assert.equal(scene.layout.focusedId, 'b');
});

test('move past the tape end opens a new column only for a shared column', () => {
  const scene = buildScene();
  const [a, b] = scene.open(['a', 'b']);
  scene.ctx.currentWindow = b;
  scene.shortcut('MoveLeft');
  assert.deepEqual(tape(scene.layout), [['a', 'b']]);

  scene.ctx.currentWindow = b;
  assert.equal(scene.shortcut('MoveRight'), true);
  assert.deepEqual(tape(scene.layout), [['a'], ['b']]);
  assert.equal(scene.layout.columns[1].width, 0.5);

  /* Alone at the end: nothing to do here, the engine may change outputs. */
  assert.equal(scene.shortcut('MoveRight'), false);
  scene.ctx.currentWindow = a;
  assert.equal(scene.shortcut('MoveLeft'), false);
  scene.apply([a, b]);
});

test('move up and down swap windows inside the column', () => {
  const scene = buildScene();
  const [a, b] = scene.open(['a', 'b']);
  scene.ctx.currentWindow = b;
  scene.shortcut('MoveLeft');
  scene.ctx.currentWindow = b;
  scene.shortcut('GrowHeight');
  scene.shortcut('GrowHeight');
  /* b is the last window, so it grows at the expense of a above it. */
  const before = plain(scene.layout.columns[0].heights.map((h) => h.toFixed(2)));
  assert.deepEqual(before, ['0.40', '0.60']);

  assert.equal(scene.shortcut('MoveUp'), true);
  assert.deepEqual(tape(scene.layout), [['b', 'a']]);
  assert.deepEqual(
    plain(scene.layout.columns[0].heights.map((h) => h.toFixed(2))),
    ['0.60', '0.40'],
  );
  assert.equal(scene.shortcut('MoveUp'), false);
  scene.apply([a, b]);
  assert.deepEqual(scene.rect(b), [0, 0, 1000, 300]);
  assert.deepEqual(scene.rect(a), [0, 300, 1000, 200]);
});

test('window heights keep the 0.1 minimum', () => {
  const scene = buildScene();
  const [a, b] = scene.open(['a', 'b']);
  scene.ctx.currentWindow = b;
  scene.shortcut('MoveLeft');
  scene.ctx.currentWindow = a;
  for (let i = 0; i < 20; i++) scene.shortcut('ShrinkHeight');

  const heights = scene.layout.columns[0].heights;
  assert.equal(heights[0].toFixed(2), '0.10');
  assert.equal(heights[1].toFixed(2), '0.90');
  assert.equal(scene.shortcut('ShrinkHeight'), false);
});

test('swap column exchanges whole columns and wraps', () => {
  const scene = buildScene();
  const [a, b, c] = scene.open(['a', 'b', 'c']);
  scene.ctx.currentWindow = a;

  assert.equal(scene.shortcut('ScrollingSwapColumnRight'), true);
  assert.deepEqual(tape(scene.layout), [['b'], ['a'], ['c']]);
  scene.ctx.currentWindow = b;
  assert.equal(scene.shortcut('ScrollingSwapColumnLeft'), true);
  assert.deepEqual(tape(scene.layout), [['c'], ['a'], ['b']]);
  scene.apply([a, b, c]);
  assert.deepEqual(scene.rect(b), [500, 0, 500, 500]);
});

test('swap column stops at the ends without wrap_swapcol', () => {
  const scene = buildScene({ scrollingWrapSwapColumn: false });
  const [a] = scene.open(['a', 'b']);
  scene.ctx.currentWindow = a;

  assert.equal(scene.shortcut('ScrollingSwapColumnLeft'), false);
  assert.deepEqual(tape(scene.layout), [['a'], ['b']]);
});

test('grow and shrink width step the column width within 0.05..1', () => {
  const scene = buildScene();
  const [a, b] = scene.open(['a', 'b']);
  scene.ctx.currentWindow = b;

  scene.shortcut('GrowWidth');
  scene.apply([a, b]);
  assert.equal(scene.layout.columns[1].width, 0.55);
  /* Fit keeps the wider column fully in view. */
  assert.deepEqual(scene.rect(b), [450, 0, 550, 500]);

  for (let i = 0; i < 30; i++) scene.shortcut('ShrinkWidth');
  assert.equal(scene.layout.columns[1].width.toFixed(2), '0.05');
  assert.equal(scene.shortcut('ShrinkWidth'), false);
  for (let i = 0; i < 30; i++) scene.shortcut('GrowWidth');
  assert.equal(scene.layout.columns[1].width, 1);
});

test('increase and decrease cycle the preset widths', () => {
  const scene = buildScene();
  const [a, b] = scene.open(['a', 'b']);
  scene.ctx.currentWindow = b;
  const width = () => scene.layout.columns[1].width;

  scene.shortcut('Increase');
  assert.equal(width(), 0.667);
  scene.shortcut('Increase');
  assert.equal(width(), 1);
  scene.shortcut('Increase');
  assert.equal(width(), 0.333);
  scene.shortcut('Decrease');
  assert.equal(width(), 1);
  scene.shortcut('Decrease');
  assert.equal(width(), 0.667);

  /* A width between presets moves to the next one on either side. */
  scene.layout.columns[1].width = 0.6;
  scene.shortcut('Decrease');
  assert.equal(width(), 0.5);
  scene.apply([a, b]);
});

test('fit active gives the column the whole view', () => {
  const scene = buildScene();
  const [a, b, c] = scene.open(['a', 'b', 'c']);
  scene.ctx.currentWindow = b;
  scene.apply([a, b, c]);

  assert.equal(scene.shortcut('ScrollingFitActive'), true);
  scene.apply([a, b, c]);
  assert.equal(scene.layout.columns[1].width, 1);
  assert.deepEqual(scene.rect(b), [0, 0, 1000, 500]);
  assert.deepEqual(scene.rect(a), [-500, 0, 500, 500]);
  assert.deepEqual(scene.rect(c), [1000, 0, 500, 500]);
});

test('fit visible shares the view among the visible columns', () => {
  const scene = buildScene();
  const [a, b, c, d] = scene.open(['a', 'b', 'c', 'd']);
  scene.ctx.currentWindow = b;
  scene.shortcut('ScrollingCenterColumn');
  scene.apply([a, b, c, d]);
  /* The view shows half of a, all of b and half of c; d is out of view. */
  assert.equal(scene.layout.offset, 250);

  assert.equal(scene.shortcut('ScrollingFitVisible'), true);
  scene.apply([a, b, c, d]);
  const widths = plain(
    scene.layout.columns.map((column) => column.width.toFixed(3)),
  );
  assert.deepEqual(widths, ['0.333', '0.333', '0.333', '0.500']);
  assert.equal(scene.layout.offset, 0);
  assert.deepEqual(scene.rect(a), [0, 0, 333, 500]);
  assert.deepEqual(scene.rect(c), [667, 0, 333, 500]);
});

test('fit all shares the view among every column', () => {
  const scene = buildScene();
  const windows = scene.open(['a', 'b', 'c', 'd']);
  scene.ctx.currentWindow = windows[3];

  assert.equal(scene.shortcut('ScrollingFitAll'), true);
  scene.apply(windows);
  assert.equal(scene.layout.offset, 0);
  assert.deepEqual(
    windows.map((window) => scene.rect(window)),
    [
      [0, 0, 250, 500],
      [250, 0, 250, 500],
      [500, 0, 250, 500],
      [750, 0, 250, 500],
    ],
  );
  assert.equal(scene.placements.length, 0);
});

test('center column centers the focused column once', () => {
  const scene = buildScene();
  const [a, b, c] = scene.open(['a', 'b', 'c']);
  scene.ctx.currentWindow = b;

  assert.equal(scene.shortcut('ScrollingCenterColumn'), true);
  scene.apply([a, b, c]);
  assert.equal(scene.layout.offset, 250);
  assert.deepEqual(scene.rect(b), [250, 0, 500, 500]);

  /* The first column cannot scroll past the tape start. */
  scene.ctx.currentWindow = a;
  scene.shortcut('ScrollingCenterColumn');
  scene.apply([a, b, c]);
  assert.equal(scene.layout.offset, 0);
});

test('promote moves a window into its own column after the current one', () => {
  const scene = buildScene();
  const [a, b, c] = scene.open(['a', 'b', 'c']);
  scene.ctx.currentWindow = b;
  scene.shortcut('MoveLeft');
  assert.deepEqual(tape(scene.layout), [['a', 'b'], ['c']]);

  scene.ctx.currentWindow = a;
  assert.equal(scene.shortcut('ScrollingPromote'), true);
  assert.deepEqual(tape(scene.layout), [['b'], ['a'], ['c']]);
  assert.equal(scene.shortcut('ScrollingPromote'), false);
  scene.apply([a, b, c]);
});

test('consume or expel joins a lone window to its neighbor', () => {
  const scene = buildScene();
  const [a, b, c] = scene.open(['a', 'b', 'c']);
  scene.ctx.currentWindow = b;

  assert.equal(scene.shortcut('ScrollingConsumeOrExpelRight'), true);
  /* Consumed windows go to the bottom of the column. */
  assert.deepEqual(tape(scene.layout), [['a'], ['c', 'b']]);

  /* Now b shares a column: it is expelled to a new column on that side. */
  scene.ctx.currentWindow = b;
  assert.equal(scene.shortcut('ScrollingConsumeOrExpelLeft'), true);
  assert.deepEqual(tape(scene.layout), [['a'], ['b'], ['c']]);
  scene.ctx.currentWindow = c;
  scene.shortcut('ScrollingConsumeOrExpelLeft');
  scene.ctx.currentWindow = c;
  assert.equal(scene.shortcut('ScrollingConsumeOrExpelRight'), true);
  assert.deepEqual(tape(scene.layout), [['a'], ['b'], ['c']]);

  /* A lone window at the tape end has no neighbor to join. */
  assert.equal(scene.shortcut('ScrollingConsumeOrExpelRight'), false);
  scene.apply([a, b, c]);
});

test('shortcuts ignore floating and unknown windows', () => {
  const scene = buildScene();
  const [a] = scene.open(['a', 'b']);
  scene.ctx.currentWindow = null;
  assert.equal(scene.shortcut('FocusLeft'), false);

  a.state = 'Floating';
  scene.ctx.currentWindow = a;
  assert.equal(scene.shortcut('FocusRight'), false);
  assert.equal(scene.shortcut('Rotate'), false);
});

test('a shortcut focus does not ask the engine for a second pass', () => {
  const scene = buildScene();
  const [a, b, c] = scene.open(['a', 'b', 'c']);
  scene.ctx.currentWindow = b;
  scene.shortcut('FocusLeft');

  /* KWin reports the activation before the shortcut's own pass. */
  assert.equal(scene.layout.needsScrollTo('a'), false);
  scene.apply([a, b, c]);
  assert.equal(scene.layout.offset, 0);
});

test('mouse resize of the right edge changes the column width', () => {
  const scene = buildScene();
  const [a, b] = scene.open(['a', 'b']);
  const { RectDelta } = scene.api;
  scene.ctx.currentWindow = a;
  scene.apply([a, b]);

  scene.layout.adjust(scene.area, [a, b], a, new RectDelta(100, 0, 0, 0), 0);
  assert.equal(scene.layout.columns[0].width, 0.6);
  scene.apply([a, b]);
  assert.deepEqual(scene.rect(a), [0, 0, 600, 500]);

  /* The right edge stops at the end of the view. */
  scene.layout.adjust(scene.area, [a, b], b, new RectDelta(300, 0, 0, 0), 0);
  scene.apply([a, b]);
  assert.equal(scene.layout.columns[1].width, 0.5);
});

test('mouse resize of the left edge keeps the right edge in place', () => {
  const scene = buildScene();
  const [a, b, c] = scene.open(['a', 'b', 'c']);

  scene.layout.adjust(
    scene.area,
    [a, b, c],
    c,
    new scene.api.RectDelta(0, 100, 0, 0),
    0,
  );
  scene.apply([a, b, c]);
  assert.equal(scene.layout.columns[2].width, 0.6);
  assert.deepEqual(scene.rect(c), [400, 0, 600, 500]);
});

test('mouse resize of a window edge trades height with its neighbor', () => {
  const scene = buildScene();
  const [a, b] = scene.open(['a', 'b']);
  scene.ctx.currentWindow = b;
  scene.shortcut('MoveLeft');
  scene.apply([a, b]);

  scene.layout.adjust(
    scene.area,
    [a, b],
    a,
    new scene.api.RectDelta(0, 0, 100, 0),
    0,
  );
  scene.apply([a, b]);
  assert.deepEqual(scene.rect(a), [0, 0, 1000, 350]);
  assert.deepEqual(scene.rect(b), [0, 350, 1000, 150]);
});

test('dragging onto the edge of a column opens a new column there', () => {
  const scene = buildScene();
  const [a, b, c] = scene.open(['a', 'b', 'c']);
  const dragAction = {
    window: c,
    mousePointer: { x: 50, y: 250 },
    result: { isProcessed: false, isArrangeNeeded: false },
  };

  /* The pointer is in the left 30 % of b (at x 0..500 in the view). */
  scene.layout.drag(scene.ctx, dragAction);
  assert.equal(dragAction.result.isArrangeNeeded, true);
  assert.deepEqual(tape(scene.layout), [['a'], ['c'], ['b']]);

  /* The same zone again changes nothing. */
  dragAction.result.isArrangeNeeded = false;
  scene.layout.drag(scene.ctx, dragAction);
  assert.equal(dragAction.result.isArrangeNeeded, false);
  scene.apply([a, b, c]);
});

test('dragging onto the middle of a window stacks it in that column', () => {
  const scene = buildScene();
  const [a, b, c] = scene.open(['a', 'b', 'c']);
  const dragAction = {
    window: c,
    mousePointer: { x: 250, y: 100 },
    result: { isProcessed: false, isArrangeNeeded: false },
  };

  scene.layout.drag(scene.ctx, dragAction);
  assert.deepEqual(tape(scene.layout), [['a'], ['c', 'b']]);
  scene.apply([a, b, c]);
});

test('columns outside the view go where the engine places them', () => {
  const scene = buildScene();
  const [a, b, c] = scene.open(['a', 'b', 'c']);
  const parked = new scene.api.Rect(250, 500, 500, 500);
  scene.ctx.placeOutsideView = (window, rect) => {
    scene.placements.push([window.id, rect]);
    return parked;
  };

  scene.apply([a, b, c]);
  assert.equal(a.geometry, parked);
  assert.deepEqual(scene.rect(b), [0, 0, 500, 500]);
  /* needsScrollTo still looks at the tape position, not the parking spot. */
  assert.equal(scene.layout.needsScrollTo('a'), true);
});

test('a column with nowhere safe to go hides behind the focused window', () => {
  const scene = buildScene();
  const [a, b, c] = scene.open(['a', 'b', 'c']);
  scene.ctx.placeOutsideView = () => null;

  scene.apply([a, b, c]);
  assert.deepEqual(scene.rect(a), [500, 0, 500, 500]);
  assert.deepEqual(scene.raised, ['c']);
});

test('a partly visible column keeps its tape position on a lone output', () => {
  const scene = buildScene();
  const [a, b] = scene.open(['a', 'b']);
  scene.ctx.currentWindow = b;
  scene.shortcut('Increase');
  scene.apply([a, b]);

  /* b is 0.667 wide; a shows its right third and extends past the edge. */
  assert.deepEqual(scene.rect(b), [333, 0, 667, 500]);
  assert.deepEqual(scene.rect(a), [-167, 0, 500, 500]);
  assert.deepEqual(scene.placements.map(([id]) => id), ['a']);
});

test('scroll placement keeps the tape position on a lone output', () => {
  const { api } = buildScene();
  const own = new api.Rect(0, 0, 1920, 1080);
  const rect = new api.Rect(1920, 0, 960, 1080);

  assert.equal(api.placeScrolledRect(rect, own, []), rect);
});

test('scroll placement keeps a position no other output shows or claims', () => {
  const { api } = buildScene();
  const own = new api.Rect(0, 0, 1920, 1080);
  const right = new api.Rect(1920, 0, 1920, 1080);
  /* Off the left edge, away from the right-hand monitor. */
  const rect = new api.Rect(-960, 0, 960, 1080);

  assert.equal(api.placeScrolledRect(rect, own, [right]), rect);
});

test('scroll placement parks a column that would show on a neighbor', () => {
  const { api } = buildScene();
  const own = new api.Rect(0, 0, 1920, 1080);
  const right = new api.Rect(1920, 0, 1920, 1080);
  const rect = new api.Rect(1920, 0, 960, 1080);

  const placed = api.placeScrolledRect(rect, own, [right]);
  /* Below its own output, centered, same size. */
  assert.deepEqual(
    [placed.x, placed.y, placed.width, placed.height],
    [480, 1080, 960, 1080],
  );
});

test('scroll placement parks a partly visible column whose center is on a neighbor', () => {
  const { api } = buildScene();
  const own = new api.Rect(0, 0, 1920, 1080);
  const right = new api.Rect(1920, 0, 1920, 1080);
  const rect = new api.Rect(1600, 0, 960, 1080);

  assert.notEqual(api.placeScrolledRect(rect, own, [right]), rect);
});

test('scroll placement avoids a diagonal output that would claim the window', () => {
  const { api } = buildScene();
  const own = new api.Rect(0, 0, 1920, 1080);
  /* Below and to the right, touching only at the corner. */
  const diagonal = new api.Rect(1920, 1080, 1920, 1080);
  /* Far right of the own output, nearer to the diagonal one. */
  const rect = new api.Rect(3000, 600, 960, 1080);

  const placed = api.placeScrolledRect(rect, own, [diagonal]);
  assert.notEqual(placed, rect);
  /* The parking spot below the own output is free and nearest to it. */
  assert.deepEqual([placed.x, placed.y], [480, 1080]);
});

test('scroll placement tries above when an output sits below', () => {
  const { api } = buildScene();
  const own = new api.Rect(0, 0, 1920, 1080);
  const right = new api.Rect(1920, 0, 1920, 1080);
  const below = new api.Rect(0, 1080, 1920, 1080);
  const rect = new api.Rect(1920, 0, 960, 1080);

  const placed = api.placeScrolledRect(rect, own, [right, below]);
  assert.deepEqual([placed.x, placed.y], [480, -1080]);
});

test('scroll placement gives up when outputs surround the own one', () => {
  const { api } = buildScene();
  const own = new api.Rect(0, 0, 1000, 1000);
  const others = [
    new api.Rect(1000, 0, 1000, 1000),
    new api.Rect(-1000, 0, 1000, 1000),
    new api.Rect(0, 1000, 1000, 1000),
    new api.Rect(0, -1000, 1000, 1000),
  ];

  assert.equal(
    api.placeScrolledRect(new api.Rect(1000, 0, 500, 1000), own, others),
    null,
  );
});
