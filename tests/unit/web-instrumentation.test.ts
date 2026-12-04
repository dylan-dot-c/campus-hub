import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import nextConfig from "../../apps/web/next.config";

const { startTelemetry } = vi.hoisted(() => ({ startTelemetry: vi.fn() }));

vi.mock("../../apps/web/node_modules/@microsoft/opentelemetry/dist/esm/index.js", () => ({
  useMicrosoftOpenTelemetry: startTelemetry,
}));

const connectionString = "InstrumentationKey=00000000-0000-0000-0000-000000000001";

beforeEach(() => {
  vi.resetModules();
  startTelemetry.mockClear();
  vi.stubEnv("NEXT_RUNTIME", "nodejs");
  vi.stubEnv("APPLICATIONINSIGHTS_CONNECTION_STRING", undefined);
  vi.stubEnv("TELEMETRY_TO_CONSOLE", undefined);
});

afterEach(() => vi.unstubAllEnvs());

async function register() {
  const instrumentation = await import("../../apps/web/instrumentation");
  await instrumentation.register();
}

describe("web telemetry startup", () => {
  it("loads the telemetry SDK through Node rather than bundling it", () => {
    expect(nextConfig.serverExternalPackages).toContain("@microsoft/opentelemetry");
  });

  it.each(["edge", undefined])("does not start telemetry for runtime %s", async (runtime) => {
    vi.stubEnv("NEXT_RUNTIME", runtime);
    vi.stubEnv("APPLICATIONINSIGHTS_CONNECTION_STRING", connectionString);
    await register();
    expect(startTelemetry).not.toHaveBeenCalled();
  });

  it.each([undefined, "0", "true"])("stays off with console flag %s", async (flag) => {
    vi.stubEnv("TELEMETRY_TO_CONSOLE", flag);
    await register();
    expect(startTelemetry).not.toHaveBeenCalled();
  });

  it("enables console exporters when requested and the connection string is empty", async () => {
    vi.stubEnv("APPLICATIONINSIGHTS_CONNECTION_STRING", "");
    vi.stubEnv("TELEMETRY_TO_CONSOLE", "1");
    await register();
    expect(startTelemetry.mock.calls).toEqual([[{ enableConsoleExporters: true }]]);
  });

  it.each([undefined, "1"])("uses Azure when configured, with console flag %s", async (flag) => {
    vi.stubEnv("APPLICATIONINSIGHTS_CONNECTION_STRING", connectionString);
    vi.stubEnv("TELEMETRY_TO_CONSOLE", flag);
    await register();
    expect(startTelemetry.mock.calls).toEqual([
      [{ azureMonitor: { azureMonitorExporterOptions: { connectionString } } }],
    ]);
  });
});
