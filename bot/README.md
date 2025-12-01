# Multi-Agent ADK

A multi-agent conversational bot built with Botpress ADK using the **orchestrator-worker pattern**.

## Getting Started

1. Install dependencies:
   ```bash
   bun install
   ```

2. Start development server:
   ```bash
   adk dev
   ```

3. Deploy your agent:
   ```bash
   adk deploy
   ```

## Architecture

```
┌───────────────────────────────────────────────────────────────────────────┐
│                                  User                                      │
└─────────────────────────────────────┬─────────────────────────────────────┘
                                      │
                                      ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                              Orchestrator                                  │
│  - Routes requests to specialists                                          │
│  - Handles greetings & general questions                                   │
│  - Synthesizes results for user                                            │
└────┬──────────────┬──────────────┬──────────────┬──────────────┬──────────┘
     │              │              │              │              │
     ▼              ▼              ▼              ▼              ▼
┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────────┐
│ HR Agent │ │ IT Agent │ │  Sales   │ │ Finance  │ │     Docs Agent       │
│          │ │          │ │  Agent   │ │  Agent   │ │                      │
│- Vacation│ │- Password│ │- Promos  │ │- Expenses│ │- Botpress docs       │
│- Benefits│ │- Tickets │ │- Quotes  │ │- Budgets │ │- Knowledge base      │
│- Policies│ │- Systems │ │- Orders  │ │- Reimb.  │ │  integration         │
└──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────────────────┘
```

### Key Principles

1. **Orchestrator talks to user** - Subagents never communicate directly with the user
2. **Worker Mode** - Subagents run with `mode: "worker"` (no yielding, autonomous until exit)
3. **Structured handoff** - Subagents return structured results, not conversation
4. **Delegate-first** - For domain tasks, delegate immediately and let the specialist handle it
5. **Live UI Updates** - Subagent execution is tracked with start/step/end messages

## Project Structure

```
src/
├── conversations/
│   └── index.ts          # Main orchestrator
├── subagent/
│   ├── subagent.ts       # SubAgent class
│   └── types.ts          # Shared types & schemas
├── agents/
│   ├── index.ts          # Agent exports
│   ├── hr.ts             # HR agent + tools
│   ├── it.ts             # IT agent + tools
│   ├── sales.ts          # Sales agent + tools
│   ├── finance.ts        # Finance agent + tools
│   └── docs.ts           # Docs agent + knowledge base
├── knowledge/
│   ├── index.ts          # Knowledge exports
│   └── botpress-docs.ts  # Website KB from Botpress docs
└── utils/
    └── truncate.ts       # Debug log truncation utility
```

## How It Works

### 1. Orchestrator (conversations/index.ts)

The orchestrator is a `Conversation` handler that:
- Responds to greetings and general questions directly
- Delegates domain-specific tasks to specialist agents
- Presents specialist results naturally to the user
- Sends UI step messages for subagent execution tracking

```typescript
export default new Conversation({
  channel: ["chat.channel", "webchat.channel"],
  handler: async ({ execute, conversation, channel }) => {
    // Step function for UI updates
    const step = (msg: string, data: StepData) => {
      conversation.send({
        type: "custom",
        payload: { url: "subagent", name: msg, data: { ...data, ts: Date.now() } },
      });
    };

    await execute({
      instructions: `...`,
      // Pass execute and step via dependency injection
      tools: [
        hrAgent.asTool(execute, step),
        itAgent.asTool(execute, step),
        ...
      ],
    });
  },
});
```

### 2. SubAgent Class (subagent/subagent.ts)

Each subagent:
- Has its own instructions and tools
- Runs in **Worker Mode** (`mode: "worker"`) - no yielding, autonomous execution
- Returns structured results via the `done` exit
- Sends step messages (start/thinking/tool/end) for UI tracking

```typescript
const myAgent = new SubAgent({
  name: "myagent",
  description: "What this agent does - shown to orchestrator",
  instructions: "Detailed instructions for the agent...",
  tools: [tool1, tool2],
});

// Use in orchestrator (pass execute and step for dependency injection)
tools: [myAgent.asTool(execute, step)]
```

### 3. Worker Mode

Subagents run with `mode: "worker"` which means:
- **No chat access** - Cannot see conversation transcript
- **No yielding** - Cannot send messages directly to user
- **Autonomous** - Runs until an Exit is called or max iterations reached

This eliminates the need for manual "don't yield" instructions.

### 4. Agent Output Schema

All subagents return the same structure:

```typescript
{
  success: boolean,      // Did the task complete?
  result: string,        // Human-readable summary
  data?: any,            // Structured data (optional)
  needsInput?: boolean,  // Does the agent need more info?
  questions?: string[],  // Questions to ask user (if needsInput=true)
}
```

## SubAgent UI

The frontend displays subagent execution with collapsible cards:

### Running State
```
┌────────────────────────────────────────────────┐
│ ⏳ DOCS → "what is a botpress table"           │
│    └─ 💭 Searching knowledge base...           │
└────────────────────────────────────────────────┘
```

### Completed State (Collapsed)
```
┌────────────────────────────────────────────────┐
│ ✅ DOCS → "what is a botpress table" (3 steps) ▶│
└────────────────────────────────────────────────┘
```

### Completed State (Expanded)
```
┌────────────────────────────────────────────────┐
│ ✅ DOCS → "what is a botpress table" (3 steps) ▼│
│    ├─ 💭 Searching knowledge base...           │
│    ├─ 🔧 search_knowledge(...) → {...}         │
│    └─ 💭 Constructing answer...                │
└────────────────────────────────────────────────┘
```

### Status Icons

| Icon | Meaning |
|------|---------|
| ⏳ | Agent running |
| ✅ | Success |
| ⚠️ | Needs more input from user |
| ❌ | Error |
| 💭 | Thinking (comment trace) |
| 🔧 | Tool call |

### Step Message Format

Messages are sent via `conversation.send()` with structured data:

```typescript
{
  type: "custom",
  payload: {
    url: "subagent",
    name: "⏳ DOCS → \"task...\"",  // Human readable
    data: {
      type: "start" | "thinking" | "tool" | "end",
      executionId: "exec-123-abc",
      agent: "docs",
      task: "Explain what a Botpress table is",
      stepCount: 3,  // Only on "end"
      ts: 1234567890,
    }
  }
}
```

## Knowledge Bases

Agents can be enhanced with knowledge bases to answer questions from external sources.

### Website Knowledge Base

The Docs agent uses a website knowledge base that indexes content from a sitemap:

```typescript
// src/knowledge/botpress-docs.ts
import { WebsiteKB } from "@botpress/adk";

export const botpressDocs = new WebsiteKB({
  name: "botpress-docs",
  sitemapUrl: "https://botpress.com/docs/sitemap.xml",
});

// src/agents/docs.ts
export const docsAgent = new SubAgent({
  name: "docs",
  description: "Answer questions about Botpress documentation",
  instructions: "You are a documentation specialist...",
  tools: [],
  knowledge: [botpressDocs],
});
```

### Using Knowledge in Agents

When an agent has knowledge sources, it can retrieve relevant context during execution. The knowledge is automatically queried based on the user's question.

## Adding a New Agent

### 1. Create the agent file

```typescript
// src/agents/finance.ts
import { z, Autonomous } from "@botpress/runtime";
const { Tool } = Autonomous;
import { SubAgent } from "../subagent";

// Define tools
const getExpenseReport = new Tool({
  name: "getExpenseReport",
  description: "Get expense report for an employee",
  input: z.object({
    employeeId: z.string().describe("Employee ID"),
    month: z.string().describe("Month (YYYY-MM)"),
  }),
  output: z.object({
    total: z.number(),
    items: z.array(z.object({
      description: z.string(),
      amount: z.number(),
    })),
  }),
  handler: async ({ employeeId, month }) => {
    // Your implementation
    return { total: 500, items: [] };
  },
});

// Create the agent
export const financeAgent = new SubAgent({
  name: "finance",
  description: `Delegate finance tasks to the Finance specialist.
Use for: expense reports, budget inquiries, reimbursements.`,
  instructions: `You are a Finance specialist.

## Capabilities
- Get expense reports (requires: employeeId, month)
- Check budgets (requires: departmentId)

## If missing required info
Return with needsInput=true:
\`\`\`
return { action: 'done', success: false, needsInput: true,
         result: 'Need more info', questions: ['What is your employee ID?'] }
\`\`\`

## When you have all info
\`\`\`
const result = await getExpenseReport({ employeeId, month })
return { action: 'done', success: true, result: 'Report retrieved', data: result }
\`\`\``,
  tools: [getExpenseReport],
});
```

### 2. Export the agent

```typescript
// src/agents/index.ts
export { hrAgent } from "./hr";
export { itAgent } from "./it";
export { salesAgent } from "./sales";
export { financeAgent } from "./finance";
export { docsAgent } from "./docs";
// Add your new agent here
```

### 3. Add to orchestrator

```typescript
// src/conversations/index.ts
import { hrAgent, itAgent, salesAgent, financeAgent, docsAgent } from "../agents";

// Update tools array (pass execute and step for dependency injection):
tools: [
  hrAgent.asTool(execute, step),
  itAgent.asTool(execute, step),
  salesAgent.asTool(execute, step),
  financeAgent.asTool(execute, step),
  docsAgent.asTool(execute, step),
  // Add your new agent here
],

// Update instructions to mention the new agent
```

## Configuration

### SubAgent Options

```typescript
new SubAgent({
  name: string,           // Unique identifier
  description: string,    // Shown to orchestrator for routing
  instructions: string,   // System prompt for the agent
  tools: Tool[],          // Available tools
  knowledge?: KB[],       // Optional knowledge bases
  maxIterations?: number, // Max loops (default: 10)
});
```

### Disabling Debug Logs

Remove or comment out the `hooks` in `conversations/index.ts`:

```typescript
await execute({
  instructions: `...`,
  tools: [...],
  // hooks: { ... },  // Comment out to disable debug logs
});
```

## Best Practices

1. **Keep agents focused** - One domain per agent
2. **Clear tool descriptions** - Help the LLM understand when to use each tool
3. **Specify requirements** - List required inputs in agent instructions
4. **Return needsInput** - Ask for missing information, don't guess
5. **Structured data** - Put details in `data`, summary in `result`

## Troubleshooting

### Agent not being called
- Check orchestrator instructions include the agent
- Verify agent description matches user's request

### Agent loops without completing
- Check agent has clear exit instructions
- Ensure tools return expected output format
- Increase `maxIterations` if task is complex

### "At least one model is required" error
- Ensure `execute` and `step` are passed to `asTool(execute, step)` for each subagent

## Learn More

- [ADK Documentation](https://botpress.com/docs/adk)
- [Botpress Platform](https://botpress.com)
