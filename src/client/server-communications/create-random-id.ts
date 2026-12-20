// Not crypto.randomUUID, which browsers withhold from pages opened over plain http, such as a phone
// playing against a computer on the same network.
export function createRandomId(): string {
  const randomBytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(randomBytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}
