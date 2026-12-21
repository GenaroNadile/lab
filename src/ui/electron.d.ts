// What src/electron/preload.cts exposes. Optional: it's missing when the app
// runs in a regular browser (e.g. opening the Vite URL outside Electron).
declare global {
  interface Window {
    electron?: {
      getPathForFile: (file: File) => string;
    };
  }
}

export {};
