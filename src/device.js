// Device / OS profile detection and presentation.
// The guest (Turbo C++) keyboard is identical on every host OS — DOSBox
// receives the same guest keys. The profile only adapts host-side labels,
// modifier explanations, virtual-keyboard defaults and instructions.

export const OS_PROFILES = ['windows', 'macos', 'linux', 'android', 'ios', 'ipados', 'chromeos', 'other'];

export const OS_LABELS = {
  windows: 'Windows',
  macos: 'macOS',
  linux: 'Linux',
  android: 'Android',
  ios: 'iOS',
  ipados: 'iPadOS',
  chromeos: 'ChromeOS',
  other: 'Other',
};

export function detectOs() {
  const ua = navigator.userAgent || '';
  const platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';

  // iPadOS 13+ reports as Macintosh; detect touch + large screen.
  if (/iPad/i.test(ua)) return 'ipados';
  if (/iPhone|iPod/i.test(ua)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  if (/CrOS/i.test(ua) || /ChromeOS/i.test(platform)) return 'chromeos';
  if (/Macintosh|Mac OS/i.test(platform) || /Macintosh/i.test(ua)) {
    const touch = navigator.maxTouchPoints > 1 && /Mac/i.test(platform);
    return touch ? 'ipados' : 'macos';
  }
  if (/Win/i.test(platform) || /Windows/i.test(ua)) return 'windows';
  if (/Linux/i.test(platform) || /Linux/i.test(ua)) return 'linux';
  return 'other';
}

export function isTouchDevice() {
  return (
    'ontouchstart' in window ||
    (navigator.maxTouchPoints || 0) > 0 ||
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)
  );
}

export function isMacLike(os) {
  return os === 'macos' || os === 'ios' || os === 'ipados';
}

// Modifier symbol used in labels for the host OS.
export function modSymbol(os) {
  return isMacLike(os) ? '⌘' : 'Ctrl';
}

// Short host-specific guidance shown under the hero.
export function osGuidance(os) {
  switch (os) {
    case 'windows':
      return 'On Windows, use Ctrl, Alt, Shift and the function keys. If your laptop shares F-keys with media controls, press Fn (or enable Fn-lock) so F1–F12 reach Turbo C++.';
    case 'macos':
      return 'On macOS, function keys may be intercepted by system controls. Press Fn (or enable "Use F1, F2 as standard function keys" in System Settings) so F1–F12 reach Turbo C++. Turbo C++ guest shortcuts stay the same — only host labels change.';
    case 'linux':
      return 'On Linux, use Ctrl, Alt, Shift and F1–F12. If your desktop intercepts a key, the on-screen virtual keyboard in the IDE sends the same guest key.';
    case 'android':
    case 'ios':
    case 'ipados':
      return 'On touch devices, use the virtual keyboard dock in the IDE (F1–F12, Ctrl/Alt/Shift, arrows). A connected physical keyboard works too. Landscape is recommended for the full IDE; portrait remains usable.';
    case 'chromeos':
      return 'On ChromeOS, use Ctrl, Alt, Shift and F1–F12. The virtual keyboard dock is available if you use the device as a tablet.';
    default:
      return 'Use the virtual keyboard dock in the IDE for F1–F12 and modifier combinations, or a connected physical keyboard.';
  }
}
