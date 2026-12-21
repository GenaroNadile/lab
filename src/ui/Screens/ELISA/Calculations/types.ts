/** One value per well: plate[row][column], null while the well is empty */
export type Plate = (number | null)[][];

/** What the file screen sends to the calculations screen when navigating
 *  (react-router's location.state) */
export type CalculationsState = {
  plate: Plate;
  secondPlate: Plate;
};

/** A well's position: indexes into ROWS (0 = A) and COLUMNS (0 = 1) */
export type Well = { row: number; col: number };

/** Average, maximum and minimum of the blank wells ("N/A" when there are none) */
export type BlanksValues = {
  average: number | string;
  max: number | string;
  min: number | string;
};

/** A well marked as a standard, with its known concentration (null until typed) */
export type Standard = { well: Well; concentration: number | null };
