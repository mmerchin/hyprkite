/*
    SPDX-FileCopyrightText: 2026 Krohnkite contributors

    SPDX-License-Identifier: MIT
*/

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const ROOT = path.resolve(__dirname, '..');

/* The pointer master checkbox owns every option in this list: each one is a
 * dependent checkbox in the UI and is read with the same default as the XML. */
const SUBOPTIONS = [
  { key: 'movePointerOnFocusShortcutsOnly', def: 'true' },
  { key: 'movePointerOnResize', def: 'true' },
  { key: 'movePointerOnWindowOpenClose', def: 'false' },
];

for (const { key, def } of SUBOPTIONS) {
  test(`${key} is wired through xml, ui, ConfigVariables and kwinconfig`, () => {
    const xml = fs.readFileSync(path.join(ROOT, 'res/config.xml'), 'utf8');
    const ui = fs.readFileSync(path.join(ROOT, 'res/config.ui'), 'utf8');
    const types = fs.readFileSync(path.join(ROOT, 'src/_types.ts'), 'utf8');
    const common = fs.readFileSync(path.join(ROOT, 'src/common.ts'), 'utf8');
    const kwinconfig = fs.readFileSync(
      path.join(ROOT, 'src/driver/kwinconfig.ts'),
      'utf8',
    );

    assert.match(
      xml,
      new RegExp(
        `<entry name="${key}" type="Bool">\\s*` +
          `<label>[^<]+</label>\\s*<default>${def}</default>\\s*</entry>`,
      ),
      key,
    );

    const checkboxBlock = ui.match(
      new RegExp(`<widget class="QCheckBox" name="kcfg_${key}">[\\s\\S]*?</widget>`),
    );
    assert.ok(checkboxBlock, `kcfg_${key} checkbox missing`);
    assert.match(
      checkboxBlock[0],
      /<property name="enabled">\s*<bool>false<\/bool>\s*<\/property>/,
      'dependent option must start disabled',
    );
    assert.match(
      checkboxBlock[0],
      /<property name="text">\s*<string>[^<]+<\/string>\s*<\/property>/,
      'checkbox text missing',
    );

    assert.match(
      ui,
      new RegExp(
        `<connection>\\s*<sender>kcfg_movePointerOnFocus</sender>\\s*` +
          `<signal>toggled\\(bool\\)</signal>\\s*` +
          `<receiver>kcfg_${key}</receiver>\\s*` +
          `<slot>setEnabled\\(bool\\)</slot>\\s*</connection>`,
      ),
      'dependent option must follow its parent checkbox',
    );

    assert.match(types, new RegExp(`\\b${key}: "${key}"`));
    assert.match(common, new RegExp(`\\b${key}: boolean;`));
    assert.match(
      kwinconfig,
      new RegExp(`readConfig\\(\\s*"${key}",\\s*${def},?\\s*\\)`),
      'config entry must be read with the same default as config.xml',
    );
  });
}

test('the new-window position combo box matches the config array', () => {
  const ui = fs.readFileSync(path.join(ROOT, 'res/config.ui'), 'utf8');
  const kwinconfig = fs.readFileSync(
    path.join(ROOT, 'src/driver/kwinconfig.ts'),
    'utf8',
  );

  const combo = ui.match(
    /<widget class="QComboBox" name="kcfg_newWindowPosition">[\s\S]*?<\/widget>/,
  );
  assert.ok(combo, 'kcfg_newWindowPosition combo box missing');

  /* The selected index is stored as an int, so the UI order must be exactly
   * the order of the lookup array, or every entry would shift. */
  const labels = [...combo[0].matchAll(/<string>([^<]+)<\/string>/g)].map(
    (match) => match[1],
  );
  assert.deepEqual(labels, [
    'Last',
    'First',
    'Second',
    'Before Focus',
    'After Focus',
  ]);

  const values = kwinconfig.match(
    /\(\[("(?:last|first|second|before_focus|after_focus)",?\s*)+\] as const\)/,
  );
  assert.ok(values, 'newWindowPosition value array missing');
  assert.deepEqual(
    [...values[0].matchAll(/"([a-z_]+)"/g)].map((match) => match[1]),
    ['last', 'first', 'second', 'before_focus', 'after_focus'],
  );
});

test('the pointer master option gates every kind of move', () => {
  const driver = fs.readFileSync(
    path.join(ROOT, 'src/driver/kwindriver.ts'),
    'utf8',
  );

  /* Presence checks only: the shared gate must drop every request when the
   * master checkbox is off, otherwise the sub-options would act on their own. */
  assert.match(driver, /if \(!CONFIG\.movePointerOnFocus\) return false;/);
  assert.match(driver, /if \(!CONFIG\.movePointerOnResize\) return false;/);
  assert.match(
    driver,
    /!CONFIG\.movePointerOnFocusShortcutsOnly \|\|\s*CONFIG\.movePointerOnWindowOpenClose/,
  );
});

/* Dwindle (BTree) options: every one defaults to the behaviour BTree had
 * before the option existed. */
const BTREE_OPTIONS = [
  { key: 'binaryTreeDefaultSplitRatio', type: 'Double', def: '0.5', widget: 'QDoubleSpinBox' },
  { key: 'binaryTreeSplitWidthMultiplier', type: 'Double', def: '1.0', widget: 'QDoubleSpinBox' },
  { key: 'binaryTreeForceSplit', type: 'Int', def: '0', widget: 'QComboBox' },
  { key: 'binaryTreeSmartSplit', type: 'Bool', def: 'false', widget: 'QCheckBox' },
  { key: 'learnRefusedMinSize', type: 'Bool', def: 'true', widget: 'QCheckBox' },
  { key: 'clipOversizedWindows', type: 'Bool', def: 'true', widget: 'QCheckBox' },
  { key: 'binaryTreeSplitUnderPointer', type: 'Bool', def: 'false', widget: 'QCheckBox' },
  { key: 'binaryTreePreserveSplit', type: 'Bool', def: 'false', widget: 'QCheckBox' },
  { key: 'binaryTreeSmartResizing', type: 'Bool', def: 'false', widget: 'QCheckBox' },
  { key: 'binaryTreePermanentDirectionOverride', type: 'Bool', def: 'false', widget: 'QCheckBox' },
];

for (const { key, type, def, widget } of BTREE_OPTIONS) {
  test(`${key} is wired through xml, ui, ConfigVariables and kwinconfig`, () => {
    const xml = fs.readFileSync(path.join(ROOT, 'res/config.xml'), 'utf8');
    const ui = fs.readFileSync(path.join(ROOT, 'res/config.ui'), 'utf8');
    const types = fs.readFileSync(path.join(ROOT, 'src/_types.ts'), 'utf8');
    const common = fs.readFileSync(path.join(ROOT, 'src/common.ts'), 'utf8');
    const kwinconfig = fs.readFileSync(
      path.join(ROOT, 'src/driver/kwinconfig.ts'),
      'utf8',
    );

    assert.match(
      xml,
      new RegExp(
        `<entry name="${key}" type="${type}">\\s*` +
          `<label>[^<]+</label>\\s*<default>${def}</default>\\s*</entry>`,
      ),
      key,
    );
    assert.match(ui, new RegExp(`<widget class="${widget}" name="kcfg_${key}">`));
    assert.match(types, new RegExp(`\\b${key}: "${key}"`));
    assert.match(common, new RegExp(`\\b${key}: `));
    assert.match(
      kwinconfig,
      new RegExp(`readConfig\\(\\s*"${key}",\\s*${def},?\\s*\\)`),
      'config entry must be read with the same default as config.xml',
    );
  });
}

test('the BTree new-window side combo box matches the config array', () => {
  const ui = fs.readFileSync(path.join(ROOT, 'res/config.ui'), 'utf8');
  const kwinconfig = fs.readFileSync(
    path.join(ROOT, 'src/driver/kwinconfig.ts'),
    'utf8',
  );

  const combo = ui.match(
    /<widget class="QComboBox" name="kcfg_binaryTreeForceSplit">[\s\S]*?<\/widget>/,
  );
  assert.ok(combo, 'kcfg_binaryTreeForceSplit combo box missing');
  const labels = [...combo[0].matchAll(/<item>\s*<property name="text">\s*<string>([^<]+)<\/string>/g)].map(
    (match) => match[1],
  );
  assert.deepEqual(labels, [
    'New window position',
    'Pointer side',
    'First (left/top)',
    'Second (right/bottom)',
  ]);

  const values = kwinconfig.match(
    /\(\[("(?:position|pointer|first|second)",?\s*)+\] as const\)/,
  );
  assert.ok(values, 'binaryTreeForceSplit value array missing');
  assert.deepEqual(
    [...values[0].matchAll(/"([a-z_]+)"/g)].map((match) => match[1]),
    ['position', 'pointer', 'first', 'second'],
  );
});

test('the dwindle shortcuts are registered without a default key', () => {
  const types = fs.readFileSync(path.join(ROOT, 'src/_types.ts'), 'utf8');
  const shortcutMap = fs.readFileSync(
    path.join(ROOT, 'src/driver/kwinshortcut.ts'),
    'utf8',
  );
  const qml = fs.readFileSync(path.join(ROOT, 'res/shortcuts.qml'), 'utf8');
  const ui = fs.readFileSync(path.join(ROOT, 'res/config.ui'), 'utf8');

  for (const action of [
    'IncreaseSplitRatio',
    'DecreaseSplitRatio',
    'PreselectLeft',
    'PreselectRight',
    'PreselectUp',
    'PreselectDown',
    'PreselectClear',
    'SwapSplit',
    'MoveToRoot',
    'TogglePseudotile',
  ]) {
    const handler = `${action.charAt(0).toLowerCase()}${action.slice(1)}`;
    assert.match(types, new RegExp(`\\b${action}: "${action}"`), action);
    assert.match(
      shortcutMap,
      new RegExp(
        `${action}SC: \\{\\s*defaultAction: PlasmyrAction\\.${action},\\s*` +
          `defaultRegisterAction: null,\\s*\\}`,
      ),
      action,
    );
    assert.match(
      qml,
      new RegExp(
        `id: ${handler};\\s*name: "Plasmyr${action}";\\s*` +
          `text: "[^"]+";\\s*sequence: "";`,
      ),
      `${action} must have no default key`,
    );
    assert.match(
      qml,
      new RegExp(`\\{ name: "${action}SC", hdl: ${handler} \\}`),
      action,
    );
    assert.match(ui, new RegExp(`<string>${action}</string>`), action);
    assert.match(ui, new RegExp(`<string>${action}SC</string>`), action);
  }
});

test('Support tab links to Buy Me a Coffee and shows its QR code', () => {
  const ui = fs.readFileSync(path.join(ROOT, 'res/config.ui'), 'utf8');
  const tab = ui.match(/<widget class="QWidget" name="_9_supportTab">[\s\S]*?<\/layout>\s*<\/widget>/);
  assert.ok(tab, 'support tab missing');
  assert.match(tab[0], /href=&quot;https:\/\/buymeacoffee\.com\/merchin&quot;/);
  assert.match(tab[0], /<property name="openExternalLinks">\s*<bool>true<\/bool>/);
  assert.match(tab[0], /name="supportQrCode">[\s\S]*?<string notr="true">[^<]*data:image\/png;base64,/);
});
