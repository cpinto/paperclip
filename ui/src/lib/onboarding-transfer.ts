/**
 * Knowledge-transfer onboarding.
 *
 * The original wizard assumed a greenfield start: declare an abstract mission,
 * then hand the lead agent a hardcoded "hire your first engineer" task. That
 * model fails anyone who already has work in flight — it ignores what exists
 * and puts the operator in the passenger seat.
 *
 * This module models the other case: the operator states what they are trying
 * to achieve *now*, points the lead agent at the work that already exists, and
 * gets back a proposal to approve or rewrite. The agent investigates and
 * recommends; the operator decides.
 *
 * A "source" is deliberately freeform. Work in flight lives in repos, but also
 * in Linear teams, Claude Cowork spaces, Google Ads accounts, Notion pages,
 * spreadsheets, inboxes, and places this code has never heard of. We do not
 * constrain the operator to a fixed taxonomy — we capture where the work lives
 * in their words and let the agent work out how to reach each one.
 */

export type TransferContext = {
  /** What the operator wants to achieve now — concrete, not an abstract mission. */
  objective: string;
  /** Where the work already lives, in the operator's own words. */
  sources: string[];
  /** Display names of connected MCP tools the agent should pull from. */
  connections: string[];
  /** Anything else the operator wants transferred. */
  notes: string;
};

/** The pre-existing greenfield task, kept for the "starting from scratch" path. */
export const GREENFIELD_TASK_TITLE = "Hire your first engineer and create a hiring plan";
export const GREENFIELD_TASK_DESCRIPTION = `You are the CEO. You set the direction for the company.

- hire a founding engineer
- write a hiring plan
- break the roadmap into concrete tasks and start delegating work`;

export const TRANSFER_TASK_TITLE = "Investigate what's already in flight and propose how to structure it";

export function normalizeTransferSources(raw: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of raw) {
    const trimmed = entry.trim().replace(/\s+/g, " ");
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

export function hasTransferSignal(ctx: TransferContext): boolean {
  return Boolean(
    ctx.objective.trim() ||
      ctx.notes.trim() ||
      normalizeTransferSources(ctx.sources).length > 0 ||
      ctx.connections.length > 0,
  );
}

function renderSources(ctx: TransferContext): string {
  const sources = normalizeTransferSources(ctx.sources);
  const lines: string[] = [];

  if (sources.length > 0) {
    lines.push("The operator named these as places their work already lives:");
    for (const source of sources) lines.push(`- ${source}`);
  }
  if (ctx.connections.length > 0) {
    if (lines.length > 0) lines.push("");
    lines.push("Tools already connected to this company that you can query directly:");
    for (const connection of ctx.connections) lines.push(`- ${connection}`);
  }
  if (lines.length === 0) {
    lines.push(
      "No sources were named during setup. Start by asking the operator where their current work lives, then investigate.",
    );
  }
  return lines.join("\n");
}

/**
 * The lead agent's first task. Deliberately an investigation with a proposal as
 * its deliverable — not execution. Nothing gets built until the operator has
 * seen the plan and said yes.
 */
export function buildTransferFirstTask(ctx: TransferContext): {
  title: string;
  description: string;
} {
  const objective = ctx.objective.trim();
  const notes = ctx.notes.trim();

  const sections: string[] = [];

  sections.push(
    `You are the chief of staff. The operator already has work underway — your job right now is to understand it before anything is planned or delegated.`,
  );

  if (objective) {
    sections.push(`## What the operator wants to achieve now\n\n${objective}`);
  }

  sections.push(`## Where the work lives\n\n${renderSources(ctx)}`);

  if (notes) {
    sections.push(`## Context from the operator\n\n${notes}`);
  }

  sections.push(`## How to investigate

These sources are heterogeneous on purpose. A source may be a code repository, a Linear team or project, a Claude Cowork space, a Google Ads account, a Notion or Google Doc, a spreadsheet, a shared drive, an inbox, or something else entirely. Work out what each one is and reach it the appropriate way:

- **Local paths** — read them directly: READMEs, docs, recent commits, open TODOs, issue trackers in-repo.
- **Connected tools** — query them through the tool connection listed above (projects, tickets, campaigns, documents, and their current status).
- **Named but not connected** — if the operator named a system you have no access to, do not guess at its contents. Record it as a gap and state exactly what connection or credential would be needed to read it.

Ask the operator for access before you speculate. An honest "I could not reach this" is worth more than an invented summary.

## What to produce

1. **An inventory of what exists.** For each source: what the work is, its apparent state, who or what is driving it, and how it relates to the objective above. Mark clearly anything you could not reach. Save as a document with key \`inventory\`.
2. **A proposed structure.** How this work should be organised into goals and projects in Paperclip, with your reasoning. Call out overlaps, duplicated effort, and anything that looks stalled or abandoned. Save as a document with key \`plan\`.
3. **A proposed team.** The agents needed to execute that structure, using the role template in your instructions. Say which are needed now and which can wait, and why. Save as a document with key \`roster\`.

## What not to do

- Do not create goals, projects, issues, or agents yet. Propose first.
- Do not start executing any of the work you find.
- Do not ask the operator for anything you could determine yourself from a source you can already reach.

When your proposal is ready, present it and ask the operator what to change. They decide what gets built; you make the recommendation sharp enough to react to.`);

  return {
    title: TRANSFER_TASK_TITLE,
    description: sections.join("\n\n"),
  };
}
