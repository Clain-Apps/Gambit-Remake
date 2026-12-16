import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const appConfigAvailable = existsSync(
  path.join(process.cwd(), "node_modules", "@app-framework", "app-config"),
);

describe.skipIf(!appConfigAvailable)("loadAppConfig", () => {
  it("uses the default application name when APP_NAME is absent", async () => {
    const { loadAppConfig } = await import("./configuration");
    expect(loadAppConfig({}).APP_NAME).toBe("Application");
  });
});
