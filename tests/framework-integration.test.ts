import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const frameworkCli = resolveFrameworkCli();
const packageManifest = JSON.parse(readFileSync(path.join(repoRoot, "package.json"), "utf8")) as {
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
};

function resolveFrameworkCli(): string | undefined {
  const candidates = [
    process.env.APP_FRAMEWORK_ROOT,
    path.resolve(repoRoot, "..", "App-Framework"),
  ];
  for (const root of candidates) {
    if (root === undefined || root.length === 0) continue;
    const cli = path.join(root, "packages", "dev-tools", "dist", "framework-cli.js");
    if (existsSync(cli)) return cli;
  }
  return undefined;
}

function runFramework(
  args: readonly string[],
  cwd: string,
): { status: number | null; stdout: string; stderr: string } {
  if (frameworkCli === undefined) {
    throw new Error(
      "App-Framework CLI is not available. Build packages/dev-tools in a local checkout.",
    );
  }
  const result = spawnSync(process.execPath, [frameworkCli, ...args, "--cwd", cwd], {
    cwd,
    encoding: "utf8",
  });
  return {
    status: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
  };
}

describe("Framework integration files", () => {
  it("lists every implemented module as on or off", () => {
    const config = JSON.parse(
      readFileSync(path.join(repoRoot, "framework.config.json"), "utf8"),
    ) as {
      capabilities: Record<string, boolean>;
      workflowRef: string;
    };
    expect(config).toEqual({
      capabilities: {
        "app-config": true,
        "cursor-standards": true,
        deploy: true,
        "dev-tools": false,
        realtime: true,
        ui: true,
      },
      workflowRef: "main",
    });
  });

  it("installs the required app-config module from its App-Framework GitHub Release", () => {
    expect(packageManifest.dependencies?.["@app-framework/app-config"]).toMatch(
      /^https:\/\/github\.com\/Clain-Apps\/App-Framework\/releases\/download\/app-config-v[0-9.]+\/app-framework-app-config-[0-9.]+\.tgz$/,
    );
    expect(packageManifest.dependencies?.["@app-framework/ui"]).toMatch(
      /^https:\/\/github\.com\/Clain-Apps\/App-Framework\/releases\/download\/ui-v[0-9.]+\/app-framework-ui-[0-9.]+\.tgz$/,
    );
    expect(packageManifest.dependencies?.["@app-framework/realtime"]).toMatch(
      /^https:\/\/github\.com\/Clain-Apps\/App-Framework\/releases\/download\/realtime-v[0-9.]+\/app-framework-realtime-[0-9.]+\.tgz$/,
    );
  });

  it("runs as a Next.js server with realtime connections on the same port", () => {
    expect(packageManifest.scripts?.dev).toBe("realtime-server dev");
    expect(packageManifest.scripts?.start).toBe("realtime-server start");
    expect(readFileSync(path.join(repoRoot, "next.config.ts"), "utf8")).not.toContain(
      'output: "export"',
    );
  });

  it("keeps a Framework-managed deploy caller on main", () => {
    const caller = readFileSync(path.join(repoRoot, ".github", "workflows", "deploy.yml"), "utf8");
    expect(caller.startsWith("# managed-by: @app-framework/dev-tools deploy\n")).toBe(true);
    expect(caller).toContain("uses: Clain-Apps/App-Framework/.github/workflows/deploy.yml@main");
    expect(caller).toContain('VPS_SSH_KEY: "${{ secrets.VPS_SSH_KEY }}"');
  });
});

describe.skipIf(frameworkCli === undefined)("Framework CLI", () => {
  it("reports the starter modules that are on", () => {
    const result = runFramework(["modules"], repoRoot);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("app-config  core  default-enabled  available  selectable  on");
    expect(result.stdout).toContain(
      "cursor-standards  standard  default-enabled  available  selectable  on",
    );
    expect(result.stdout).toContain("deploy  standard  opt-in  available  selectable  on");
    expect(result.stdout).toContain("dev-tools  core  default-enabled  available  selectable  off");
    expect(result.stdout).toContain("ui  core  default-enabled  available  selectable  on");
  });

  it("leaves a valid configuration and managed caller unchanged", () => {
    const adopt = runFramework(["adopt", "--dry-run"], repoRoot);
    expect(adopt.status).toBe(0);
    expect(adopt.stdout).toContain("config  unchanged  framework.config.json");
    expect(adopt.stdout).toMatch(/cursor-standards  (unchanged|write)  /);
    expect(adopt.stdout).toContain("deploy  unchanged  .github/workflows/deploy.yml ref main");
    expect(adopt.stdout).toContain("app-config  unchanged");

    const deploy = runFramework(["deploy", "enable", "--dry-run"], repoRoot);
    expect(deploy.status).toBe(0);
    expect(deploy.stdout).toContain("deploy  unchanged  .github/workflows/deploy.yml ref main");
  });

  it("rejects an unimplemented capability", () => {
    const directory = mkdtempSync(path.join(tmpdir(), "app-template-invalid-"));
    try {
      writeFileSync(
        path.join(directory, "package.json"),
        `${JSON.stringify({ name: "invalid-app", private: true, packageManager: "pnpm@12.15.0" }, null, 2)}\n`,
      );
      writeFileSync(
        path.join(directory, "framework.config.json"),
        `${JSON.stringify({ capabilities: { "app-config": true, billing: true } }, null, 2)}\n`,
      );
      const doctor = runFramework(["doctor"], directory);
      expect(doctor.status).toBe(1);
      expect(doctor.stdout).toContain("billing is not an implemented capability");
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
