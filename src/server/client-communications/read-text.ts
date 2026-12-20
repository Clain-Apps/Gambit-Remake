// A browser can send anything, so text from one is read through this before it is used.
export function readText(value: unknown, maximumLength: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const text = value.trim();
  if (text.length === 0 || text.length > maximumLength) return undefined;
  return text;
}
