import { describe, expect, it } from "vitest";
import { pdfErrorMessage } from "./pdfError";

/** An error as Electron passes it from the main process to the page */
const fromElectron = (message: string) =>
  new Error(`Error invoking remote method 'save-pdf': Error: ${message}`);

describe("pdfErrorMessage", () => {
  it.each([
    "EBUSY: resource busy or locked, open 'C:\\Users\\Ana\\export.pdf'",
    "EPERM: operation not permitted, open 'C:\\export.pdf'",
    "EACCES: permission denied, open '/root/export.pdf'",
  ])("says the file may be open or the folder protected: %s", (message) => {
    expect(pdfErrorMessage(fromElectron(message))).toMatch(
      /abierto en otro programa.*permiso/,
    );
  });

  it("says when the disk is full", () => {
    const error = fromElectron("ENOSPC: no space left on device, write");
    expect(pdfErrorMessage(error)).toMatch(/espacio suficiente/);
  });

  it("says when the folder is gone", () => {
    const error = fromElectron(
      "ENOENT: no such file or directory, open 'E:\\export.pdf'",
    );
    expect(pdfErrorMessage(error)).toMatch(/carpeta elegida ya no existe/);
  });

  it("has a message for any other error", () => {
    const other = "Ocurrió un error al exportar. Volvé a intentarlo.";
    expect(pdfErrorMessage(fromElectron("Failed to generate PDF"))).toBe(other);
    expect(pdfErrorMessage(undefined)).toBe(other);
    // The code only counts as a whole word, not inside a file name
    expect(pdfErrorMessage(new Error("EBUSYBOX"))).toBe(other);
  });
});
