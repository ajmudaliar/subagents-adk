import { Autonomous, z } from "@botpress/runtime";

/**
 * Definition of a sub-agent in the multi-agent system
 */
export type SubAgent = {
  name: string;
  description: string;
  positive_examples: string[];
  instructions: string;
  tools?: Autonomous.Tool[];
};

/**
 * Schema for handoff metadata
 */
export const HandoffSchema = z.object({
  targetAgent: z.string().describe("The name of the agent to hand off to"),
  reason: z.string().describe("The reason for handing off to this agent"),
});

export type HandoffData = z.infer<typeof HandoffSchema>;
