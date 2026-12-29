/** Decimals are stored with tiny errors, so a concentration read off the curve
 *  can come out as 9.99999999999999 instead of 10. This is the largest
 *  difference taken as one of those: a billionth of the highest standard, far
 *  below what any reader can measure */
export const roundingError = (max: number) => Math.abs(max) * 1e-9;

/** Whether a concentration is within the standards' range, both ends included */
export const isInRange = (
  concentration: number,
  { min, max }: { min: number; max: number },
) =>
  concentration >= min - roundingError(max) &&
  concentration <= max + roundingError(max);
