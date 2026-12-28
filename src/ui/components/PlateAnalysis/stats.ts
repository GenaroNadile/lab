/** Average of the values, at least one */
export const mean = (values: number[]) =>
  values.reduce((acc, v) => acc + v, 0) / values.length;

/** Sample standard deviation (n − 1); null with fewer than two values */
export const sampleSd = (values: number[]) => {
  if (values.length < 2) return null;
  const m = mean(values);
  return Math.sqrt(
    values.reduce((acc, v) => acc + (v - m) ** 2, 0) / (values.length - 1),
  );
};
