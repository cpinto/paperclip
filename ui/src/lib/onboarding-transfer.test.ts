import { describe, expect, it } from "vitest";
import {
  TRANSFER_TASK_TITLE,
  buildTransferFirstTask,
  hasTransferSignal,
  normalizeTransferSources,
  type TransferContext,
} from "./onboarding-transfer";

function ctx(overrides: Partial<TransferContext> = {}): TransferContext {
  return {
    objective: "",
    sources: [],
    connections: [],
    notes: "",
    ...overrides,
  };
}

describe("normalizeTransferSources", () => {
  it("trims, collapses whitespace, and drops empties", () => {
    expect(normalizeTransferSources(["  ~/dev/app  ", "", "   ", "Linear:   EST  team"])).toEqual([
      "~/dev/app",
      "Linear: EST team",
    ]);
  });

  it("dedupes case-insensitively while preserving the first spelling", () => {
    expect(normalizeTransferSources(["Linear: EST", "linear: est", "Cowork: Q3"])).toEqual([
      "Linear: EST",
      "Cowork: Q3",
    ]);
  });

  it("does not assume sources are filesystem paths", () => {
    const sources = normalizeTransferSources([
      "~/dev/estratos",
      "Google Ads: WLS account",
      "https://linear.app/team/EST",
    ]);
    expect(sources).toHaveLength(3);
    expect(sources).toContain("Google Ads: WLS account");
  });
});

describe("hasTransferSignal", () => {
  it("is false for an empty context", () => {
    expect(hasTransferSignal(ctx())).toBe(false);
  });

  it("is false when sources are only whitespace", () => {
    expect(hasTransferSignal(ctx({ sources: ["   ", ""] }))).toBe(false);
  });

  it("is true when any field carries content", () => {
    expect(hasTransferSignal(ctx({ objective: "Ship Q3" }))).toBe(true);
    expect(hasTransferSignal(ctx({ sources: ["~/dev/app"] }))).toBe(true);
    expect(hasTransferSignal(ctx({ connections: ["Linear"] }))).toBe(true);
    expect(hasTransferSignal(ctx({ notes: "Deadline is tight" }))).toBe(true);
  });
});

describe("buildTransferFirstTask", () => {
  it("is an investigation, not the greenfield hiring task", () => {
    const task = buildTransferFirstTask(ctx({ objective: "Ship Q3" }));
    expect(task.title).toBe(TRANSFER_TASK_TITLE);
    expect(task.description).not.toMatch(/hire your first engineer/i);
  });

  it("includes the objective and every named source", () => {
    const task = buildTransferFirstTask(
      ctx({
        objective: "Ship Q3 without dropping client work",
        sources: ["~/dev/estratos", "Google Ads: WLS account"],
        connections: ["Linear"],
      }),
    );
    expect(task.description).toContain("Ship Q3 without dropping client work");
    expect(task.description).toContain("~/dev/estratos");
    expect(task.description).toContain("Google Ads: WLS account");
    expect(task.description).toContain("Linear");
  });

  it("forbids executing or creating entities before the operator approves", () => {
    const task = buildTransferFirstTask(ctx({ objective: "Ship Q3" }));
    expect(task.description).toMatch(/Do not create goals, projects, issues, or agents yet/);
    expect(task.description).toMatch(/Do not start executing/);
  });

  it("asks for the three proposal documents by key", () => {
    const task = buildTransferFirstTask(ctx({ sources: ["~/dev/app"] }));
    for (const key of ["`inventory`", "`plan`", "`roster`"]) {
      expect(task.description).toContain(key);
    }
  });

  it("tells the agent to report unreachable sources instead of guessing", () => {
    const task = buildTransferFirstTask(ctx({ sources: ["Notion: internal wiki"] }));
    expect(task.description).toMatch(/do not guess at its contents/i);
    expect(task.description).toMatch(/could not reach/i);
  });

  it("degrades gracefully when no sources were named", () => {
    const task = buildTransferFirstTask(ctx({ objective: "Ship Q3" }));
    expect(task.description).toMatch(/No sources were named during setup/);
  });
});
