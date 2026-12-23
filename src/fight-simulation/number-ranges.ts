export function limit(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

export function limitToShare(value: number): number {
  return limit(value, 0, 1);
}

// A share of 0 gives the first value, and 1 gives the second.
export function blend(from: number, to: number, share: number): number {
  return from + (to - from) * share;
}
