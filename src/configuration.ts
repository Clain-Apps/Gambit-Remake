import {
  defineConfig,
  loadConfig,
  loadPublicConfig,
  type EnvSource,
} from "@app-framework/app-config";

export const appConfig = defineConfig({
  public: {
    APP_NAME: { kind: "string", default: "Application" },
  },
});

const gameTimingConfig = defineConfig({
  server: {
    MANAGER_OPTIONS_SECONDS: { kind: "number", default: 120 },
  },
});

export function loadAppConfig(env: EnvSource = process.env) {
  return loadPublicConfig(appConfig, env);
}

export function loadGameTimingConfig(env: EnvSource = process.env) {
  return loadConfig(gameTimingConfig, env).server;
}
