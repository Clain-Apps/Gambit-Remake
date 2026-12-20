// A fractional number in a range.
export function pickNumber(from: number, to: number): number {
  return from + Math.random() * (to - from);
}

// Rounded like the original game, which makes each end half as likely as the values between.
export function pickWholeNumber(from: number, to: number): number {
  return Math.round(pickNumber(from, to));
}

export function happensWithPercentage(percentage: number): boolean {
  return pickNumber(0, 100) < percentage;
}

export function pickOne<Item>(items: readonly Item[]): Item | undefined {
  return items[Math.min(Math.floor(Math.random() * items.length), items.length - 1)];
}

// An item with twice the weight is picked twice as often. Weights are above zero.
export function pickByWeight<Item>(
  items: readonly Item[],
  readWeight: (item: Item) => number,
): Item {
  const totalWeight = items.reduce((total, item) => total + readWeight(item), 0);
  let remainingWeight = Math.random() * totalWeight;
  for (const item of items) {
    remainingWeight -= readWeight(item);
    if (remainingWeight < 0) return item;
  }
  return items[items.length - 1];
}
