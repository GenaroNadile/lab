import { contextBridge, ipcRenderer, webUtils } from "electron";

contextBridge.exposeInMainWorld("electron", {
  getPathForFile: (file: File) => webUtils.getPathForFile(file),
  choosePDFPath: (): Promise<string | null> => ipcRenderer.invoke("choose-pdf-path"),
  savePDF: (): Promise<string | null> => ipcRenderer.invoke("save-pdf"),
});
