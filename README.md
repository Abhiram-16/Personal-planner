# Summit

[![CI](https://github.com/Abhiram-16/Personal-planner/actions/workflows/ci.yml/badge.svg)](https://github.com/Abhiram-16/Personal-planner/actions/workflows/ci.yml)

A calm daily planner for building discipline across every area of life. Ticking off habits and tasks moves a climber up a mountain trail, and finishing the day reaches the summit.

Built with Next.js, TypeScript, Tailwind CSS and (soon) Supabase. Health data will arrive from an Amazfit watch through Android Health Connect, and Claude can act as an assistant through an MCP connector.

## Run it locally

Needs Node.js 24 or newer.

```bash
npm install
cp .env.example .env.local   # fill in values as later days add them
npm run dev                  # http://localhost:3000
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate route types, then `tsc --noEmit` |
| `npm test` | Unit tests (Vitest) |
| `npm run format` | Format with Prettier |
| `npm run check` | Everything CI runs: format check, lint, typecheck, test, build |
| `npm run signing-key:new` | Make the private key that signs tokens for the Claude connector (written to `.env.local`, never printed) |

## Claude connector

Claude can read your planner through an MCP server at `/api/mcp`. See [docs/claude-connector.md](docs/claude-connector.md) for how requests are checked, the one-time key setup, and how to connect Claude.
