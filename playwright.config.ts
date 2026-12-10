import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

const externalBaseUrl = process.env.E2E_BASE_URL;
const port = Number(process.env.E2E_PORT ?? 3100);
const baseURL = externalBaseUrl ?? `http://127.0.0.1:${port}`;

if (!externalBaseUrl && !existsSync(".next/BUILD_ID")) {
  throw new Error(
    "Falta la compilación de producción. Ejecuta npm run build antes de npm run test:e2e, o usa npm run test:e2e:build, o define E2E_BASE_URL con un servidor ya levantado."
  );
}

export default defineConfig({
  testDir: "./e2e",
  outputDir: "./test-results",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: 2,
  timeout: 30_000,
  expect: { timeout: 8_000 },
  reporter: [["list"]],
  use: {
    baseURL,
    locale: "es-CL",
    timezoneId: "America/Santiago",
    serviceWorkers: "block",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      testIgnore: /qr-.*\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
    },
    {
      name: "mobile",
      testMatch: /(qr-.*|landing)\.spec\.ts/,
      use: { ...devices["Pixel 7"] },
    },
  ],
  webServer: externalBaseUrl
    ? undefined
    : {
        command: `npx next start -p ${port} -H 127.0.0.1`,
        url: `${baseURL}/es`,
        timeout: 60_000,
        reuseExistingServer: false,
        env: { API_BASE_URL: "https://127.0.0.1:1/api/v1" },
      },
});
