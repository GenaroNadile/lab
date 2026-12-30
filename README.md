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
- Load the file with the plate. Accepted formats: `.csv`, `.txt`, `.xlsx`, `.xls`, `.ods` and `.xml`. When a file holds more than one plate, choose the one to use. A preview of the plate is shown below the file.
- **Calcular** opens the calculations with the plate loaded. **ELISA con tabla vacía** opens them with an empty plate, to type the values in by hand.

##### 2. Calculations

- **Plate**: every well can be edited. Right-click a well to mark it as a **blank** or a **standard**. An empty well can't be a blank, and a blank that is emptied stops being one. Right-click a column header to mark the whole column (A to H) as standards.
- **Plate menu**: the button in the plate's top-left corner has two options:
  - **Etiquetar** (label): create a label, select it and click its wells. Wells with the same label and dilution are **replicates**.
  - **Establecer diluciones** (set dilutions): a table with an input per well, for each sample's dilution (10 for 1:10, always above 0). Type a factor and click a row or column to apply it to all of its samples. Standards are locked: their concentration is set in the calibration curve. Blanks have a fixed concentration of 0.
- **Blanks**: shows the average, maximum and minimum of the blank wells. The blanks average is subtracted from every value.
- **Calibration curve**: enter the known concentration of each standard (0 or above). The curve can be fitted with one of three models:
  - **Linear**: needs at least 2 concentrations.
  - **Log-log**: needs at least 2 concentrations.
  - **4PL** (four-parameter logistic): needs at least 4 concentrations.

  The chart shows the mean of each standard with its error bars and the fitted curve. It also shows the equation, its parameters and R².
- **Calculator**: converts an absorbance (minus the blanks) to a concentration, and a concentration to an absorbance, using the fitted curve.
- **Sample concentrations**: the concentration of every well that is not a blank or a standard, read from the curve. It is multiplied by the well's dilution. Values outside the range of the standards are flagged.
- **Averages per sample**: for each label and dilution, the mean absorbance, and the mean, SD and CV% of its wells' concentrations. Replicates outside the range count in the mean and flag the row; those without a valid concentration are left out.

#### Colorimétricos

Colorimetric assays that read the samples off a curve of known standards. All of them share the same screens.

| Assay | Measures | Usual standard | Wavelength | Suggested fit |
|---|---|---|---|---|
| Bradford | Total protein | BSA | 595 nm | Linear |
| BCA | Total protein | BSA | 562 nm | Quadratic |
| Lowry | Total protein | BSA | 750 nm | Quadratic |
| Griess | Nitrite | Sodium nitrite | 540 nm | Linear |
| Folin-Ciocalteu | Total phenolics | Gallic acid | 765 nm | Linear |
| DNS | Reducing sugars | Glucose | 540 nm | Linear |
| GOD-POD | Glucose | Glucose | 505 nm | Linear |
| Malachite green | Phosphate | Potassium phosphate | 620–650 nm | Linear |
| TBARS | Lipid peroxidation (MDA) | MDA | 532 nm | Linear |

- **File selection**: choose the assay, then load the file as in ELISA 96. When the file holds several wavelengths, choose the one for the assay.
- **Calculations**: the same as ELISA 96 (blanks, calibration curve, calculator and sample concentrations). The assay comes in the URL (`/ProteinAssay/calculations?assay=bca`) and sets the suggested fit, the units and the fields shown:
  - **Unit**: the one the standards are typed in. It is only a label: changing it converts nothing.
  - **Quadratic** fit: needs at least 3 concentrations. A warning appears if the parabola turns around within the range of the standards.
  - **General dilution factor**: 10 for a 1:10 dilution. It multiplies the concentrations of the samples without a dilution of their own, which replaces it. The standards' range and the calculator use the concentration in the well.
  - **Extract volume and sample mass** (Folin-Ciocalteu only): give the results per gram of sample.

The assays are listed in `src/ui/Screens/ProteinAssay/assays.ts`.

#### MTT

Cell viability, in a plate read at 570 nm. **In progress**: the viability and IC50 calculations are not available yet.

- **File selection**: works like ELISA 96. When the file holds several readings, a second one (usually 630 nm) can be subtracted as the reference. The preview shows the values with the reference already subtracted.
- **Calculations**: for now, only the resulting plate.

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
