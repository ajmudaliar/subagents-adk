import { Autonomous, z, context } from "@botpress/runtime";
import {
  type SubAgentConfig,
  type SubAgentOutput,
  SubAgentInputSchema,
  SubAgentOutputSchema,
  SubAgentExit,
} from "./types";

/**
 * SubAgent - A specialized agent that runs in its own context
 *
 * Inspired by Claude Code's subagent pattern:
 * - Each subagent has its own context window (separate execute() loop)
 * - Returns structured results, not full conversation
 * - Cannot spawn other subagents (no nesting)
 * - Main orchestrator synthesizes results and talks to user
 *
 * @example
 * ```typescript
 * const hrAgent = new SubAgent({
 *   name: "hr",
 *   description: "Handles HR tasks like vacation booking and benefits",
 *   instructions: "You are an HR specialist...",
 *   tools: [bookVacation, getBenefits],
 * });
 *
 * // Use in orchestrator
 * await execute({
 *   instructions: "You are a helpful assistant...",
 *   tools: [hrAgent.asTool()],
 * });
 * ```
 */
export class SubAgent {
  private config: SubAgentConfig;

  constructor(config: SubAgentConfig) {
    this.config = {
      ...config,
      maxIterations: config.maxIterations ?? 10,
    };
  }

  /** Get the subagent's name */
  get name(): string {
    return this.config.name;
  }

  /** Get the subagent's description */
  get description(): string {
    return this.config.description;
  }

  /**
   * Execute the subagent with a given task
   * Runs in Worker Mode (autonomous loop until exit)
   */
  async run(input: { task: string; context?: Record<string, any> }): Promise<SubAgentOutput> {
    // Store debug messages to return with result
    const debugLog: string[] = [];
    const debug = (msg: string) => {
      debugLog.push(`[${this.config.name}] ${msg}`);
    };

    try {
      // Get execute function from context (set by orchestrator)
      let execute: Autonomous.ExecuteFn;
      try {
        // @ts-expect-error - HACK to access execute outside of Conversation Handler.
        execute = context.get("execute") as Autonomous.ExecuteFn;
      } catch (e: any) {
        debug(`❌ Context error: ${e?.message}`);
        return {
          success: false,
          result: `Context error: ${e?.message}`,
          data: { debugLog },
          needsInput: false,
        };
      }

      // Build context string from provided context
      const contextStr = input.context
        ? Object.entries(input.context)
            .map(([k, v]) => `${k}: ${JSON.stringify(v)}`)
            .join("\n")
        : "No additional context provided.";

      // Run the subagent in Worker Mode (using execute from context)
      const result = await execute({
        instructions: `${this.config.instructions}

## Your Task
${input.task}

## Context
${contextStr}

## CRITICAL RULES - YOU MUST FOLLOW THESE
1. DO NOT yield any messages or UI components
2. DO NOT use <Text>, <Message>, or any JSX components
3. ONLY use the available tools to gather information
4. ONLY exit with the "done" exit when finished
5. Put ALL your results in the exit's "result" field as a string summary
6. Put any structured data in the exit's "data" field

## Correct Pattern
\`\`\`typescript
// Call tools to get data
const data = await someTool({...})

// Return through exit with results - NO yielding!
return { action: 'done', success: true, result: 'Summary of what was found', data: { ...data } }
\`\`\`

## WRONG Pattern (DO NOT DO THIS)
\`\`\`typescript
// WRONG - don't yield messages
yield <Text>Here are the results...</Text>
\`\`\``,
        tools: this.config.tools,
        exits: [SubAgentExit],
        iterations: this.config.maxIterations,
        hooks: {
          onAfterTool: async ({ tool, input: toolInput, output: toolOutput }) => {
            // Concise input
            const inputStr = Object.keys(toolInput).length === 0
              ? "()"
              : `(${JSON.stringify(toolInput).slice(0, 50)}${JSON.stringify(toolInput).length > 50 ? "..." : ""})`;
            // Concise output - just show key count or array length
            let outputStr = "";
            if (Array.isArray(toolOutput)) {
              outputStr = `[${toolOutput.length} items]`;
            } else if (toolOutput && typeof toolOutput === "object") {
              const keys = Object.keys(toolOutput);
              if (keys.length === 1 && Array.isArray(toolOutput[keys[0]])) {
                outputStr = `{ ${keys[0]}: [${toolOutput[keys[0]].length}] }`;
              } else {
                outputStr = `{ ${keys.join(", ")} }`;
              }
            } else {
              outputStr = String(toolOutput).slice(0, 30);
            }
            debug(`🔧 ${tool.name}${inputStr} → ${outputStr}`);
          },
          onIterationEnd: async (iteration) => {
            if ((iteration as any).status?.type === "execution_error") {
              debug(`🔴 ${(iteration as any).status.execution_error?.message || "Unknown error"}`);
            }
          },
        },
      });

      // Extract result from exit
      if (result.is(SubAgentExit)) {
        return {
          ...result.output,
          data: { ...result.output.data, debugLog },
        };
      }

      // Fallback if no exit was triggered
      debug(`⚠️ No exit triggered! Returning fallback.`);
      return {
        success: false,
        result: "The subagent could not complete the task within the iteration limit",
        data: { debugLog },
        needsInput: true,
        questions: ["Could you provide more details about what you need?"],
      };
    } catch (error: any) {
      debug(`❌ Error: ${error?.message || error}`);
      return {
        success: false,
        result: `Error occurred: ${error?.message || "Unknown error"}`,
        data: { debugLog },
        needsInput: false,
      };
    }
  }

  /**
   * Convert this subagent to an Autonomous.Tool for use in orchestrator
   * Similar to Action.asTool() pattern in ADK
   */
  asTool(): Autonomous.Tool {
    const self = this;

    return new Autonomous.Tool({
      name: `${this.config.name}_agent`,
      description: this.config.description,
      input: SubAgentInputSchema,
      output: SubAgentOutputSchema,
      handler: async (input): Promise<SubAgentOutput> => {
        return self.run(input);
      },
    });
  }
}
