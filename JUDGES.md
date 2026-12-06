# For judges: Even, in five minutes

Every criterion below is quoted word for word from the organisers' rubric ([JUDGING.md](JUDGING.md)), with our answer and the proof directly under it. Every claim links to a Celo mainnet transaction, a file and line, or a live page.

**Start here (1 minute, no wallet needed)**

1. Watch the demo: https://youtu.be/rXwdH9nSgc4 (Altana session-key demo: https://youtu.be/Bb8RXQX4f8k)
2. Open the live proof: https://even-agent-app.vercel.app/#proof. The status card and every row come from the agent itself; tap any row to open it on Celoscan.
3. The raw feed, if a browser can't render the page: https://even-agent-production.up.railway.app/proof
4. The agent card: https://even-agent-app.vercel.app/.well-known/agent-card.json

| | |
|---|---|
| Agent wallet (Altana, EIP-7702) | `0x6Fef5b8ff0d2a2F47B8e136D435335Fbf6C0D783` |
| ERC-8004 | Agent ID 10189, registry `0x8004A169FB4a3325136EB29fA0ceB6D2e539a432` |
| Attribution tag | `celo_ebbe2cd69837` |
| Named users | Topaz (lender, `0x1150…e4Db`) and Chukz (borrower, `0x5d50…d263`) |
| Team wallets, not counted | `0x057c…DC19`, `0x9cD2…3c7A` and the agent wallet. The live list leaves team tests out; all of them are listed in the [README](README.md#team-wallets-not-counted-as-users) |

---

## Stablecoin Corridors | Textile FX

> **Bounty:** "Top-scoring agent that moves money in local stablecoins for a named user, converting on Textile FX, with tagged payments to independent recipients."

Even Agent moved money in cNGN for two named, independent people: it converted Topaz's 9 USD₮ on Textile FX and paid Chukz 13,028 cNGN, then settled Chukz's repayment and paid Topaz the agreed ₦13,030 in value. Every one of those transactions carries our tag.

### Track requirements

> "at least one tagged Textile FX conversion on Celo mainnet in a listed corridor (USD₮ to/from cNGN, IDRX, wARS, wBRL, wMXN, wCOP), used in the product flow"

Met. The loan payout to Chukz is a tagged USD₮ to cNGN conversion inside a real loan: [`0x9801…c280`](https://celoscan.io/tx/0x98017257b57e53dd1dc79adbbfba647444611ff332c53862d5fed9f685d0c280). Five corridors are tested on mainnet (cNGN, wBRL, wCOP, wARS, IDRX; [README](README.md#corridors-tested-on-mainnet)). The tag is built at [`settle.mjs` line 52](agent/settle.mjs#L52) and appended to the Textile swap call at lines 164 and 222.

> "payments in a local stablecoin reach a recipient outside the team"

Met. 13,028 cNGN reached Chukz (`0x5d50…d263`) in the transaction above, and 13,029.91 cNGN reached Topaz (`0x1150…e4Db`) at settlement: [`0xa61d…91db`](https://celoscan.io/tx/0xa61d17fd46c1a1f169011d05b0e3f59946c51f1973c4c9dad3c2214fe45991db). Neither wallet is ours or funded by us.

> "ERC-8004 identity"

Met. Agent ID 10189, registered from the agent wallet.

> "Arbitrage, self-trading and acting as a Textile maker do not count."

Even does none of these. The agent only converts money a person sent it, for that person's loan or conversion, as a Textile taker.

### Criteria (25% each)

> **Quality of execution:** "It works on Celo mainnet end to end, the repo is clear, and a judge can follow the README to reproduce the core flow."

- End to end on mainnet: the five transactions of Topaz and Chukz's loan ([README, Real use](README.md#real-use-on-celo-mainnet)), and the demo loan in the video.
- It runs by itself: the agent is hosted 24/7 and checks Celo every 15 seconds ([`settle.mjs` line 247](agent/settle.mjs#L247)); the live status card shows its last action.
- Reproduce: [Try it in 3 minutes](README.md#try-it-in-3-minutes), with two wallets and about $2 each. Offline: `cd agent && npm install && npm test` (no keys needed).

> **Clear value proposition:** "The submission says in one or two sentences what the agent does, for whom, and why that beats how it is done today."

Even Agent settles loans between friends and family at the value they agreed before the money moved, in their local currency or in dollars, converting on Textile FX. It is for people who save in dollars but live in naira, reais, pesos or rupiah; today they agree an amount, not a value, so when the rate moves one side ends up ₦10,000 short on a $100 loan. Nobody was dishonest, but the deal still feels unfair.

> **Initial traction with tagged onchain activity:** "Tagged transactions and x402 payments to registered PayTo addresses, from independent users, during the hackathon window. Repeat use weighs more than one-off volume. Paid calls from the agent to services on buy count in its favour."

- Two independent users, during the window (4 Dec 2026): one complete loan (lend, convert, repay, settle) and two conversions, all tagged. Topaz used Even twice (lent, then converted his repayment); Chukz used it three times (received the loan, converted, repaid).
- Live count: the status card at https://even-agent-app.vercel.app/#proof.
- Honest scale: this is small. Team activity is labelled and listed apart. We do not use x402 or buy.

> **A named user and a real job done:** "The submission names a person or business, the job the agent does for them, and what it saves them in time or money."

- **Topaz** lent 9 USD₮ to **Chukz**, fixed at ₦13,030. The agent paid Chukz in naira, and when Chukz repaid, it paid Topaz back the ₦13,030 in value (13,029.91 cNGN), while the rate moved from about ₦1,448 to ₦1,451.
- What it saves: the argument over what is owed, and the time of a bank transfer and manual conversion. On a loan held for weeks, the same rule decides in advance who absorbs a move like the ₦10,000 in our example.
- Their public comments: Topaz ([@Topaz4kt](https://x.com/Topaz4kt/status/2129212702039941526)) · Chukz ([@Goodluck9607](https://x.com/Goodluck9607/status/2129214598964244885))

---

## Smart Agentic Wallets | Altana

> **Bounty:** "Top-scoring agent working from an Altana wallet on Celo mainnet, under a session key a person grants and can revoke, with real use and a named user."

### Track requirement

> "the agent acts from a non-custodial Altana wallet under a session key a person grants (per-token spend cap, contract allowlist, expiry), enforced onchain and revocable in one transaction."

| Part of the requirement | Proof |
|---|---|
| "acts from a non-custodial Altana wallet" | Agent wallet `0x6Fef…D783`, an Altana EIP-7702 account. |
| "under a session key" | The session is loaded at [`settle.mjs` line 55](agent/settle.mjs#L55); every payment goes through `client.execute({ session, ... })` at [lines 176, 195 and 227](agent/settle.mjs#L176). |
| "a person grants" | The wallet owner granted it with [`grant-session.mjs`](agent/grant-session.mjs): [`0x8591…397c`](https://celoscan.io/tx/0x8591b09d43524f00a36e79359e2183b438c33408000a1c26d6e92ae77213397c). |
| "per-token spend cap" | Per day: 150 USD₮, 250,000 cNGN, 900 wBRL, 550,000 wCOP, 275,000 wARS, 2,900,000 IDRX, plus 5 CELO of fees. |
| "contract allowlist" | `approve` and `transfer` on those six tokens, and the Textile FX reactor. Nothing else. |
| "expiry" | 1 January 2027 00:00 UTC. |
| "enforced onchain" | A call outside a key's allowlist was refused by the wallet (demo step 3 below). |
| "revocable in one transaction" | Revoked in one transaction, then refused (demo steps 4 and 5). |

**The demo, on mainnet** ([`altana-demo.mjs`](agent/altana-demo.mjs), video https://youtu.be/Bb8RXQX4f8k, a separate demo key on the same wallet, output [`docs/evidence/altana-demo.json`](docs/evidence/altana-demo.json)):

| Step | Result |
|---|---|
| 1. Owner grants a demo key (only `approve` on USD₮, 0.10 USD₮ a day, 1-day expiry) | granted: [`0x8589…ccb1`](https://celoscan.io/tx/0x858915d906993a19e0bb107ae5aac32c4947c9bd17ca07832c970128a883ccb1) |
| 2. The key makes its one allowed call | confirmed: [`0xe6b2…7181`](https://celoscan.io/tx/0xe6b2e1ea757d9f485ab8be0a0dbcca4ec45d113aac582634be6632d8b5dd7181) |
| 3. The key calls cNGN, outside its allowlist | refused by the wallet |
| 4. Owner revokes the key in one transaction | revoked: [`0xc4eb…1968`](https://celoscan.io/tx/0xc4ebca74406dac1b001184db6245ce8b7bbe82a4d6db3572ad88098cef971968) |
| 5. The key tries its allowed call again | refused: the key is no longer known |

### Criteria (25% each)

> **Quality of execution:** "It works on Celo mainnet end to end, the repo is clear, and a judge can follow the README to reproduce the core flow."

The live agent has run every real transaction above under its session key. The grant and the revoke demo can each be re-run from the repo ([Run it yourself](README.md#run-it-yourself)).

> **Clear value proposition:** "The submission says in one or two sentences what the agent does, for whom, and why that beats how it is done today."

Even Agent holds and moves other people's loan money for about a minute at a time, so it must never be able to do more than settle loans. The Altana session key makes that a rule on Celo, not a promise: it can only call six tokens and Textile FX, only up to a daily cap, only until 1 January 2027, and the owner can stop it in one transaction.

> **Initial traction with tagged onchain activity:** "Tagged transactions and x402 payments to registered PayTo addresses, from independent users, during the hackathon window. Repeat use weighs more than one-off volume. Paid calls from the agent to services on buy count in its favour."

Same activity as above: every transaction for Topaz and Chukz was sent by the agent's session key and is tagged.

> **A named user and a real job done:** "The submission names a person or business, the job the agent does for them, and what it saves them in time or money."

Topaz and Chukz, as above. The session key is what let them trust an agent with their money: it could not have sent their funds anywhere outside the allowlist or above the cap.

---

## Honest limits

- Unaudited beta; small amounts only.
- The borrower's confirmation is stored in the app, not on Celo; the terms are signed on Celo when each person sends money.
- Altana permissions cannot pin a recipient; the recipient is read from the user's own transaction.
- The server holds no owner key, only the limited session key. Textile FX quotes use a Textile API key, which cannot sign or send a payment. Every onchain payment is sent by the session key.
- Gas: users pay their own gas; the agent's relay fees are paid in CELO from the agent wallet. No sponsored gas.

Full list: [README, Honest limits](README.md#honest-limits).
