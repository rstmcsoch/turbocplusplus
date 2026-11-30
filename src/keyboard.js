// Virtual keyboard + keyboard routing for Turbo C++ Online.
//
// The virtual keyboard dispatches real KeyboardEvents to the emulator
// canvas so DOSBox receives genuine guest keystrokes (F1–F12, sticky
// Ctrl/Alt/Shift, arrows, symbols). Physical-keyboard routing keeps
// guest keys ahead of browser defaults (F1/F5/F10/F11/F12) while the
// IDE has focus, and reserves wrapper shortcuts for when focus is on
// the wrapper toolbar — never on the emulator canvas.

const KEYCODES = {
  Escape: 27, F1: 112, F2: 113, F3: 114, F4: 115, F5: 116, F6: 117,
  F7: 118, F8: 119, F9: 120, F10: 121, F11: 122, F12: 123,
  Backquote: 192, Digit1: 49, Digit2: 50, Digit3: 51, Digit4: 52, Digit5: 53,
  Digit6: 54, Digit7: 55, Digit8: 56, Digit9: 57, Digit0: 48,
  Minus: 189, Equal: 187, Backspace: 8, Tab: 9,
  BracketLeft: 219, BracketRight: 221, Backslash: 220,
  Semicolon: 186, Quote: 222, Enter: 13,
  Comma: 188, Period: 190, Slash: 191,
  ShiftLeft: 16, ControlLeft: 17, AltLeft: 18, Space: 32,
  Insert: 45, Delete: 46, Home: 36, End: 35, PageUp: 33, PageDown: 34,
  ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40,
};

function keyCodeFor(code, key) {
  if (KEYCODES[code] !== undefined) return KEYCODES[code];
  if (/^Key[A-Z]$/.test(code)) return code.charCodeAt(3);
  if (key && key.length === 1) return key.toUpperCase().charCodeAt(0);
  return 0;
}

function makeKeyEvent(type, { key, code, ctrl, alt, shift }) {
  const ev = new KeyboardEvent(type, {
    key,
    code,
    ctrlKey: !!ctrl,
    altKey: !!alt,
    shiftKey: !!shift,
    bubbles: true,
    cancelable: true,
    composed: true,
  });
  const kc = keyCodeFor(code, key);
  try {
    Object.defineProperty(ev, 'keyCode', { value: kc });
    Object.defineProperty(ev, 'which', { value: kc });
  } catch {
    /* read-only in some browsers — `code`/`key` still delivered */
  }
  return ev;
}

export function emulatorCanvas() {
  return document.querySelector('#emu-mount canvas');
}

export function focusEmulator() {
  const c = emulatorCanvas();
  if (c) {
    try {
      c.focus({ preventScroll: true });
    } catch {
      c.focus();
    }
  }
}

// Layout: [label, key, code, opts]
const LAYOUT = [
  [
    ['Esc', 'Escape', 'Escape'],
    ['F1', 'F1', 'F1'], ['F2', 'F2', 'F2'], ['F3', 'F3', 'F3'], ['F4', 'F4', 'F4'],
    ['F5', 'F5', 'F5'], ['F6', 'F6', 'F6'], ['F7', 'F7', 'F7'], ['F8', 'F8', 'F8'],
    ['F9', 'F9', 'F9'], ['F10', 'F10', 'F10'], ['F11', 'F11', 'F11'], ['F12', 'F12', 'F12'],
  ],
  [
    ['`', '`', 'Backquote'],
    ['1', '1', 'Digit1'], ['2', '2', 'Digit2'], ['3', '3', 'Digit3'], ['4', '4', 'Digit4'],
    ['5', '5', 'Digit5'], ['6', '6', 'Digit6'], ['7', '7', 'Digit7'], ['8', '8', 'Digit8'],
    ['9', '9', 'Digit9'], ['0', '0', 'Digit0'],
    ['-', '-', 'Minus'], ['=', '=', 'Equal'],
    ['⌫', 'Backspace', 'Backspace', { wide: true }],
  ],
  [
    ['Tab', 'Tab', 'Tab', { wide: true }],
    ['Q', 'q', 'KeyQ'], ['W', 'w', 'KeyW'], ['E', 'e', 'KeyE'], ['R', 'r', 'KeyR'],
    ['T', 't', 'KeyT'], ['Y', 'y', 'KeyY'], ['U', 'u', 'KeyU'], ['I', 'i', 'KeyI'],
    ['O', 'o', 'KeyO'], ['P', 'p', 'KeyP'],
    ['[', '[', 'BracketLeft'], [']', ']', 'BracketRight'], ['\\', '\\', 'Backslash'],
  ],
  [
    ['Ctrl', 'Control', 'ControlLeft', { mod: 'ctrl', wide: true }],
    ['A', 'a', 'KeyA'], ['S', 's', 'KeyS'], ['D', 'd', 'KeyD'], ['F', 'f', 'KeyF'],
    ['G', 'g', 'KeyG'], ['H', 'h', 'KeyH'], ['J', 'j', 'KeyJ'], ['K', 'k', 'KeyK'],
    ['L', 'l', 'KeyL'], [';', ';', 'Semicolon'], ["'", "'", 'Quote'],
    ['⏎', 'Enter', 'Enter', { wide: true }],
  ],
  [
    ['Shift', 'Shift', 'ShiftLeft', { mod: 'shift', wide: true }],
    ['Z', 'z', 'KeyZ'], ['X', 'x', 'KeyX'], ['C', 'c', 'KeyC'], ['V', 'v', 'KeyV'],
    ['B', 'b', 'KeyB'], ['N', 'n', 'KeyN'], ['M', 'm', 'KeyM'],
    [',', ',', 'Comma'], ['.', '.', 'Period'], ['/', '/', 'Slash'],
    ['↑', 'ArrowUp', 'ArrowUp'], ['↓', 'ArrowDown', 'ArrowDown'],
  ],
  [
    ['Alt', 'Alt', 'AltLeft', { mod: 'alt', wide: true }],
    ['{', '{', 'BracketLeft', { shift: true }],
    ['}', '}', 'BracketRight', { shift: true }],
    ['(', '(', 'Digit9', { shift: true }],
    [')', ')', 'Digit0', { shift: true }],
    ['Space', ' ', 'Space', { space: true }],
    ['←', 'ArrowLeft', 'ArrowLeft'], ['→', 'ArrowRight', 'ArrowRight'],
    ['PgUp', 'PageUp', 'PageUp'], ['PgDn', 'PageDown', 'PageDown'],
    ['Home', 'Home', 'Home'], ['End', 'End', 'End'],
    ['Ins', 'Insert', 'Insert'], ['Del', 'Delete', 'Delete'],
  ],
];

export function createVirtualKeyboard(dock) {
  dock.innerHTML = '';
  const sticky = { ctrl: false, alt: false, shift: false };
  const modButtons = {};

  function dispatch(type, keyDef, mods) {
    const canvas = emulatorCanvas();
    if (!canvas) return;
    const ev = makeKeyEvent(type, {
      key: keyDef[1],
      code: keyDef[2],
      ctrl: mods.ctrl,
      alt: mods.alt,
      shift: mods.shift || !!keyDef[3]?.shift,
    });
    canvas.dispatchEvent(ev);
  }

  function releaseSticky() {
    for (const m of ['ctrl', 'alt', 'shift']) {
      if (sticky[m] && modButtons[m]) {
        const def = modButtons[m].dataset;
        dispatch('keyup', [def.label, def.key, def.code], { ctrl: false, alt: false, shift: false });
        sticky[m] = false;
        modButtons[m].classList.remove('active');
        modButtons[m].setAttribute('aria-pressed', 'false');
      }
    }
  }

  for (const rowDef of LAYOUT) {
    const row = document.createElement('div');
    row.className = 'vkb-row';
    for (const keyDef of rowDef) {
      const [label, key, code, opts = {}] = keyDef;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vkb-key' + (opts.wide ? ' wide' : '') + (opts.space ? ' space' : '') + (opts.mod ? ' mod' : '');
      btn.textContent = label;
      btn.dataset.label = label;
      btn.dataset.key = key;
      btn.dataset.code = code;
      btn.setAttribute('aria-label', `Send ${label} to Turbo C++`);
      // Prevent focus steal / scroll on touch.
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        btn.classList.add('pressed');
        if (opts.mod) {
          const m = opts.mod;
          sticky[m] = !sticky[m];
          btn.classList.toggle('active', sticky[m]);
          btn.setAttribute('aria-pressed', String(sticky[m]));
          if (sticky[m]) {
            dispatch('keydown', keyDef, { ctrl: false, alt: false, shift: false });
          } else {
            dispatch('keyup', keyDef, { ctrl: false, alt: false, shift: false });
          }
        } else {
          dispatch('keydown', keyDef, sticky);
        }
      });
      const up = (e) => {
        e.preventDefault();
        btn.classList.remove('pressed');
        if (!opts.mod) {
          dispatch('keyup', keyDef, sticky);
          // Sticky modifiers are consumed by the next real key.
          releaseSticky();
          focusEmulator();
        }
      };
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('pointerleave', () => btn.classList.remove('pressed'));
      if (opts.mod) {
        modButtons[opts.mod] = btn;
        btn.setAttribute('aria-pressed', 'false');
      }
      row.appendChild(btn);
    }
    dock.appendChild(row);
  }

  return { releaseSticky };
}

// Physical-keyboard routing. Returns an uninstall function.
export function installKeyRouting({ onWrapperSave } = {}) {
  const RESERVED = new Set(['F1', 'F5', 'F10', 'F11', 'F12']);

  function handler(e) {
    const ideActive = document.body.dataset.state === 'ide';
    if (!ideActive) return;
    const target = e.target;
    const inEmu = target && target.closest && target.closest('#emu-mount');
    if (inEmu) {
      // Guest owns the keyboard. Only block browser defaults so the
      // guest key still reaches DOSBox (propagation is NOT stopped).
      if (RESERVED.has(e.key) || e.key === 'F9' && e.ctrlKey) {
        e.preventDefault();
      }
      return;
    }
    // Focus is on the wrapper toolbar / dialogs: wrapper shortcuts only.
    if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
      e.preventDefault();
      if (onWrapperSave) onWrapperSave();
    }
  }

  document.addEventListener('keydown', handler, true);
  return () => document.removeEventListener('keydown', handler, true);
}
