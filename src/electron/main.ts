import { app, BrowserWindow, dialog, ipcMain } from "electron";
import { writeFile } from "fs/promises";
import path from "path";
import { isDev } from "./utils.js";

// Exporting a PDF takes two steps, so the page can get ready in between (it
// redraws its charts at the page's size): pick where to save, then save. The
// path stays here, so the page can only save where the user chose.
const pdfPaths = new Map<number, string>();

ipcMain.handle("choose-pdf-path", async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) return null;

  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    defaultPath: "export.pdf",
    filters: [{ name: "PDF", extensions: ["pdf"] }],
  });
  if (canceled || !filePath) return null;
  pdfPaths.set(event.sender.id, filePath);
  return filePath;
});

ipcMain.handle("save-pdf", async (event) => {
  const filePath = pdfPaths.get(event.sender.id);
  if (!filePath) return null;
  pdfPaths.delete(event.sender.id);

  const pdf = await event.sender.printToPDF({
    pageSize: "A3",
    printBackground: true,
    landscape: true,
  });
  await writeFile(filePath, pdf);
  return filePath;
});

app.on("ready", () => {
  const mainWindow = new BrowserWindow({
    webPreferences: {
      preload: path.join(app.getAppPath(), "dist-electron/preload.cjs"),
    },
  });
  if (isDev()) {
    mainWindow.loadURL("http://localhost:5123");
  } else {
    mainWindow.loadFile(path.join(app.getAppPath(), "/dist-react/index.html"));
  }
});
