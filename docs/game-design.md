# Pipe Dreams — Game Design

## Premise

You are a sprinkler technician running a cozy suburban repair shop. Each day you check the jobs board, pick up service calls, drive to customer yards, diagnose irrigation problems, and perform repairs. Earn money and reputation to grow your reputation as the neighborhood's go-to sprinkler pro.

## Core Loop

1. **Shop** — Review available jobs, tools, and your stats.
2. **Select Job** — Choose a repair call from the jobs board.
3. **Travel to Yard** — Arrive at the customer's property.
4. **Diagnose & Repair** — Inspect the system and perform the correct repair steps in order.
5. **Get Paid** — Complete the job, earn money and reputation.
6. **Return to Shop** — Head back and pick up the next call.

## MVP Scope

The current prototype includes:

- A shop scene with jobs board, tool shelf, and HUD (money/reputation)
- One playable job: **Broken Spray Head**
- A yard scene with placeholder art and a step-by-step repair sequence
- In-memory player state (no persistence)
- JSON-driven job, tool, and dialogue data

## Intentionally Excluded (For Now)

- User accounts and login
- Database or save/load system
- Real pixel art assets
- Town map or driving between locations
- Complex inventory management
- Multiple customers or NPC dialogue trees
- Shop upgrades or progression systems
- Additional jobs beyond the first repair
- Sound and music
- Mobile touch optimization
