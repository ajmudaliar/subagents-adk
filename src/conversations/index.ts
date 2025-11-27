import { Conversation, z } from "@botpress/runtime";
import { MultiAgentOrchestrator } from "../orchestrator";
import { MainAgent, HRAgent, ITAgent, SalesAgent } from "../agents";

// Initialize all agents
const agents = [MainAgent, HRAgent, ITAgent, SalesAgent];

export default new Conversation({
  channel: "chat.channel",

  // State to persist the current agent across messages
  state: z.object({
    currentAgent: z.string().default("main"),
  }),

  handler: async ({ message, state, conversation, execute }) => {
    // Ensure we have a valid agent name, default to "main" if undefined
    const currentAgentName = state.currentAgent || "main";

    // Debug: show current agent
    await conversation.send({
      type: "text",
      payload: { text: `🤖 [${currentAgentName.toUpperCase()}]` },
    });

    // Create orchestrator with persisted agent state
    const orchestrator = new MultiAgentOrchestrator(agents, currentAgentName);

    // Get current agent's context
    const currentAgent = orchestrator.currentAgent;

    // Execute with the current agent's configuration
    const result = await execute({
      instructions: orchestrator.buildInstructions(),
      tools: currentAgent.tools || [],
      exits: orchestrator.getAllExits(),
    });

    // Check the inner result for exit info
    const innerResult = (result as any)?.result;

    if (innerResult && "exit" in innerResult) {
      const exitName = innerResult.exit?.name;

      if (exitName && exitName.startsWith("handoff_")) {
        const exitOutput = innerResult.output || innerResult.result;
        const fromAgent = orchestrator.currentAgentName;
        orchestrator.handleHandoff(exitName, exitOutput);
        state.currentAgent = orchestrator.currentAgentName;

        // Debug: show handoff
        await conversation.send({
          type: "text",
          payload: { text: `↪️ Handoff: ${fromAgent.toUpperCase()} → ${state.currentAgent.toUpperCase()}` },
        });

        // Immediately execute with the new agent so they can respond
        const newAgent = orchestrator.currentAgent;
        await execute({
          instructions: orchestrator.buildInstructions(),
          tools: newAgent.tools || [],
          exits: orchestrator.getAllExits(),
        });
      } else if (exitName === "end_conversation") {
        state.currentAgent = "main";
      }
    }
  },
});
