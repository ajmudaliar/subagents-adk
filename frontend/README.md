# Multi-Agent ADK Frontend

A React-based web interface for the Multi-Agent ADK bot, built with Vite and the Botpress Webchat library.

## Getting Started

1. Install dependencies:
   ```bash
   bun install
   ```

2. Start development server:
   ```bash
   bun run dev
   ```

3. Build for production:
   ```bash
   bun run build
   ```

## Architecture

```
src/
├── App.tsx                    # Main React component with webchat
├── main.tsx                   # React entry point
├── components/
│   ├── TextRenderer.tsx       # Standard message bubble renderer
│   └── CustomTextRenderer.tsx # Debug step indicator renderer
├── config/
│   └── constants.ts           # Bot configuration (name, avatar, client ID)
└── hooks/
    └── useEnrichedMessages.ts # Message enrichment & sorting
```

## Features

### Webchat Integration

The frontend uses `@botpress/webchat` to connect to the deployed bot:

```typescript
import { useWebchat, Webchat, WebchatProvider } from "@botpress/webchat";

const client = useWebchat({ clientId: BOT_CLIENT_ID });
```

### Custom Message Renderers

The UI includes custom renderers for different message types:

- **TextRenderer**: Standard message bubbles using the default Botpress bubble component
- **CustomTextRenderer**: Renders debug step indicators (messages with URL='step') showing agent execution status

### Message Enrichment

The `useEnrichedMessages` hook:
- Adds direction (incoming/outgoing) to messages
- Includes sender information
- Sorts current turn messages by timestamp

## Configuration

Update `src/config/constants.ts` to configure your bot:

```typescript
export const BOT_NAME = "Multi-Agent Assistant";
export const BOT_AVATAR = "https://your-avatar-url.png";
export const BOT_DESCRIPTION = "Your bot description";
export const BOT_CLIENT_ID = "your-webchat-client-id";
```

The client ID is obtained from your Botpress workspace after deploying the bot.

## Development

### Tech Stack

- **React 19** - UI framework
- **TypeScript 5.9** - Type safety
- **Vite 7** - Build tool with HMR
- **@botpress/webchat** - Botpress webchat integration

### Scripts

| Script | Description |
|--------|-------------|
| `bun run dev` | Start development server |
| `bun run build` | Build for production |
| `bun run lint` | Run ESLint |
| `bun run preview` | Preview production build |

## Connecting to the Bot

1. Deploy the bot from the `../bot` directory:
   ```bash
   cd ../bot
   adk deploy
   ```

2. Get the webchat client ID from your Botpress workspace

3. Update `BOT_CLIENT_ID` in `src/config/constants.ts`

4. Start the frontend development server

## Learn More

- [Botpress Webchat Documentation](https://botpress.com/docs/webchat)
- [React Documentation](https://react.dev)
- [Vite Documentation](https://vite.dev)
