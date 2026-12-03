# Even Loans

**Agree on the value before the money moves.**

Even Loans lets two people who trust each other agree what a loan is worth in their own currency before the money moves, so it's repaid at exactly that value, whatever the exchange rate does.

**Even Agent** coordinates repayment according to your agreement. When the borrower repays, it converts on Textile FX if needed and pays the lender the agreed repayment, subject to the settlement and conversion terms. It can't make anyone repay.

Both live in one app, **Even**, on Celo.

> Status: built for the Celo "Agents Open for Business" hackathon. Everything claimed below is linked to a Celo mainnet transaction. Beta: unaudited, use small amounts.

## For judges

| Question | Answer |
|---|---|
| Live app | https://even-agent-app.vercel.app/app |
| Tracks | Stablecoin Corridors (Textile FX) and Altana Smart Agentic Wallets |
| Corridors proven on mainnet | Naira (cNGN), real (wBRL), Colombian peso (wCOP), Argentine peso (wARS), rupiah (IDRX). wMXN is not claimed: Textile gave no quote. |
| Tag on every agent transaction | ERC-8021 `celo_ebbe2cd69837` |
| Agent identity | ERC-8004 Agent ID 10189 |
| Agent wallet | `0x6Fef5b8ff0d2a2F47B8e136D435335Fbf6C0D783` (Altana, non-custodial) |
| Session-key limits | Daily cap per token, allowlist (six tokens plus the Textile FX reactor), expiry 1 Jan 2027, revocable in one transaction |
| Every transaction link, requirement by requirement, how to reproduce | [JUDGES.md](JUDGES.md) |

## The real problem: value, not trust

Lending to a friend or family member has no trust problem. You know they will pay you back.

The problem is that the money changes value while it is out. USD₮ is stable, but its value in local currency is not. The naira, rupiah, peso and real all move against it, some of them sharply.

You lend 100 USD₮ when the rate is ₦1,500, so it feels like ₦150,000. Nobody says whether the debt is "100 dollars" or "₦150,000". At repayment:

- If the rate falls to ₦1,400, the 100 USD₮ repaid is worth only ₦140,000. The lender loses ₦10,000.
- If the rate rises to ₦1,600, a borrower who earns in naira must pay ₦160,000 to buy back 100 USD₮. The borrower loses ₦10,000.

Both people acted honestly, and one of them still feels cheated.

## How Even Loans fixes it

Even Loans does not lock an exchange rate. Before the money moves, both people choose **what the debt is measured in**:

- **Fixed local-currency value:** the lender always gets the same amount of local currency. The borrower carries the exchange-rate risk.
- **Fixed dollar value:** the borrower always pays the same number of dollars. The lender carries the exchange-rate risk.

Today's rate only works out the agreed value. Repayment uses the live Textile FX rate on the due date.

### Worked example: lend $100 at ₦1,400 (₦140,000 today)

| Rate on due date | A. Fixed naira value: borrower pays | A. Lender gets | B. Fixed dollar value: borrower pays | B. Lender gets |
|---|---|---|---|---|
| ₦1,600 | 87.50 USD₮ | ₦140,000 | 100 USD₮ | ₦160,000 |
| ₦1,400 | 100.00 USD₮ | ₦140,000 | 100 USD₮ | ₦140,000 |
| ₦1,200 | 116.67 USD₮ | ₦140,000 | 100 USD₮ | ₦120,000 |

The lender chooses what they **receive** (USD₮ or the local stablecoin). The borrower pays with whichever stablecoin they hold. If the two differ, Even Agent converts on Textile FX (fee about 0.02%).

## How it works

Even Agent sits in the middle as a neutral third party. Money always goes through it, and it always follows the terms both people agreed.

1. **Agree.** One person creates a loan slip: the amount, the local currency the debt is measured in, what each side receives, and the due date. The other person opens the link and confirms. Both see the most the borrower could pay if the rate moves 10% the wrong way.
2. **Lend.** The lender sends the money to Even Agent, with the loan terms inside the transaction. If the borrower wants local currency, the agent converts it on Textile FX and sends it to the borrower. If the borrower wants USD₮, the agent sends the USD₮ as it is.
3. **Repay.** On the due date the borrower sends the repayment to Even Agent from any Celo wallet (MiniPay included). The same rule applies: the agent converts on Textile FX if the lender wants local currency, or sends USD₮ if they don't. It pays the lender exactly the agreed value and returns anything extra to the borrower.
4. **Proof.** Every agent transaction carries Even's attribution tag, and both people get Celoscan links.

### What the agent is allowed to do

The agent never decides anything on its own. It only moves the money it was sent, to the person named in the transaction, and returns the rest. It acts from an **Altana wallet** under a **session key** that the owner granted. The limits are enforced onchain, not by our code:

| | |
|---|---|
| Agent wallet (Altana, EIP-7702) | `0x6Fef5b8ff0d2a2F47B8e136D435335Fbf6C0D783` |
| Session key | `0xE7267D48784cDFb898bC0c8c5d7cDA480A995B35` |
| Grant transaction (current session) | [`0xf32149e3…72ae`](https://celoscan.io/tx/0xf32149e315f56631e1af754ac37e0912694d8081d015d90c8cabf2af3e4972ae) |
| Allowed contracts and methods | Approve and transfer on USD₮, cNGN, wBRL, wCOP, wARS and IDRX, plus the Textile FX contract. Nothing else. |
| Daily spend cap per token | 60 USD₮, 90,000 cNGN, 400 wBRL, 200,000 wCOP, 100,000 wARS, 1,000,000 IDRX |
| Daily fee allowance | 5 CELO |
| Expires | 1 January 2027 |
| Revoke | The owner can revoke the session key in one transaction, and the agent stops. |

Next: the borrower approves Even Agent once, up to the most they could pay, and the agent pulls the repayment on the due date by itself.

## Already running on Celo mainnet

- Even Agent's wallet (an Altana EIP-7702 wallet) with an ERC-8004 identity: `0x6Fef5b8ff0d2a2F47B8e136D435335Fbf6C0D783`
- A session key granted to the agent, limited as described above.
- Tagged Textile FX conversions in five corridors (below), sent by the agent under its session key, with the result paid to a wallet that is not the agent.

The transaction links are in [JUDGES.md](JUDGES.md) and [SUBMISSION.md](SUBMISSION.md), copied from the agent's saved evidence files rather than typed by hand.

## Currencies

Starting with Nigeria. Even supports the local stablecoins that Textile FX quotes against USD₮ on Celo. We only claim a currency after a real test on mainnet.

| Currency | Token | Tested on mainnet |
|---|---|---|
| Naira | cNGN | Loan settlement (repay) |
| Brazilian real | wBRL | Cash-out and lend flow |
| Colombian peso | wCOP | Cash-out, both directions |
| Argentine peso | wARS | Cash-out, both directions |
| Rupiah | IDRX | Cash-out, both directions |
| Mexican peso | wMXN | **Not claimed.** Textile FX gave no quote when we tried (3 Dec 2026). |

Transaction links for every row are in [JUDGES.md](JUDGES.md).

## Who it is for

People who save in dollars but live in a local currency, and lend to friends and family. Crypto users in Nigeria first.

Named user: _to be added_.

## Run it

Needs Node.js 18 or later. No packages to install.

```
node app/server.mjs
```

Then open `http://localhost:3000` for the landing page and `http://localhost:3000/app` for the app.

## Honest limits

- It fixes the value, not trust. It does not stop someone from defaulting, and it holds no collateral.
- Even doesn't remove exchange-rate risk. It makes the risk explicit and puts it where both people agreed.
- "Local currency" means a stablecoin on Celo (such as cNGN), not bank money. A loan sent by bank transfer can be recorded but not settled by the agent.
- A loan measured, paid and received in the same currency has no exchange-rate gap. Even still records the terms and repays on time.
- Loan slips are currently stored in the browser and in share links, not onchain.
- Even Agent holds the repayment for about a minute between receiving and paying it out.
- Loan repayment through the agent has been run most in naira and real. In the other three currencies we have proven the conversion and payout (cash-out), not a full loan.
- Your wallet may warn when you send tokens to Even Agent ("You send assets and get nothing in return"), because wallet guards cannot see that the agent converts and pays out in a second step. Check that the recipient is the agent wallet above.
- The agent's session pays relay fees from a daily allowance. If it is used up, the relay refuses new transactions until the next UTC day or a re-grant; the agent leaves the item unsettled and offers it again, and no money is lost.
- Textile FX has a minimum size of about $1 per conversion. Smaller amounts are returned to the sender.
- Altana's session permission cannot pin a recipient address. The lender is read from the borrower's own transaction; the onchain spend cap and expiry limit the damage if the agent were misused.

## Tracks

Stablecoin Corridors (Textile FX) and Altana Smart Agentic Wallets.

## Rubric

See [JUDGING.md](JUDGING.md).
