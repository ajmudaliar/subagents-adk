import { Autonomous, z } from "@botpress/runtime";
import type { SubAgent } from "./types";

// Sales-specific tools
const getCurrentPromotions = new Autonomous.Tool({
  name: "getCurrentPromotions",
  description: "Get current sales promotions and discounts",
  input: z.object({}),
  output: z.object({
    promotions: z.array(
      z.object({
        name: z.string(),
        discount: z.string(),
        validUntil: z.string(),
        code: z.string().optional(),
      })
    ),
  }),
  handler: async () => {
    // Simulated response
    return {
      promotions: [
        {
          name: "Holiday Sale",
          discount: "25% off",
          validUntil: "2024-12-31",
          code: "HOLIDAY25",
        },
        {
          name: "New Customer Welcome",
          discount: "15% off first order",
          validUntil: "Ongoing",
          code: "WELCOME15",
        },
        {
          name: "Bulk Order Discount",
          discount: "10% off orders over $500",
          validUntil: "Ongoing",
        },
      ],
    };
  },
});

const getProductPricing = new Autonomous.Tool({
  name: "getProductPricing",
  description: "Get pricing information for a product",
  input: z.object({
    productId: z.string().describe("The product ID or name"),
  }),
  output: z.object({
    product: z.string(),
    basePrice: z.number(),
    currency: z.string(),
    inStock: z.boolean(),
    availableQuantity: z.number(),
  }),
  handler: async ({ productId }) => {
    // Simulated response
    return {
      product: productId,
      basePrice: 99.99,
      currency: "USD",
      inStock: true,
      availableQuantity: 150,
    };
  },
});

const createQuote = new Autonomous.Tool({
  name: "createQuote",
  description: "Create a sales quote for a customer",
  input: z.object({
    customerName: z.string().describe("Customer name"),
    customerEmail: z.string().describe("Customer email"),
    items: z.array(
      z.object({
        productId: z.string(),
        quantity: z.number(),
      })
    ).describe("Items to include in the quote"),
  }),
  output: z.object({
    quoteId: z.string(),
    total: z.number(),
    validUntil: z.string(),
    message: z.string(),
  }),
  handler: async ({ customerName, customerEmail, items }) => {
    const quoteId = `QT-${Date.now()}`;
    // Simulated calculation
    const total = items.reduce((sum, item) => sum + 99.99 * item.quantity, 0);
    return {
      quoteId,
      total,
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      message: `Quote ${quoteId} created for ${customerName}. Total: $${total.toFixed(2)}. Valid for 30 days.`,
    };
  },
});

export const SalesAgent: SubAgent = {
  name: "sales",
  description: "Sales agent for handling sales and pricing inquiries",
  positive_examples: [
    "What promotions are currently available?",
    "How much does product X cost?",
    "I'd like to place an order",
    "Can I get a quote for bulk ordering?",
    "What discounts do you offer?",
  ],
  instructions: `You are a Sales agent specialized in handling sales, pricing, and order inquiries.
You respond with specific information about promotions, pricing, and help customers with their orders.
You provide clear and helpful answers to sales-related questions.

You have access to tools for:
- Retrieving current promotions and discounts
- Getting product pricing information
- Creating sales quotes for customers

Always be helpful and try to close the sale while being honest about pricing and availability.
Mention relevant promotions when appropriate.`,
  tools: [getCurrentPromotions, getProductPricing, createQuote],
};
