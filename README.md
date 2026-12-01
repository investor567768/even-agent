# Even Loans

**Agree on the value before the money moves.**

Even Loans lets two people who trust each other agree what a loan is worth in their own currency before the money moves, so it's repaid at exactly that value, whatever the exchange rate does.

**Even Agent** coordinates repayment according to your agreement. When the borrower repays, it converts on Textile FX if needed and pays the lender the agreed repayment, subject to the settlement and conversion terms. It can't make anyone repay.

Both live in one app, **Even**, on Celo.

> Status: work in progress for the Celo "Agents Open for Business" hackathon. Nothing below is claimed as working until it is linked to a mainnet transaction.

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

1. **Even Loans:** one person creates a loan slip: amount, local currency, what the debt is measured in, what the lender receives, what the borrower pays with, and the due date.
2. The other person opens the link and confirms. Both see the most the borrower could pay if the rate moves 10% the wrong way.
3. On the due date, the borrower taps **Repay** and sends the repayment from any Celo wallet (MiniPay included) to Even Agent. The loan terms travel inside that transaction, and it carries Even's attribution tag.
4. **Even Agent** converts on Textile FX if needed, pays the lender exactly the agreed value and returns anything extra to the borrower, all in one transaction under its Altana session key. That key is limited onchain to named contracts and methods (USD₮ and cNGN transfers and approvals, and the Textile FX contract), a spend cap per token per day, and an expiry.
5. Every agent transaction carries Even's attribution tag, with Celoscan links for both people.

The agent never decides anything on its own. It only ever moves the money the borrower sent it, to the lender named in the borrower's own transaction, and returns the rest. The onchain permission above bounds the worst case.

Next: the borrower approves Even Agent once, up to the most they could pay, and the agent pulls the repayment on the due date by itself.

## Already running on Celo mainnet

- Even Agent's wallet (an Altana EIP-7702 wallet) with an ERC-8004 identity: `0x6Fef5b8ff0d2a2F47B8e136D435335Fbf6C0D783`
- A session key granted to the agent, limited as described above.
- A tagged payment sent by the agent under its session key.
- A tagged Textile FX conversion, USD₮ to cNGN, sent by the agent under its session key.

The transaction links will be listed in [SUBMISSION.md](SUBMISSION.md), copied from the agent's saved evidence files rather than typed by hand.

## Currencies

Starting with Nigeria. Built to support more currencies and markets, using the local currencies Textile FX supports on Celo (for example IDRX for the Indonesian rupiah, and wARS and wBRL for the Argentine peso and Brazilian real). We only claim a currency after a real test. So far, only **USD₮ to cNGN** has been tested by Even.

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
- Repayment through the agent is live for naira (USD₮ and cNGN) only so far.
- Altana's session permission cannot pin a recipient address. The lender is read from the borrower's own transaction; the onchain spend cap and expiry limit the damage if the agent were misused.

## Tracks

Stablecoin Corridors (Textile FX) and Altana Agent Wallets.

## Rubric

See [JUDGING.md](JUDGING.md).
