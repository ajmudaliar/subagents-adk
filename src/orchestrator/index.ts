import { Autonomous, z } from "@botpress/runtime";
import type { SubAgent, HandoffData } from "../agents/types";

/**
 * Multi-Agent Orchestrator for ADK
 *
 * Manages agent handoffs and provides the context for AI execution.
 * Ported from llmz pattern but adapted for ADK's execute() function.
 */
export class MultiAgentOrchestrator {
  private _agents: SubAgent[];
  private _currentAgentName: string;
  private _previousHandoffs: Array<{
    from: string;
    to: string;
    reason: string;
  }> = [];

  constructor(agents: SubAgent[], initialAgentName: string) {
    this._agents = agents;
    this._currentAgentName = initialAgentName;
  }

  /**
   * Get the current active agent
   */
  get currentAgent(): SubAgent {
    const agent = this._agents.find((agent) => agent.name === this._currentAgentName);
    if (!agent) {
      throw new Error(`Current agent ${this._currentAgentName} not found`);
    }
    return agent;
  }

  /**
   * Get the name of the current agent
   */
  get currentAgentName(): string {
    return this._currentAgentName;
  }

  /**
   * Get all agents except the current one (available for handoff)
   * For sub-agents, always include "main" as an option to return to
   */
  get availableAgents(): SubAgent[] {
    return this._agents.filter((agent) => agent.name !== this._currentAgentName);
  }

  /**
   * Check if current agent is a sub-agent (not main)
   */
  get isSubAgent(): boolean {
    return this._currentAgentName !== "main";
  }

  /**
   * Set the current agent by name
   */
  setCurrentAgent(agentName: string): void {
    if (!this._agents.some((agent) => agent.name === agentName)) {
      throw new Error(`Agent ${agentName} does not exist`);
    }
    this._currentAgentName = agentName;
  }

  /**
   * Create handoff tools for all available agents
   * These are Autonomous.Exit instances that the AI can use to hand off to other agents
   */
  createHandoffExits(): Autonomous.Exit[] {
    return this.availableAgents.map((agent) => {
      return new Autonomous.Exit({
        name: `handoff_${agent.name}`,
        description: `Hand off to the ${agent.name} agent.
The ${agent.name} agent is specialized in: ${agent.description}

Examples of when to use this handoff:
${agent.positive_examples.map((ex) => `- "${ex}"`).join("\n")}`,
        schema: z.object({
          reason: z.string().describe(`Reason for handing off to the ${agent.name} agent`),
        }),
      });
    });
  }

  /**
   * Create the end conversation exit
   */
  createEndConversationExit(): Autonomous.Exit {
    return new Autonomous.Exit({
      name: "end_conversation",
      description: "End the conversation when the user's request has been fully addressed",
    });
  }

  /**
   * Get all exits (handoffs + end conversation)
   */
  getAllExits(): Autonomous.Exit[] {
    return [...this.createHandoffExits(), this.createEndConversationExit()];
  }

  /**
   * Build instructions for the current agent including handoff information
   */
  buildInstructions(): string {
    const agentList = this.availableAgents
      .map((a) => `- ${a.name}: ${a.description}`)
      .join("\n");

    // Different instructions for main vs sub-agents
    if (this.isSubAgent) {
      return `You are a multi-agent system that can handle various inquiries.
You are currently the "${this.currentAgent.name}" agent: ${this.currentAgent.description}

## Your Instructions
${this.currentAgent.instructions}

## Handoff Rules
You are a specialized agent. Follow these rules:

1. **Stay focused**: Handle requests related to your specialty (${this.currentAgent.name}).

2. **Hand back to main**: Hand off to the "main" agent when:
   - User asks general questions ("what can you do?", "what else can you help with?")
   - User changes topic to something unrelated to your specialty
   - User says "nevermind", "cancel", or indicates they don't want your help anymore
   - User asks about capabilities beyond your specialty

3. **Hand to other specialists**: If the user clearly needs another specialist (e.g., you're HR and they ask about IT), hand off to that specialist directly.

When handing off:
- Briefly acknowledge the user
- Use the appropriate handoff exit

Available agents for handoff:
${agentList}

## End Conversation
When the user's request has been fully addressed and they indicate they're done, use the end_conversation exit.`;
    }

    // Main agent instructions
    return `You are a multi-agent system that can handle various inquiries.
You are the "${this.currentAgent.name}" agent: ${this.currentAgent.description}

## Your Instructions
${this.currentAgent.instructions}

## Handoff Rules
You are the main routing agent. Follow these rules:

1. **Route specialized requests**: If the user needs help with HR, IT, or Sales topics, hand off to the appropriate specialist.

2. **Handle general questions**: Answer general questions yourself (math, greetings, general knowledge).

3. **When in doubt**: If unsure which agent should handle a request, ask the user for clarification.

When handing off:
- Briefly acknowledge the user
- Use the appropriate handoff exit

Available specialists:
${agentList}

## End Conversation
When the user's request has been fully addressed and they indicate they're done, use the end_conversation exit.`;
  }

  /**
   * Process a handoff result
   * Returns true if a handoff occurred, false otherwise
   */
  handleHandoff(exitName: string, exitData?: { reason?: string }): boolean {
    // Check if this is a handoff exit
    if (!exitName.startsWith("handoff_")) {
      // Not a handoff, reset previous handoffs
      this._previousHandoffs = [];
      return false;
    }

    // Extract agent name from exit name (e.g., "handoff_hr" -> "hr")
    const targetAgentName = exitName.replace("handoff_", "");
    const reason = exitData?.reason || "No reason provided";

    // Check for circular handoffs
    if (this._previousHandoffs.some((h) => h.from === targetAgentName)) {
      // Reset and stay with current agent
      this._previousHandoffs = [];
      return false;
    }

    // Record the handoff
    this._previousHandoffs.push({
      from: this._currentAgentName,
      to: targetAgentName,
      reason,
    });

    // Perform the handoff
    this.setCurrentAgent(targetAgentName);
    return true;
  }

  /**
   * Reset handoff history
   */
  resetHandoffHistory(): void {
    this._previousHandoffs = [];
  }

  /**
   * Get handoff history for debugging
   */
  getHandoffHistory(): Array<{ from: string; to: string; reason: string }> {
    return [...this._previousHandoffs];
  }
}
