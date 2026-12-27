// What src/electron/preload.cts exposes. Optional: it's missing when the app
// runs in a regular browser (e.g. opening the Vite URL outside Electron).
declare global {
  interface Window {
    electron?: {
      getPathForFile: (file: File) => string;
      // Asks where to save a PDF. Resolves to the path, or null if the user
      // cancelled the save dialog.
      choosePDFPath: () => Promise<string | null>;
      // Saves the current screen as a PDF where choosePDFPath said. Resolves
      // to the saved path, or null if no path was chosen.
      savePDF: () => Promise<string | null>;
    };
  }
}

export {};
