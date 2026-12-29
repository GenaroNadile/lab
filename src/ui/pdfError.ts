/** What to tell the user when the PDF export fails. The error comes from
 *  Electron as text, with the system's code inside:
 *  "Error invoking remote method 'save-pdf': Error: EBUSY: resource busy…" */
export const pdfErrorMessage = (error: unknown): string => {
  const text = error instanceof Error ? error.message : String(error);
  // Windows locks a file while it is open in another program
  if (/\b(EBUSY|EPERM|EACCES)\b/.test(text)) {
    return "El archivo está abierto en otro programa o no tenés permiso para guardar en esa carpeta. Cerralo, o elegí otro nombre o carpeta, y volvé a exportar.";
  }
  if (/\bENOSPC\b/.test(text)) {
    return "No hay espacio suficiente en el disco. Liberá espacio o elegí otro lugar, y volvé a exportar.";
  }
  if (/\bENOENT\b/.test(text)) {
    return "La carpeta elegida ya no existe. Elegí otra y volvé a exportar.";
  }
  return "Ocurrió un error al exportar. Volvé a intentarlo.";
};
