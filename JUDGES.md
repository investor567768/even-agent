# For judges: Even

Everything a judge needs to check Even on Celo mainnet. Items marked **[TODO]** are filled before submission.

## At a glance (60-second check)
| Question | Answer | Check it |
|---|---|---|
| What is it? | Even fixes what a loan is worth in the users' own currency, and **Even Agent** settles it onchain on Celo mainnet. | Live app: https://even-agent-app.vercel.app/app |
| Which tracks? | Stablecoin Corridors (Textile FX) and Altana Smart Agentic Wallets. | Sections below |
| Corridors proven in the product flow | Five of the six listed: naira (cNGN), real (wBRL), Colombian peso (wCOP), Argentine peso (wARS), rupiah (IDRX). wMXN: Textile gave no quote, so it is not claimed. | Currencies table below; every row is a Celoscan link |
| Tagged transactions | Every agent transaction carries ERC-8021 tag `celo_ebbe2cd69837`. | Calldata of any linked transaction ends with the tag; check with `@celo/attribution-tags` `verifyTx` |
| Agent identity | ERC-8004 Agent ID 10189. | Registry `0x8004A169FB4a3325136EB29fA0ceB6D2e539a432` |
| Agent wallet | Non-custodial Altana smart wallet `0x6Fef5b8ff0d2a2F47B8e136D435335Fbf6C0D783`. | https://celoscan.io/address/0x6Fef5b8ff0d2a2F47B8e136D435335Fbf6C0D783 |
| Session-key limits | Daily caps per token, an allowlist of `approve`/`transfer` on six tokens plus the Textile reactor, expiry 1 Jan 2027, revocable in one transaction. | Altana table below |
| Named user | [TODO: name (with permission) and job done] | Added before submission |
| Repeat use | [TODO: independent users and number of tagged transactions after 4 Dec] | Added before submission |
| Known limits | Unaudited beta, small amounts only, wallet guards may warn on the first step. | Honest limits section |

## What it is (two sentences)
Even lets two people agree, before the money moves, what a loan is worth in their own currency (for example "₦140,000" or "$100"), so it is repaid at exactly that value whatever the exchange rate does. **Even Agent** settles it onchain: it converts on Textile FX and pays the agreed amount in one tagged transaction, under a session key that is limited and revocable.

**Who it is for:** people who save in dollars but live in a local currency and lend to friends and family. **Why it beats today:** today the repayment value is never agreed upfront, so one side ends up feeling cheated when the rate moves. **Named user and job:** [TODO: name (with permission), what they used it for, what it saved them].

## Tracks and how each requirement is met

### Stablecoin Corridors (Textile FX)
| Requirement | Where to check |
|---|---|
| Tagged Textile FX conversion in a listed corridor, used in the product flow | USD₮ to cNGN inside a real loan settlement: see the Proof table in [SUBMISSION.md](SUBMISSION.md) and `/api/proof` on the live app. Settlement tx for loan EV-9TF630: https://celoscan.io/tx/0x3e2d48d740fd0e193e618181050093072516e42f1b5729d9458144d7e47efb46 |
| Local-stablecoin payment reaches someone outside the team | cNGN paid to the lender (and, in the lend flow, to the borrower) from wallets that are not ours. [TODO: add lend-flow tx once tested] |
| ERC-8004 identity | Agent ID 10189, registry `0x8004A169FB4a3325136EB29fA0ceB6D2e539a432` |
| Not arbitrage, self-trading or market making | The agent only converts money a user sent it, as part of a loan. The "Convert" screen exists for users to move their own funds; it is not counted as evidence. |

### Currencies tested on Celo mainnet
Every row below is a real Textile FX conversion made by Even Agent under its session key, tagged `celo_ebbe2cd69837`, with the result sent to a wallet that is not the agent. The recipient in the cash-out rows is a second wallet run by the team; payments to independent users are listed separately once they happen. [TODO: add independent-user transactions]

| Corridor | Token | Proven in the product flow | Transaction |
|---|---|---|---|
| Naira | cNGN | Loan settlement (repay) | https://celoscan.io/tx/0x3e2d48d740fd0e193e618181050093072516e42f1b5729d9458144d7e47efb46 |
| Brazilian real | wBRL | Cash-out, 11.24 wBRL to USD₮ | https://celoscan.io/tx/0x8435b4508cc17291ac8580e02d92a503c7196bfed3775f1705389437fdd23cb0 |
| Colombian peso | wCOP | Cash-out, 1.3 USD₮ to 4,536.49 wCOP, and back | https://celoscan.io/tx/0x5d3f80b5bb40df1fe65536950b2d606303701bf8b98cb3c242239515e3d1a2c0 (back: https://celoscan.io/tx/0x824eacfd4f62508a8d0c331bc3933a08e396320b16a27aeef81f86cff6595247) |
| Argentine peso | wARS | Cash-out, 1.3 USD₮ to 2,269.30 wARS, and back (2,289.29 wARS to 1.311 USD₮) | https://celoscan.io/tx/0xe831ca8f995eb6b9c707a83b8e4e34a791f685e31dc1da29eb75596849b67784 (back: https://celoscan.io/tx/0x719280e6c043fbda24b48eff6648cc85e91b2d29b0f2dae99b26398379c3168c) |
| Rupiah | IDRX | Cash-out, 1.1 USD₮ to 20,308.77 IDRX, and back (20,308.77 IDRX to 1.099 USD₮) | https://celoscan.io/tx/0xe3b13ae78fe49b6fb55887d1afd4199c7278dea9066cc52c885c264d952e4109 (back: https://celoscan.io/tx/0xcab4dc0e1dce936bb96d099b56b40df5c0a91bdd43f817a1f0eeb73b77451217) |

**Not claimed: wMXN.** Textile FX returned no quote for it when we tried (3 Dec 2026), so Even does not offer it. The app shows only the five corridors above.

### Altana Smart Agentic Wallets
| Requirement | Where to check |
|---|---|
| Agent acts from a non-custodial Altana wallet | `0x6Fef5b8ff0d2a2F47B8e136D435335Fbf6C0D783` (EIP-7702) |
| Session key a person grants | Granted by the wallet owner: tx `0x11684738ef46bbbddddf354be8befb5a09dd93f29394b306d7dd56c0019a66a5`. Session key `0xE7267D48784cDFb898bC0c8c5d7cDA480A995B35`. Current grant (all six tokens, 5 CELO fee allowance): https://celoscan.io/tx/0xf32149e315f56631e1af754ac37e0912694d8081d015d90c8cabf2af3e4972ae |
| Per-token spend cap | Per UTC day: 60 USD₮, 90,000 cNGN, 400 wBRL, 200,000 wCOP, 100,000 wARS, 1,000,000 IDRX, plus 5 CELO of relay fees |
| Contract allowlist | `approve` and `transfer` on those six tokens, and the Textile FX reactor only |
| Expiry | 1 Jan 2027 00:00 UTC |
| Revocable in one transaction | `revokeSession` in the Altana SDK. Shown in the demo video: [TODO: video link and revoke tx] |

The app also refuses any single transaction above $50 (beta limit), and the agent stops (sends nothing) above its cap.

## Verify on Celoscan (no setup needed)
1. Open the agent wallet: https://celoscan.io/address/0x6Fef5b8ff0d2a2F47B8e136D435335Fbf6C0D783 (the **Internal Txns** tab shows relay fees; the Proof table lists the main transactions).
2. Open any settlement transaction from SUBMISSION.md. The calldata ends with the ERC-8021 tag for `celo_ebbe2cd69837`. You can check it with `@celo/attribution-tags` `verifyTx`.
3. Independent users: the lender and borrower wallets in the Proof table are separate from the team wallets. [TODO: wording and count after repeat loans, e.g. "two independent users, N loans over D days"]

## Reproduce the core flow
You need two Celo wallets (any wallet works), a little USD₮ and about 0.05 CELO for gas in the borrower's wallet. Use small amounts.

1. Open the live app: https://even-agent-app.vercel.app/app and connect wallet A (the lender).
2. Create a loan slip: **New loan slip** > amount (for example $2) > currency **Naira** > fixed in naira > the borrower's wallet address > due date. Share the link.
3. Open the link in wallet B (the borrower) and tap **Confirm**.
4. **Lend flow:** on the lender's slip tap **Lend $2.00 through Even Agent**. Even Agent converts the USD₮ on Textile FX and sends cNGN to the borrower.
   **Repay flow:** on the borrower's side tap **Repay now**. The borrower sends USD₮ to Even Agent; the agent converts and pays the lender exactly the agreed value and returns any extra.
5. The agent is [TODO: running at <hosted address> in auto mode, so settlement happens within a minute] / [or run it yourself, next section]. Both transactions are tagged and listed on the slip with Celoscan links.

## Run the agent yourself
[TODO: finalise after package.json is committed and the hosted agent is set up.] Outline:
1. Needs Node.js 18 or later. In the `agent` folder: `npm install`.
2. Create an Altana wallet and fund it with a little CELO. Put the wallet key and a new session key in `agent/.env` (never commit it).
3. Grant a limited session key (spend cap, allowlist, expiry): `node grant-session.mjs` then `node grant-session.mjs --send`.
4. Start the agent: `node settle.mjs` (asks YES before each settlement) or `node settle.mjs --auto`.
5. Stop it from the wallet owner at any time: `node revoke-session.mjs --send`.
Local app: from the repo root, `node app/server.mjs`, then open http://localhost:3000.

## Honest limits
- **Unaudited beta. Use small amounts.** The agent takes at most $50 per transaction.
- Even fixes the **value**, not trust. It holds no collateral and cannot make anyone repay.
- Even does not remove exchange-rate risk; it makes it explicit and puts it where both people agreed.
- Loan slips are stored in the browser and in share links, not onchain.
- Five corridors are tested (naira, real, Colombian peso, Argentine peso, rupiah). Each was run in small amounts; the lend and repay flows were run most in naira and real.
- **Your wallet may warn on the first step.** Wallet guards such as Pocket Universe flag "You send assets and get nothing in return" when you send tokens to Even Agent, because they cannot see that the agent converts and pays out in a second step. The recipient is the agent wallet shown above (check that the address matches `0x6Fef…D783`). This is a generic warning, not a flag on the transaction itself.
- The agent's session pays Altana relay fees from a daily allowance (5 CELO). If that allowance is used up, the relay refuses new transactions until the next UTC day or a re-grant; the agent then leaves the item unsettled and offers it again, and no money is lost.
- The lend flow confirms the handover onchain only for loans funded through Even Agent.
- Altana session permissions cannot pin a recipient address. The recipient is read from the user's own transaction; the onchain cap, allowlist and expiry limit the damage if the agent were misused.
- The agent's admin key signs Textile's taker proof today. [TODO: remove this line once session-key signing is in]
- Gas: transactions are relayed by Altana and paid in CELO from the agent wallet. No sponsored gas.

## Code map
- `agent/settle.mjs`: the agent (watches transfers to the agent wallet, reads the loan terms from the transaction, converts on Textile FX, pays out, refunds, enforces caps).
- `agent/make-proof.mjs`: builds the Proof table from saved evidence, checking every hash on Celo.
- `app/app.html`: the app. `app/landing.html`: the landing page. `app/api/rates.js`: live Textile FX rates.
- Memos inside the token transfer: `EVEN1` (repayment), `EVENLEND1` (lender funds loan), `EVENSWAP1` (convert own funds).
