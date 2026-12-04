import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { getActiveSpan, emit, write } = vi.hoisted(() => ({
  getActiveSpan: vi.fn(),
  emit: vi.fn(),
  write: vi.fn<(line: string) => void>(),
}));

vi.mock("../../packages/log/node_modules/@opentelemetry/api/build/src/index.js", () => ({ trace: { getActiveSpan } }));
vi.mock("../../packages/log/node_modules/@opentelemetry/api-logs/build/src/index.js", () => ({ logs: { getLogger: () => ({ emit }) } }));

// Use Pino's real formatting and level filtering, with an in-memory destination.
vi.mock("../../packages/log/node_modules/pino/pino.js", async (importOriginal) => {
  const { default: pino } = await importOriginal<typeof import("../../packages/log/node_modules/pino")>();
  return {
    default: Object.assign(
      (options: Parameters<typeof pino>[0]) => pino(options, { write }),
      { levels: pino.levels },
    ),
  };
});

let log: typeof import("../../packages/log/src/index").log;

beforeEach(async () => {
  vi.resetModules();
  vi.resetAllMocks();
  vi.stubEnv("LOG_LEVEL", "trace");
  ({ log } = await import("../../packages/log/src/index"));
});

afterEach(() => vi.unstubAllEnvs());

function jsonAt(index: number) {
  return JSON.parse(write.mock.calls[index]![0]);
}

describe("shared telemetry logger", () => {
  it("stamps the current trace on JSON lines without leaking it into later untraced lines", () => {
    const traceId = "0123456789abcdef0123456789abcdef";
    getActiveSpan.mockReturnValueOnce({ spanContext: () => ({ traceId }) });

    log.info({ userId: "student-1", count: 0 }, "posts listed");
    log.info("outside a span");

    expect(write).toHaveBeenCalledTimes(2);
    expect(jsonAt(0)).toMatchObject({ traceId, userId: "student-1", count: 0, msg: "posts listed" });
    expect(jsonAt(1)).toMatchObject({ msg: "outside a span" });
    expect(jsonAt(1)).not.toHaveProperty("traceId");
    expect(emit.mock.calls).toEqual([
      [{ severityNumber: 9, severityText: "info", body: "posts listed", attributes: { userId: "student-1", count: 0 } }],
      [{ severityNumber: 9, severityText: "info", body: "outside a span", attributes: {} }],
    ]);
  });

  it.each([
    ["trace", 1],
    ["debug", 5],
    ["info", 9],
    ["warn", 13],
    ["error", 17],
    ["fatal", 21],
  ] as const)("maps %s to OpenTelemetry severity %i", (level, severityNumber) => {
    log[level]("a message");
    expect(emit.mock.calls).toEqual([
      [{ severityNumber, severityText: level, body: "a message", attributes: {} }],
    ]);
  });

  it("exports structured fields even when the message is omitted", () => {
    log.info({ count: 0, cached: false });
    expect(emit).toHaveBeenCalledWith(expect.objectContaining({
      body: "",
      attributes: { count: 0, cached: false },
    }));
  });

  it.each([true, false])("exports an Error as text (stack available: %s)", (hasStack) => {
    const err = new Error("query failed");
    const stack = "Error: query failed\n    at test";
    err.stack = hasStack ? stack : undefined;

    log.error({ err, retryable: false }, "posts lookup failed");

    expect(emit).toHaveBeenCalledWith(expect.objectContaining({
      body: "posts lookup failed",
      attributes: { err: hasStack ? stack : "Error: query failed", retryable: false },
    }));
    expect(jsonAt(0)).toMatchObject({ err: { message: "query failed" }, msg: "posts lookup failed" });
  });

  it("does not emit filtered levels to either destination", async () => {
    vi.resetModules();
    vi.stubEnv("LOG_LEVEL", "warn");
    const { log: filteredLog } = await import("../../packages/log/src/index");

    filteredLog.info("filtered");
    filteredLog.warn("visible");

    expect(write).toHaveBeenCalledTimes(1);
    expect(jsonAt(0)).toMatchObject({ msg: "visible" });
    expect(emit).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ body: "visible" }));
  });
});
