import { Autonomous, context } from "@botpress/runtime";
import {
  type SubAgentConfig,
  type SubAgentOutput,
  SubAgentInputSchema,
  SubAgentOutputSchema,
  SubAgentExit,
} from "./types";
import { truncate } from "../utils/truncate";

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
    try {
      // Get execute and step from context (set by orchestrator)
      let execute: Autonomous.ConvoExecuteFn;
      let step: (msg: string) => void;
      try {
        // @ts-ignore - HACK to access execute outside of Conversation Handler.
        execute = context.get("execute") as Autonomous.ConvoExecuteFn;
        // @ts-ignore - HACK to access step function from orchestrator.
        step = context.get("step") as (msg: string) => void;
      } catch (e: any) {
        return {
          success: false,
          result: `Context error: ${e?.message}`,
          needsInput: false,
        };
      }

      // Build context string from provided context
      const contextStr = input.context
        ? Object.entries(input.context)
            .map(([k, v]) => `${k}: ${JSON.stringify(v)}`)
            .join("\n")
        : "No additional context provided.";

      // Run the subagent in Worker Mode (no yielding, autonomous until exit)
      const result = await execute({
        mode: "worker",
        instructions: `${this.config.instructions}

## Your Task
${input.task}

## Context
${contextStr}

## How to Complete
1. Use your available tools to accomplish the task
2. When finished, return via the "done" exit with your results
3. If you need more information from the user, set needsInput=true and provide questions

## Return Format
\`\`\`typescript
return {
  action: 'done',
  success: true,           // false if task failed
  result: 'Summary here',  // what was accomplished
  data: { ... },           // optional structured data
  needsInput: false,       // true if you need more info
  questions: []            // questions to ask if needsInput
}
\`\`\``,
        tools: this.config.tools,
        knowledge: this.config.knowledge,
        exits: [SubAgentExit],
        iterations: this.config.maxIterations,
        hooks: {
          onTrace: ({ trace }) => {
            const agentName = this.config.name.toUpperCase();
            // Capture agent's thinking (comments in generated code)
            if (trace.type === "comment") {
              step(` [>] ${agentName} 💭 ${trace.comment}`);
            }
            // Capture explicit think signals
            if (trace.type === "think_signal") {
              step(` [>] ${agentName} 🤔 thinking...`);
            }
            // Capture tool calls via trace (compare with onBeforeTool/onAfterTool)
            if (trace.type === "tool_call") {
              // step(` DEBUG : ${JSON.stringify(trace, null, 2)}`);
              step(` [>] ${agentName} 🔧 ${trace.tool_name}(${truncate(trace.input)}) → ${truncate(trace.output)}`);
            }
          },
        },
      });

      // Extract result from exit
      if (result.is(SubAgentExit)) {
        return result.output;
      }

      // Fallback if no exit was triggered
      return {
        success: false,
        result: "The subagent could not complete the task within the iteration limit",
        needsInput: true,
        questions: ["Could you provide more details about what you need?"],
      };
    } catch (error: any) {
      return {
        success: false,
        result: `Error occurred: ${error?.message || "Unknown error"}`,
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
