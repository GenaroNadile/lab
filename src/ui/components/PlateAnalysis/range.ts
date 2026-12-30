export const roundingError = (max: number) => Math.abs(max) * 1e-9;

export const isInRange = (
  concentration: number,
  { min, max }: { min: number; max: number },
) =>
  concentration >= min - roundingError(max) &&
  concentration <= max + roundingError(max);
