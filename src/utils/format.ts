const units = ["", "K", "M", "B", "T", "Qa"];
export function num(value: number): string {
  if (!Number.isFinite(value)) return "—";
  let index = 0;
  while (Math.abs(value) >= 1000 && index < units.length - 1) {
    value /= 1000;
    index++;
  }
  return (index ? Number(value.toFixed(2)) : Math.round(value)) + units[index];
}
export const stageName = (stage: number) =>
  Math.floor((stage - 1) / 10) + 1 + "-" + (((stage - 1) % 10) + 1);
