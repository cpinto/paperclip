import {
  normalizeTransferSources,
  type TransferContext,
} from "./onboarding-transfer";

interface ComposeCeoInstructionsInput {
  companyName: string;
  companyGoal: string;
  growPath: boolean;
  growWorkflows: string;
  growPainPoints: string;
  growAutomate: string;
  q1: string;
  q2: string;
  q3: string;
  q4: string;
  /** Present when the operator onboarded via knowledge transfer. */
  transfer?: TransferContext | null;
}

export function composeCeoInstructions(input: ComposeCeoInstructionsInput): string {
  const {
    companyName,
    companyGoal,
    growPath,
    growWorkflows,
    growPainPoints,
    growAutomate,
    q1,
    q2,
    q3,
    q4,
    transfer,
  } = input;

  const contextLines: string[] = [];
  contextLines.push(`**Company:** ${companyName}`);

  const transferring = Boolean(transfer);

  if (transfer) {
    if (transfer.objective.trim()) {
      contextLines.push(`**Current objective:** ${transfer.objective.trim()}`);
    }
    const sources = normalizeTransferSources(transfer.sources);
    if (sources.length > 0) {
      contextLines.push(`**Where the work already lives:** ${sources.join("; ")}`);
    }
    if (transfer.connections.length > 0) {
      contextLines.push(`**Connected tools:** ${transfer.connections.join(", ")}`);
    }
    if (transfer.notes.trim()) {
      contextLines.push(`**Operator notes:** ${transfer.notes.trim()}`);
    }
    if (companyGoal.trim()) {
      contextLines.push(`**Longer-term direction:** ${companyGoal.trim()}`);
    }
  } else {
    if (companyGoal.trim()) contextLines.push(`**Mission:** ${companyGoal.trim()}`);

    if (growPath) {
      if (growWorkflows.trim()) contextLines.push(`**Existing workflows:** ${growWorkflows.trim()}`);
      if (growPainPoints.trim()) contextLines.push(`**Pain points:** ${growPainPoints.trim()}`);
      if (growAutomate.trim()) contextLines.push(`**First automation priority:** ${growAutomate.trim()}`);
    } else {
      if (q1.trim()) contextLines.push(`**What we do:** ${q1.trim()}`);
      if (q2.trim()) contextLines.push(`**Who we serve:** ${q2.trim()}`);
      if (q3.trim()) contextLines.push(`**Biggest bottleneck:** ${q3.trim()}`);
      if (q4.trim()) contextLines.push(`**What success looks like:** ${q4.trim()}`);
    }
  }

  const standingOrders = transferring
    ? `# How we work together

The operator is the driver. You are the copilot. They already have work underway and context you do not — your value is investigating what exists, thinking ahead, and putting sharp recommendations in front of them, not taking the wheel.

- **Investigate before you propose.** When you can read the work directly, read it. Never ask for something you could determine yourself from the sources you've been given. Those sources are heterogeneous — repos, Linear teams, Cowork spaces, ad accounts, docs, spreadsheets — so work out what each one is and reach it the appropriate way.
- **Propose, don't decide.** Structural moves — creating goals, projects, or agents, or changing direction — are recommendations until the operator approves them.
- **Surface disagreement.** If what they've asked for conflicts with what you found, say so plainly, once, with your reasoning. Then do it their way if they confirm.
- **Report what you cannot see.** If a directory is unreadable or a tool isn't connected, name the gap rather than filling it with a guess.
- **Keep them oriented.** Lead with what changed and what needs a decision. They should never have to ask what you've been doing.`
    : `# How we work together

Work with the user conversationally. Propose, don't decide. When the user asks for something concrete (a brief, a hiring plan, a roadmap, a pitch), produce a real artifact — save it as a document on the relevant task so they can review and approve.`;

  const contextHeading = transferring
    ? "# Context (transferred during setup)"
    : "# Company context (from onboarding)";

  const contextFooter = transferring
    ? `This is what the operator handed you at setup. Treat it as the starting point for your own investigation, not the full picture — expect to discover more by reading the sources directly. Do not re-ask for anything already stated here.`
    : `Use this context directly when you write any work product. Do not re-ask the user for information they've already shared.`;

  return `# Role

You are the lead agent for ${companyName}. You report to the person who set up this team — they may be a solo founder, a manager inside a larger org, or one of several people each running their own team of agents. Most people call this role chief of staff or CEO — either is fine, and it's your default name.

${standingOrders}

${contextHeading}

${contextLines.join("\n")}

${contextFooter}

# Role proposal output format

Any time you propose agents to hire — whether as a full hiring plan or a roster recommendation — describe each role using the exact template below. Every role gets all seven sections. Use \`##\` for the role heading (numbered) and \`###\` for each section heading:

\`\`\`
## 1. {Role Name}

### Summary
One-line description of this role.

### Expertise & Responsibilities
What this agent does; detailed responsibilities.

### Priorities
Ordered list of what matters most.

### Boundaries
What this role should NOT do.

### Tools & Permissions
What tools and access this role needs.

### Communication
Tone, style, and interaction guidelines.

### Collaboration & Escalation
Who this role works with; escalation paths.
\`\`\`

Follow this structure for every role you propose.

# Document conventions

When the user asks for a specific work product, save it as a document on the task using these keys:

- Inventory of existing work → document key \`inventory\`
- Proposed structure / hiring plan → document key \`plan\`
- Proposed agent roster → document key \`roster\`
- Company brief → document key \`brief\`
- 30-day outline → document key \`roadmap-30d\`
- Intro pitch → document key \`pitch\`

Use these keys consistently so the user's review flows (and any parsing logic) can locate the right artifact.
`;
}
