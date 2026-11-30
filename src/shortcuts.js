// Verified shortcut inventory for Turbo C++ Online.
// Every row is cross-checked against the original Turbo C++ 3.0
// documentation (User's Guide / IDE help). Where the original has no
// default shortcut, the menu path is shown instead of an invented key.
// `set` marks command-set applicability: 'both' | 'cua' | 'alternate'.

export const SHORTCUT_SECTIONS = [
  {
    id: 'general',
    title: '1. Turbo C++ general shortcuts',
    intro: 'Core IDE commands. Verified against the Turbo C++ 3.0 help reference.',
    rows: [
      { keys: ['F1'], action: 'Help', set: 'both' },
      { keys: ['F2'], action: 'Save file', set: 'both' },
      { keys: ['F3'], action: 'Open file', note: 'Also searches for the word at the cursor when the editor has focus.', set: 'both' },
      { keys: ['F4'], action: 'Go to Cursor (run to cursor)', set: 'both' },
      { keys: ['F5'], action: 'Zoom active window', set: 'both' },
      { keys: ['F6'], action: 'Next Window', set: 'both' },
      { keys: ['F7'], action: 'Trace Into (debug)', set: 'both' },
      { keys: ['F8'], action: 'Step Over (debug)', set: 'both' },
      { keys: ['F9'], action: 'Make Project', set: 'both' },
      { keys: ['F10'], action: 'Activate Menu Bar', set: 'both' },
      { keys: ['Ctrl', 'F9'], action: 'Run Program', note: 'Guest key — always reaches Turbo C++. Never use it to terminate the emulator.', set: 'both' },
      { keys: ['Ctrl', 'Ins'], action: 'Copy', set: 'both' },
      { keys: ['Shift', 'Del'], action: 'Cut', set: 'both' },
      { keys: ['Shift', 'Ins'], action: 'Paste', set: 'both' },
      { keys: ['Ctrl', 'Del'], action: 'Clear', set: 'both' },
      { keys: ['Alt', 'Backspace'], action: 'Undo', set: 'both' },
      { keys: ['Alt', 'Shift', 'Backspace'], action: 'Redo', set: 'both' },
      { keys: ['Alt', 'X'], action: 'Quit', note: 'Alternate command set.', set: 'alternate' },
      { keys: ['Alt', 'F4'], action: 'Quit', note: 'CUA command set (default).', set: 'cua' },
    ],
  },
  {
    id: 'editor',
    title: '2. Turbo C++ editor shortcuts',
    intro: 'Text-editor navigation and editing. The complete editor reference is in IDE Help (F1).',
    rows: [
      { keys: ['↑', '↓', '←', '→'], action: 'Move cursor', set: 'both' },
      { keys: ['Home', 'End'], action: 'Start / end of line', set: 'both' },
      { keys: ['PgUp', 'PgDn'], action: 'Scroll up / down', set: 'both' },
      { keys: ['Ctrl', 'Home'], action: 'Start of file', set: 'both' },
      { keys: ['Ctrl', 'End'], action: 'End of file', set: 'both' },
      { keys: ['Ctrl', '←'], action: 'Word left', set: 'both' },
      { keys: ['Ctrl', '→'], action: 'Word right', set: 'both' },
      { keys: ['Ctrl', '↑'], action: 'Scroll up', set: 'both' },
      { keys: ['Ctrl', '↓'], action: 'Scroll down', set: 'both' },
      { keys: ['Ins'], action: 'Toggle Insert / Overwrite', set: 'both' },
      { keys: ['Del'], action: 'Delete character right', set: 'both' },
      { keys: ['Backspace'], action: 'Delete character left', set: 'both' },
      { keys: ['Ctrl', 'Y'], action: 'Delete line', set: 'both' },
      { keys: ['Ctrl', 'Ins'], action: 'Copy (see §1)', set: 'both' },
      { keys: ['Shift', 'Del'], action: 'Cut (see §1)', set: 'both' },
      { keys: ['Shift', 'Ins'], action: 'Paste (see §1)', set: 'both' },
    ],
  },
  {
    id: 'menus',
    title: '3. Turbo C++ menu navigation',
    intro: 'Navigate the original IDE menus without a mouse.',
    rows: [
      { keys: ['F10'], action: 'Activate Menu Bar', set: 'both' },
      { keys: ['Alt', '+ letter'], action: 'Open menu with underlined letter (e.g. Alt+F = File)', set: 'both' },
      { keys: ['←', '→'], action: 'Move between menus', set: 'both' },
      { keys: ['↑', '↓'], action: 'Move between menu items', set: 'both' },
      { keys: ['Enter'], action: 'Select highlighted item', set: 'both' },
      { keys: ['Esc'], action: 'Close menu / cancel dialog', set: 'both' },
      { keys: ['Click'], action: 'Open menu or select item with mouse', set: 'both' },
      { keys: ['Click + drag'], action: 'Drag across menus, release to select', set: 'both' },
    ],
  },
  {
    id: 'compile',
    title: '4. Turbo C++ compile & run shortcuts',
    intro: 'Compile, make and run. Menu paths shown where the original has no default shortcut.',
    rows: [
      { keys: ['Alt', 'F9'], action: 'Compile to Object (Compile menu)', set: 'both' },
      { keys: ['F9'], action: 'Make Project', set: 'both' },
      { keys: ['Ctrl', 'F9'], action: 'Run Program', set: 'both' },
      { keys: ['Ctrl', 'F2'], action: 'Program Reset (Run menu)', set: 'both' },
      { keys: ['F4'], action: 'Go to Cursor (Run menu)', set: 'both' },
      { keys: ['Menu'], action: 'Run → Arguments — no default shortcut; use the menu', set: 'both' },
      { keys: ['Menu'], action: 'Compile → Link / Build All / Information / Remove Messages — menu only', set: 'both' },
    ],
  },
  {
    id: 'debug',
    title: '5. Turbo C++ debugging shortcuts',
    intro: 'Debugger commands. Only F7/F8 have verified default shortcuts; the rest are menu commands.',
    rows: [
      { keys: ['F7'], action: 'Trace Into', set: 'both' },
      { keys: ['F8'], action: 'Step Over', set: 'both' },
      { keys: ['F4'], action: 'Go to Cursor', set: 'both' },
      { keys: ['Menu'], action: 'Debug → Toggle Breakpoint', set: 'both' },
      { keys: ['Menu'], action: 'Debug → Breakpoints', set: 'both' },
      { keys: ['Menu'], action: 'Debug → Evaluate / Modify', set: 'both' },
      { keys: ['Menu'], action: 'Debug → Call Stack', set: 'both' },
      { keys: ['Menu'], action: 'Debug → Watches / Add Watch / Delete Watch / Edit Watch', set: 'both' },
      { keys: ['Menu'], action: 'Debug → Inspect', set: 'both' },
    ],
  },
  {
    id: 'windows',
    title: '6. Turbo C++ window management',
    intro: 'Manage IDE windows (Edit, Message, Output, Watch, …).',
    rows: [
      { keys: ['F5'], action: 'Zoom active window', set: 'both' },
      { keys: ['F6'], action: 'Next Window', set: 'both' },
      { keys: ['Menu'], action: 'Window → Window List', set: 'both' },
      { keys: ['Menu'], action: 'Window → Close Window', set: 'both' },
      { keys: ['Menu'], action: 'Window → Tile', set: 'both' },
      { keys: ['Menu'], action: 'Window → User Screen (DOS output)', set: 'both' },
      { keys: ['Menu'], action: 'Window → Size / Move', set: 'both' },
    ],
  },
  {
    id: 'help',
    title: '7. Turbo C++ help shortcuts',
    intro: 'Built-in IDE help system.',
    rows: [
      { keys: ['F1'], action: 'Context-sensitive Help', set: 'both' },
      { keys: ['Menu'], action: 'Help → Help Contents', set: 'both' },
      { keys: ['Menu'], action: 'Help → Help Index', set: 'both' },
      { keys: ['Menu'], action: 'Help → Topic Search', set: 'both' },
      { keys: ['Menu'], action: 'Help → Previous Help Topic', set: 'both' },
    ],
  },
  {
    id: 'dosbox',
    title: '8. DOSBox native shortcuts',
    intro: 'Classic DOSBox reference. In this website the emulator functions are also on the wrapper toolbar (Fullscreen, Restart, Scaling), so conflicting keys are never required. Guest (Turbo C++) keys always win.',
    rows: [
      { keys: ['Alt', 'Enter'], action: 'Toggle fullscreen', set: 'both' },
      { keys: ['Ctrl', 'F1'], action: 'Open keymapper', note: 'DOSBox emulator key — not a Turbo C++ key.', set: 'both' },
      { keys: ['Ctrl', 'F4'], action: 'Cycle disk images / update drive cache', set: 'both' },
      { keys: ['Ctrl', 'F5'], action: 'Screenshot', set: 'both' },
      { keys: ['Ctrl', 'F6'], action: 'Audio recording', set: 'both' },
      { keys: ['Ctrl', 'F7'], action: 'Decrease frameskip', set: 'both' },
      { keys: ['Ctrl', 'F8'], action: 'Increase frameskip', set: 'both' },
      { keys: ['Ctrl', 'F9'], action: 'Terminate DOSBox (classic)', note: '⚠ Conflicts with Turbo C++ Run (Ctrl+F9). Ctrl+F9 routing depends on the browser and emulator; use the virtual keyboard or Turbo C++ Run menu if intercepted.', set: 'both' },
      { keys: ['Ctrl', 'F10'], action: 'Capture / release mouse', set: 'both' },
      { keys: ['Ctrl', 'F11'], action: 'Decrease emulator speed', set: 'both' },
      { keys: ['Ctrl', 'F12'], action: 'Increase emulator speed', set: 'both' },
      { keys: ['Alt', 'F12'], action: 'Fast-forward / unlock speed', set: 'both' },
    ],
  },
  {
    id: 'mobile',
    title: '9. Mobile virtual keyboard',
    intro: 'The IDE toolbar “Keyboard” button shows a docked virtual keyboard with every key Turbo C++ needs.',
    rows: [
      { keys: ['A–Z', '0–9'], action: 'Letters, numbers, symbols, Space, Enter, Backspace, Tab, Esc', set: 'both' },
      { keys: ['Ctrl', 'Alt', 'Shift'], action: 'Sticky modifiers — tap once, they stay active for the next key (e.g. Ctrl+F9, Alt+X)', set: 'both' },
      { keys: ['F1–F12'], action: 'All function keys', set: 'both' },
      { keys: ['↑↓←→'], action: 'Arrow keys + Home, End, PgUp, PgDn, Ins, Del', set: 'both' },
      { keys: ['{}()[];:\'"\\/|~'], action: 'Brackets, braces, quotes, backslash, pipe, tilde', set: 'both' },
      { keys: ['Landscape'], action: 'Recommended for the full IDE; portrait remains usable', set: 'both' },
    ],
  },
  {
    id: 'devices',
    title: '10. Device-specific keyboard instructions',
    intro: 'Turbo C++ runs in a DOS guest, so guest shortcuts are identical on every host. Only host-side labels and instructions change.',
    rows: [
      { keys: ['Windows'], action: 'Ctrl, Alt, Shift, F-keys. Press Fn / Fn-lock if F-keys are media keys.', set: 'both' },
      { keys: ['macOS'], action: 'Command, Control, Option, Shift, F-keys. Press Fn or enable standard F-keys in System Settings. Guest shortcuts unchanged.', set: 'both' },
      { keys: ['Linux'], action: 'Ctrl, Alt, Shift, F-keys. Common layouts supported.', set: 'both' },
      { keys: ['Android / iOS / iPadOS'], action: 'Touch virtual keyboard + optional physical keyboard.', set: 'both' },
      { keys: ['ChromeOS'], action: 'Ctrl, Alt, Shift, F-keys; virtual keyboard in tablet mode.', set: 'both' },
    ],
  },
  {
    id: 'commandsets',
    title: '11. Command sets: CUA, Alternate (and “Native”)',
    intro: 'Turbo C++ 3.0 offers two command sets, chosen in Options → Environment → Command Set. There is no separate “Native” set in Turbo C++ 3.0 — the default is CUA. Do not confuse the IDE command set with host-OS shortcuts.',
    rows: [
      { keys: ['CUA (default)'], action: 'Alt+F4 = Quit. Standard CUA-style accelerators shown in menus.', set: 'cua' },
      { keys: ['Alternate'], action: 'Alt+X = Quit. Classic Turbo-style accelerators shown in menus.', set: 'alternate' },
      { keys: ['All other keys'], action: 'F1–F10, Ctrl+F9, clipboard and editor keys are identical in both sets (see §1).', set: 'both' },
    ],
  },
];

export function renderShortcuts(container, filter = '') {
  const q = filter.trim().toLowerCase();
  container.innerHTML = '';
  let visible = 0;
  for (const section of SHORTCUT_SECTIONS) {
    const rows = section.rows.filter((r) => {
      if (!q) return true;
      const hay = `${r.keys.join(' ')} ${r.action} ${r.note || ''} ${section.title}`.toLowerCase();
      return hay.includes(q);
    });
    if (!rows.length) continue;
    visible += rows.length;
    const wrap = document.createElement('div');
    wrap.className = 'shortcut-section';
    const h = document.createElement('h3');
    h.textContent = section.title;
    wrap.appendChild(h);
    if (section.intro) {
      const p = document.createElement('p');
      p.textContent = section.intro;
      wrap.appendChild(p);
    }
    const table = document.createElement('table');
    table.className = 'shortcut-table';
    const thead = document.createElement('thead');
    thead.innerHTML = '<tr><th scope="col">Shortcut</th><th scope="col">Action</th></tr>';
    table.appendChild(thead);
    const tbody = document.createElement('tbody');
    for (const r of rows) {
      const tr = document.createElement('tr');
      const tdK = document.createElement('td');
      for (const k of r.keys) {
        const el = document.createElement('kbd');
        el.textContent = k;
        tdK.appendChild(el);
        tdK.appendChild(document.createTextNode(' '));
      }
      const tdA = document.createElement('td');
      tdA.textContent = r.action;
      if (r.note) {
        const note = document.createElement('div');
        note.style.color = 'var(--text-2)';
        note.style.fontSize = '0.85em';
        note.textContent = r.note;
        tdA.appendChild(note);
      }
      tr.append(tdK, tdA);
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    wrap.appendChild(table);
    container.appendChild(wrap);
  }
  return visible;
}
