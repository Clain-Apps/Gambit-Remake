import { randomUUID } from "node:crypto";

const passLastsMilliseconds = 60 * 60 * 1000;

// Kept on globalThis because Next.js bundles the pages apart from the server that hands passes out, and
// each would otherwise have its own.
const shared = globalThis as typeof globalThis & { gambitLabPasses?: Map<string, number> };
const expiryByPass = (shared.gambitLabPasses ??= new Map<string, number>());

// While developing there are no saved players to let in.
export function areLabsOpenToAll(): boolean {
  return process.env.NODE_ENV !== "production";
}

// For a browser that a known player uses. It only opens pages, and says nothing about who they are.
export function issueLabPass(): string {
  const now = Date.now();
  for (const [pass, expiry] of expiryByPass) if (expiry <= now) expiryByPass.delete(pass);
  const pass = randomUUID();
  expiryByPass.set(pass, now + passLastsMilliseconds);
  return pass;
}

export function isLabPassValid(pass: string | undefined): boolean {
  return pass !== undefined && (expiryByPass.get(pass) ?? 0) > Date.now();
}
