# Lab

A free desktop app (Electron + React + TypeScript + Vite) for working with laboratory plate-reader data.

## Inicio

The **Inicio** (home) page is the first screen of the app. It shows an important notice (*Aviso importante*):

- This is a free-access application.
- It is not associated with or endorsed by any microplate reader manufacturer. Equipment and brand names are used only to indicate which files are compatible.
- It may have errors when reading files or in the calculations. Always double-check the results before using them.

### Experiments

The experiments available in the app, each one opened from its own tab in the top navigation bar.

#### ELISA 96

Analyzes a 96-well ELISA plate (rows A–H, columns 1–12): it reads the plate reader's export, subtracts the blanks, fits a calibration curve to the standards and calculates the concentration of every sample.

##### 1. File selection

- Pick the plate reader the files come from. Exports from these manufacturers are supported:
  - Agilent BioTek (Gen5)
  - Molecular Devices (SoftMax Pro)
  - Tecan (i-control / SparkControl / Magellan)
  - Thermo Fisher (SkanIt)
  - BMG Labtech (Control + MARS)
  - Revvity, formerly PerkinElmer (EnVision Workstation / Kaleido)
- To enter the data without a reader export, choose **Custom table**: a table typed by hand with the column numbers 1–12 in `B1:M1`, the row letters A–H in `A2:A9` and the values in `B2:M9`.
- Load two files (*Tabla 1* and *Tabla 2*). Accepted formats: `.csv`, `.txt`, `.xlsx`, `.xls`, `.ods` and `.xml`. When a file holds more than one plate, choose the one to use. A preview of each plate is shown below its file.
- **Calcular** opens the calculations with both plates loaded. **ELISA con tablas vacias** opens them with empty plates, to type the values in by hand.

##### 2. Calculations

- **Plate**: every well can be edited. Right-click a well to mark it as a **blank** or a **standard**. Right-click a column header to mark the whole column (A to H) as standards.
- **Blanks**: shows the average, maximum and minimum of the blank wells. The blanks average is subtracted from every value.
- **Calibration curve**: enter the known concentration of each standard. The curve can be fitted with one of three models:
  - **Linear**: needs at least 2 concentrations.
  - **Log-log**: needs at least 2 concentrations.
  - **4PL** (four-parameter logistic): needs at least 4 concentrations.

  The chart shows the mean of each standard with its error bars and the fitted curve. It also shows the equation, its parameters and R².
- **Calculator**: converts an absorbance (minus the blanks) to a concentration, and a concentration to an absorbance, using the fitted curve.
- **Sample concentrations**: the concentration of every well that is not a blank or a standard, read from the curve. Values outside the range of the standards are flagged.
- **Second plate**: shown with the blanks average subtracted from each well.

> Always check the results: see the notice on the Inicio page.

## Development

Requires [pnpm](https://pnpm.io).

```sh
pnpm install
pnpm dev          # Vite + Electron in development mode
pnpm test         # unit tests (Vitest)
pnpm lint         # ESLint
pnpm dist:win     # Windows installer (also dist:mac, dist:linux)
```

Sample exports from each supported reader are in [muestras_lectores/](muestras_lectores/), and test files in [test-data/](test-data/).
