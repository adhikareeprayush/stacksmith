import { afterEach, describe, expect, it, vi } from "vitest";
import { readForgeConfig } from "../utils/files.js";
import { buildConfigFromOptions } from "../core/config.js";
import { doctorCommand } from "./doctor.js";

vi.mock("../utils/files.js", () => ({
  readForgeConfig: vi.fn(),
  readJson: async () => ({}),
}));
vi.mock("fs-extra", () => ({ default: { pathExists: async () => false } }));

const previousExitCode = process.exitCode;

afterEach(() => {
  process.exitCode = previousExitCode;
  vi.restoreAllMocks();
});

describe("doctor --json", () => {
  it("reports a missing config as JSON and returns a failure status", async () => {
    vi.mocked(readForgeConfig).mockResolvedValue(null);
    const log = vi.spyOn(console, "log").mockImplementation(() => {});

    await doctorCommand({ json: true });

    expect(process.exitCode).toBe(1);
    expect(log).toHaveBeenCalledTimes(1);
    expect(JSON.parse(log.mock.calls[0]![0])).toEqual([
      {
        name: "stacksmith.config.json exists",
        passed: false,
        message: "No stacksmith.config.json found in current directory.",
      },
    ]);
  });

  it("emits passing and failing checks without the text summary", async () => {
    vi.mocked(readForgeConfig).mockResolvedValue(
      buildConfigFromOptions("my-app", { preset: "mern" }),
    );
    const log = vi.spyOn(console, "log").mockImplementation(() => {});

    await doctorCommand({ json: true });

    expect(process.exitCode).toBe(1);
    expect(log).toHaveBeenCalledTimes(1);
    const results = JSON.parse(log.mock.calls[0]![0]);
    expect(results).toContainEqual({
      name: "stacksmith.config.json matches schema",
      passed: false,
      message: expect.stringContaining("invalid:"),
    });
    expect(results).toContainEqual({ name: "package.json exists", passed: false });
    expect(results).toContainEqual({
      name: expect.stringContaining("Node.js"),
      passed: true,
    });
  });
});
