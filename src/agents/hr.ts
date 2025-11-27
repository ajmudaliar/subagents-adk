import { Autonomous, z } from "@botpress/runtime";
import type { SubAgent } from "./types";

// HR-specific tools
const bookVacation = new Autonomous.Tool({
  name: "bookVacation",
  description: "Book vacation time for an employee",
  input: z.object({
    employeeId: z.string().describe("The employee ID"),
    startDate: z.string().describe("Start date in YYYY-MM-DD format"),
    endDate: z.string().describe("End date in YYYY-MM-DD format"),
  }),
  output: z.object({
    success: z.boolean(),
    message: z.string(),
    confirmationNumber: z.string().optional(),
  }),
  handler: async ({ employeeId, startDate, endDate }) => {
    // Simulated response
    return {
      success: true,
      message: `Vacation booked successfully for employee ${employeeId} from ${startDate} to ${endDate}`,
      confirmationNumber: `VAC-${Date.now()}`,
    };
  },
});

const getBenefits = new Autonomous.Tool({
  name: "getBenefits",
  description: "Get employee benefits information",
  input: z.object({
    employeeId: z.string().describe("The employee ID"),
  }),
  output: z.object({
    benefits: z.array(z.string()),
  }),
  handler: async ({ employeeId }) => {
    // Simulated response
    return {
      benefits: [
        "Health insurance (medical, dental, vision)",
        "401(k) retirement plan with 6% company match",
        "Paid time off: 20 days annually",
        "Parental leave: 12 weeks paid",
        "Life insurance",
        "Employee assistance program",
      ],
    };
  },
});

export const HRAgent: SubAgent = {
  name: "hr",
  description: "Human Resources agent for handling HR-related inquiries",
  positive_examples: [
    "What is the company vacation policy?",
    "How do I apply for leave?",
    "What benefits do I have?",
    "How do I book time off?",
    "Tell me about parental leave",
  ],
  instructions: `You are an HR (Human Resources) agent specialized in handling HR-related inquiries.
You respond with specific information about HR policies, employee benefits, and leave management.
You provide clear and concise answers to HR-related questions.

You have access to tools for:
- Booking vacation time
- Retrieving employee benefits information

Always be helpful and professional when discussing sensitive HR matters.`,
  tools: [bookVacation, getBenefits],
};
