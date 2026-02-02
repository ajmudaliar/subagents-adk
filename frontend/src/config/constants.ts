export const BOT_CONFIG = {
  name: "Multiagent Assistant",
  avatar: "https://files.bpcontent.cloud/2025/11/19/21/20251119210301-2SLGBPIY.png",
  description: "A multiagent AI assistant powered by Botpress.",
} as const;

// Set VITE_CLIENT_ID in .env (see .env.example)
export const CLIENT_ID = import.meta.env.VITE_CLIENT_ID as string;
    