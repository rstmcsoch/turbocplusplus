// js-dos (DOSBox) emulator wrapper.
//
// The emulator assets are lazy-loaded only when the user opens the IDE,
// keeping the landing page lightweight. The player runs the authentic
// Turbo C++ 3.0 installation (user-provided files) inside DOSBox —
// no modern compiler is substituted.

let playerPromise = null;

export function ensurePlayerLoaded(onStep) {
  if (playerPromise) return playerPromise;
  playerPromise = new Promise((resolve, reject) => {
    if (window.Dos) {
      resolve(window.Dos);
      return;
    }
    if (onStep) onStep('Loading emulator core…', 10);
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = '/js-dos/js-dos.css';
    document.head.appendChild(css);

    const script = document.createElement('script');
    script.src = '/js-dos/js-dos.js';
    script.async = true;
    script.onload = () => {
      if (window.Dos) resolve(window.Dos);
      else reject(new Error('Emulator player failed to initialise (window.Dos missing).'));
    };
    script.onerror = () => {
      playerPromise = null;
      reject(
        new Error(
          'Could not load the emulator. Check your connection and try again. ' +
            'The emulator core is downloaded on first launch and cached afterwards.'
        )
      );
    };
    document.head.appendChild(script);
  });
  return playerPromise;
}

export function bootEmulator({ mountEl, dosboxConf, initFs, theme, onStep, onEvent }) {
  return ensurePlayerLoaded(onStep).then(
    (Dos) =>
      new Promise((resolve, reject) => {
        if (onStep) onStep('Preparing virtual drive…', 30);
        let settled = false;
        const timer = setTimeout(() => {
          if (!settled) {
            settled = true;
            reject(
              new Error(
                'The emulator took too long to start. Your browser may be low on memory, ' +
                  'or the emulator assets are still downloading. Please try again.'
              )
            );
          }
        }, 90000);

        const props = Dos(mountEl, {
          dosboxConf,
          initFs,
          pathPrefix: '/emulators/',
          autoStart: true,
          kiosk: false,
          theme: theme === 'light' ? 'light' : 'dark',
          backend: 'dosbox',
          workerThread: true,
          imageRendering: 'pixelated',
          renderAspect: 'Fit',
          fsChanges: { local: true },
          opfsRoot: 'turbocplusplus',
          onEvent: (event, ci) => {
            if (onEvent) onEvent(event, ci);
            if (event === 'emu-ready' && onStep) onStep('Emulator ready — starting DOSBox…', 60);
            if (event === 'ci-ready' && onStep) onStep('Starting Turbo C++…', 85);
            if (event === 'ci-ready' && !settled) {
              settled = true;
              clearTimeout(timer);
              resolve(props);
            }
          },
        });
        // Keep a handle for cleanup even if boot later fails.
        props.__bootTimer = timer;
      })
  );
}

export async function stopEmulator(props) {
  if (!props) return;
  try {
    await props.save();
  } catch {
    /* best effort */
  }
  try {
    await props.stop();
  } catch {
    /* best effort */
  }
}

// Live-inject files into the running emulator (editor API).
export async function injectFiles(props, entries) {
  if (!props || !props.editor) return false;
  try {
    await props.editor.files(
      entries.map((e) => ({ path: e.path, contents: e.contents }))
    );
    return true;
  } catch (err) {
    console.warn('[emulator] live inject failed:', err);
    return false;
  }
}

// Read user files back from the emulator for autosave sync.
export async function readBackFiles(props, dosMap) {
  if (!props || !props.editor) throw new Error('Emulator file access is unavailable.');
  const out = [];
  for (const { dosPath, fileId } of dosMap) {
    try {
      const bytes = await props.editor.readFile(dosPath);
      if (bytes) out.push({ fileId, content: new TextDecoder().decode(bytes) });
    } catch (err) {
      throw new Error(`Could not read ${dosPath} from the emulator: ${err.message || err}`);
    }
  }
  return out;
}
