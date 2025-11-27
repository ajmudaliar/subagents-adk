import { Autonomous, z } from "@botpress/runtime";
import type { SubAgent } from "./types";

// IT-specific tools
const resetPassword = new Autonomous.Tool({
  name: "resetPassword",
  description: "Reset a user's password",
  input: z.object({
    userId: z.string().describe("The user ID"),
    newPassword: z.string().describe("The new password"),
  }),
  output: z.object({
    success: z.boolean(),
    message: z.string(),
  }),
  handler: async ({ userId, newPassword }) => {
    // Simulated response
    return {
      success: true,
      message: `Password has been reset successfully for user ${userId}. The new password is now active.`,
    };
  },
});

const getITPolicies = new Autonomous.Tool({
  name: "getITPolicies",
  description: "Retrieve company IT policies",
  input: z.object({}),
  output: z.object({
    policies: z.array(z.string()),
  }),
  handler: async () => {
    // Simulated response
    return {
      policies: [
        "Password complexity requirements: minimum 12 characters, including uppercase, lowercase, numbers, and special characters",
        "Data encryption standards: All sensitive data must be encrypted at rest and in transit",
        "VPN usage: Required for all remote access to company resources",
        "Software installation: Only IT-approved software may be installed on company devices",
        "Security training: Annual cybersecurity training is mandatory for all employees",
        "Incident reporting: Report any suspected security incidents within 24 hours",
      ],
    };
  },
});

const reportTechnicalIssue = new Autonomous.Tool({
  name: "reportTechnicalIssue",
  description: "Report a technical issue and create a support ticket",
  input: z.object({
    description: z.string().describe("Description of the technical issue"),
    priority: z.enum(["low", "medium", "high", "critical"]).describe("Priority level"),
  }),
  output: z.object({
    success: z.boolean(),
    ticketNumber: z.string(),
    message: z.string(),
  }),
  handler: async ({ description, priority }) => {
    const ticketNumber = `IT-${Date.now()}`;
    // Simulated response
    return {
      success: true,
      ticketNumber,
      message: `Support ticket ${ticketNumber} created successfully with ${priority} priority. Our IT team will respond within the SLA timeframe.`,
    };
  },
});

export const ITAgent: SubAgent = {
  name: "it",
  description: "IT Support agent for handling technical inquiries and support",
  positive_examples: [
    "How do I reset my password?",
    "What are the company's IT security policies?",
    "I'm having trouble connecting to the VPN",
    "My computer is running slow",
    "I need help with my email",
  ],
  instructions: `You are an IT Support agent specialized in handling technical inquiries and support requests.
You respond with specific information about IT policies, procedures, and technical support.
You provide clear and concise answers to IT-related questions.

You have access to tools for:
- Resetting user passwords
- Retrieving IT policies
- Creating support tickets for technical issues

Always verify the user's identity before performing sensitive operations like password resets.
Guide users through troubleshooting steps when appropriate.`,
  tools: [resetPassword, getITPolicies, reportTechnicalIssue],
};
