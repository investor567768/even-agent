# Agents Open for Business: the organisers' rubric

Copied word for word from the official Loops House skill (version 0.6.0, saved 29 Nov 2026), which the organisers generated from their own event data. Cross-checked against https://www.loops.house/agents-open-for-business.
Keep this file in the project repo. Re-check before submitting.

## Deadline
Mon 7 Dec 2026, 9:00 AM London time (10:00 Lagos). AskBots review round 2: Fri 4 Dec. Winners: Fri 11 Dec.

## Judging criteria (exact wording)

### Stablecoin Corridors | Textile FX (sponsor slug: `stablecoin-corridors`)
Prizes: 1st $1,000, 2nd $600, 3rd $400. Bounty: "Top-scoring agent that moves money in local stablecoins for a named user, converting on Textile FX, with tagged payments to independent recipients."

| Criterion | Weight | What the judges look for |
|---|---|---|
| Quality of execution | 25% | It works on Celo mainnet end to end, the repo is clear, and a judge can follow the README to reproduce the core flow. |
| Clear value proposition | 25% | The submission says in one or two sentences what the agent does, for whom, and why that beats how it is done today. |
| Initial traction with tagged onchain activity | 25% | Tagged transactions and x402 payments to registered PayTo addresses, from independent users, during the hackathon window. Repeat use weighs more than one-off volume. Paid calls from the agent to services on buy count in its favour. |
| A named user and a real job done | 25% | The submission names a person or business, the job the agent does for them, and what it saves them in time or money. |

Track requirements (from the event page): at least one tagged Textile FX conversion on Celo mainnet in a listed corridor (USD₮ to/from cNGN, IDRX, wARS, wBRL, wMXN, wCOP), used in the product flow; payments in a local stablecoin reach a recipient outside the team; ERC-8004 identity. Arbitrage, self-trading and acting as a Textile maker do not count.

### Smart Agentic Wallets | Altana (sponsor slug: `altana`)
Prizes: 1st $750 + 25,000 XP, 2nd $250 + 10,000 XP. Bounty: "Top-scoring agent working from an Altana wallet on Celo mainnet, under a session key a person grants and can revoke, with real use and a named user." XP goes to the Altana wallet the team built with.
Product reviews: 5,000 XP each, up to 10, one per team. Must be specific, reproducible and new, posted in the SDK - Bug Report channel of Altana's Telegram group, by builders with an Altana wallet and onchain session key on Celo mainnet, each with its transaction hash.

| Criterion | Weight | What the judges look for |
|---|---|---|
| Quality of execution | 25% | It works on Celo mainnet end to end, the repo is clear, and a judge can follow the README to reproduce the core flow. |
| Clear value proposition | 25% | The submission says in one or two sentences what the agent does, for whom, and why that beats how it is done today. |
| Initial traction with tagged onchain activity | 25% | Tagged transactions and x402 payments to registered PayTo addresses, from independent users, during the hackathon window. Repeat use weighs more than one-off volume. Paid calls from the agent to services on buy count in its favour. |
| A named user and a real job done | 25% | The submission names a person or business, the job the agent does for them, and what it saves them in time or money. |

Track requirement: the agent acts from a non-custodial Altana wallet under a session key a person grants (per-token spend cap, contract allowlist, expiry), enforced onchain and revocable in one transaction.

### Online & Onchain Checkout | Agent Vault (sponsor slug: `agent-vault`)
Prizes: 1st $700, 2nd $300.

| Criterion | Weight | What the judges look for |
|---|---|---|
| Quality of the integration | 30% | Agent Vault is central to what the product does, not an add-on. It works on Celo mainnet end to end, and a judge can follow the README to reproduce the core flow. |
| Innovation and value proposition | 30% | The submission says what the agent does, for whom, and what Agent Vault makes possible that was hard to do before. |
| A named user and a real job done | 25% | The submission names a person or business, the job the agent does for them, and what it saves them in time or money. |
| Real use | 15% | The product is used during the hackathon, including x402 payments the agent makes or receives. Paid calls from the agent to services on buy count in its favour. |

### Verified Agent Payments | Self Agent ID (sponsor slug: `self-agent-id`)
Prizes: 1st $700, 2nd $300.

| Criterion | Weight | What the judges look for |
|---|---|---|
| Quality of the integration | 30% | Self Agent ID is central to what the product does, not an add-on: the human proof check changes who gets served, paid or limited. It works on Celo mainnet end to end, and a judge can follow the README to reproduce the core flow. |
| Innovation and value proposition | 30% | The submission says what the agent or service does, for whom, and what Self Agent ID makes possible that was hard to do before. |
| A named user and a real job done | 25% | The submission names a person or business, the job the agent does for them, and what it saves them in time or money. |
| Real use | 15% | The product is used during the hackathon, including x402 payments the agent makes or receives. Paid calls from the agent to services on buy count in its favour. |

## What the submission form asks for
Built-in: name, tagline, pitch, description, repo URL, demo URL, video URL, bounty picks.

Extra fields (R = required):
- Agent wallet (R) — public address only, never a key
- Team contacts (R)
- Region
- Payout wallet on Celo (R)
- ERC-8004 agent ID (R) — registry 0x8004A169FB4a3325136EB29fA0ceB6D2e539a432, registered from the agent wallet
- Self Agent ID (mainnet agentId)
- Attribution tag (R)
- x402 PayTo address
- Named user (R)
- buy transaction hashes
- Altana Agent Wallets track details
- Stablecoin Corridors track details
- Agent Vault track details
- Self Agent ID track details
- Public X post
- Founder and/or Project Handles on X (R)
- Follow @Celo and @CeloDevs on X (R)

The entry is not complete until `loops project get --event agents-open-for-business` shows `project.celo.agentWallet`.

## Rules (all tracks)
- Celo mainnet only (chain id 42220). Testnets do not count.
- Attribution tag in every transaction you want counted. No backfill. Set it up before the first transaction.
- Public GitHub repo at registration that still resolves at judging.
- Code written from 20 Nov onward.
- Up to two winning tracks per project, one placement per track.
- Sponsored gas is not a builder contribution; describe the gas setup honestly.
- Independent user: a wallet outside your team, not funded by you or your main funder. Pools, routers, Textile makers and exchange wallets do not count. Arbitrage and self-trading score zero.

## Using the organisers' evaluator (do this before submitting)
`loops evaluate --event agents-open-for-business --sponsor <slug>` for every sponsor you target (free). It returns strengths, gaps and where to focus, and the judges probe the same points.
