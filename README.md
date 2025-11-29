# Multi-Agent ADK

A multi-agent conversational AI system built with Botpress ADK using the **orchestrator-worker pattern**. This project demonstrates how to build specialized AI agents that work together to handle different domains of user requests.

https://screen.studio/share/RyohKHd9

## Overview

```
┌───────────────────────────────────────────────────────────────────────────┐
│                                  User                                      │
└─────────────────────────────────────┬─────────────────────────────────────┘
                                      │
                                      ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                              Orchestrator                                  │
│  Routes requests to specialist agents and synthesizes responses            │
└────┬──────────────┬──────────────┬──────────────┬──────────────┬──────────┘
     │              │              │              │              │
     ▼              ▼              ▼              ▼              ▼
┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────────┐
│ HR Agent │ │ IT Agent │ │  Sales   │ │ Finance  │ │     Docs Agent       │
│          │ │          │ │  Agent   │ │  Agent   │ │  (Knowledge Base)    │
└──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────────────────┘
```

## Project Structure

```
multiagent-adk/
├── bot/              # Backend agent system (Botpress ADK)
│   └── src/
│       ├── conversations/  # Orchestrator conversation handler
│       ├── subagent/       # SubAgent framework
│       ├── agents/         # Specialist agents (HR, IT, Sales, Finance, Docs)
│       └── knowledge/      # Knowledge bases
│
├── frontend/         # Web UI (React + Vite)
│   └── src/
│       ├── components/     # Message renderers
│       ├── config/         # Bot configuration
│       └── hooks/          # React hooks
│
└── README.md         # This file
```

## Quick Start

### Prerequisites

- [Bun](https://bun.sh) (package manager)
- [Botpress ADK CLI](https://botpress.com/docs/adk)

### 1. Setup the Bot

```bash
cd bot
bun install
adk dev      # Start development server
```

### 2. Setup the Frontend

```bash
cd frontend
bun install
bun run dev  # Start Vite dev server
```

### 3. Deploy

```bash
cd bot
adk deploy   # Deploy to Botpress Cloud
```

Then update `frontend/src/config/constants.ts` with your webchat client ID.

## Features

- **Multi-Agent Architecture**: Specialist agents for HR, IT, Sales, Finance, and Documentation
- **Orchestrator Pattern**: Central orchestrator routes requests and synthesizes responses
- **Worker Mode**: Subagents run autonomously with `mode: "worker"` (no yielding)
- **Knowledge Integration**: Docs agent uses knowledge bases for Botpress documentation
- **Live UI Updates**: Collapsible SubAgent cards with real-time step tracking
- **Webchat Interface**: Modern React frontend with custom message renderers

## Documentation

- [Bot Documentation](./bot/README.md) - Agent architecture, SubAgent framework, adding new agents
- [Frontend Documentation](./frontend/README.md) - React UI, webchat integration, configuration

## Tech Stack

| Component | Technologies |
|-----------|--------------|
| **Bot** | Botpress ADK, TypeScript, llmz (worker mode) |
| **Frontend** | React 19, Vite 7, TypeScript, @botpress/webchat |
| **AI Models** | Configurable via ADK |

## Learn More

- [ADK Documentation](https://botpress.com/docs/adk)
- [Botpress Platform](https://botpress.com)
