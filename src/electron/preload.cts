// .cts so it compiles to CommonJS (preload.cjs): with the sandbox on (the
// default), Electron can't load a preload written as an ES module.
import { contextBridge, webUtils } from "electron";

// What the React app can reach as window.electron. Keep it small: the page
// gets these functions, never Node or Electron themselves.
contextBridge.exposeInMainWorld("electron", {
  /** Path on disk of a file picked with <input type="file">.
   *  Replaces File.path, which Electron removed. */
  getPathForFile: (file: File) => webUtils.getPathForFile(file),
});
