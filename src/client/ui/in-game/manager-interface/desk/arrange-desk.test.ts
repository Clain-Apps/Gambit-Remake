import { expect, it } from "vitest";
import { arrangeDesk, deskSize, hitbox, tabletop, type Arrangement } from "./arrange-desk";

const names = [
  "job-seekers",
  "staff",
  "phone-history",
  "known-fighters",
  "other-managers",
  "evidence",
  "loan",
  "clock",
  "calendar",
  "cash",
  "whiskey",
  "ashtray",
  "rivals",
];

function expectRoomForEverything(layout: Arrangement): void {
  const pieces = Object.values(layout);
  for (const [index, piece] of pieces.entries()) {
    const box = hitbox(piece);
    expect(piece.x - box.halfWidth).toBeGreaterThan(8);
    expect(piece.x + box.halfWidth).toBeLessThan(tabletop.width - 8);
    expect(piece.y - box.halfHeight).toBeGreaterThan(tabletop.back);
    expect(piece.y + box.halfHeight).toBeLessThan(tabletop.back + tabletop.depth - 1);
    for (const neighbour of pieces.slice(index + 1)) {
      const other = hitbox(neighbour);
      expect(
        Math.abs(piece.x - neighbour.x) >= box.halfWidth + other.halfWidth ||
          Math.abs(piece.y - neighbour.y) >= box.halfHeight + other.halfHeight,
      ).toBe(true);
    }
  }
}

it.each(["wallet", "notes", "bundles", "pile", "briefcase", "safe"])(
  "keeps all objects separate with %s on a crowded desk",
  (cash) => {
    const layout = arrangeDesk(names, cash);
    expectRoomForEverything(layout);
    for (const name of names) {
      const moved = arrangeDesk(names, cash, layout, { name, x: 427, y: 1270, angle: 14 });
      expectRoomForEverything(moved);
    }
  },
);

it("nudges both objects when a phone lands on the cash", () => {
  const names = ["phone-history", "cash"];
  const before = arrangeDesk(names, "notes");
  const after = arrangeDesk(names, "notes", before, {
    name: "phone-history",
    x: before.cash.x,
    y: before.cash.y,
    angle: 0,
  });
  expect(after.cash).not.toEqual(before.cash);
  expectRoomForEverything(after);
});

it("enlarges a phone pulled toward the front and preserves its tilt", () => {
  const before = arrangeDesk(["phone-history"], "notes");
  const after = arrangeDesk(["phone-history"], "notes", before, {
    name: "phone-history",
    x: 300,
    y: 1450,
    angle: 13,
  });
  expect(deskSize(after["phone-history"]).width).toBeGreaterThan(
    deskSize(before["phone-history"]).width,
  );
  expect(after["phone-history"].angle).toBe(13);
});

it("keeps distant papers in place when the phone is dropped directly on the clipboard", () => {
  const before = arrangeDesk(names, "bundles");
  const after = arrangeDesk(names, "bundles", before, {
    name: "phone-history",
    x: before.staff.x,
    y: before.staff.y,
    angle: -14,
  });
  expect(after.staff.x).toBeGreaterThan(before.staff.x);
  expect(after["job-seekers"].x).toBeCloseTo(before["job-seekers"].x, 0);
  expectRoomForEverything(after);
});
