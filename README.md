# Turbo C++ Online

A browser-based Turbo C++ workspace by DYPOL LABS, using js-dos. Borland Turbo C++ is **not included**: supply your own legally obtained installation files, including `TC.EXE`. The installation and source files are stored locally in the browser.

## Run

Use Node.js 22 or newer:

```sh
npm ci
npm run dev
```

`npm ci` copies the js-dos runtime into `public/`; these generated files are not committed. `npm run build` produces `dist/`, and `npm run preview` serves the production build. Cross-origin isolation headers are configured for Vite and Vercel.

To set up the IDE, choose a ZIP or, in supported browsers, a folder containing an installed DOS Turbo C++ tree with `BIN/TC.EXE`, headers and libraries. Nested archive wrappers are recognized and the installation is placed at `C:\\TC`. A Windows setup `.exe` by itself is not an installed DOS tree. Files stay in the browser. This import checks filenames and layout, not authenticity, licensing or completeness.

## Current limitations

This is a work in progress, not a verified replacement for a native Turbo C++ installation. End-to-end IDE operation, keyboard routing, mobile input, offline use, persistence and compilation have not been verified with an actual Turbo C++ installation. In particular, Turbo C++ editor buffers must be saved inside the guest (F2) before the wrapper can sync files from the emulated disk. Browser storage can be evicted; export backups regularly. The home screen retains a running IDE only while the page remains open; it is not a CPU/RAM snapshot.

The app does not upload user-provided installation files or source files. Import only files you have the right to use. The main branch is connected to Vercel and deployed at https://turbocplusplus.vercel.app. Run `npm test` for installation validation and IndexedDB storage regression tests.
