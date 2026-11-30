# Even

**Agree what the money is worth before you lend it.**

Even is an app on Celo where two people agree what a loan is worth before the money moves, and an agent repays it at exactly that value, whatever the exchange rate does in between.

> Status: work in progress for the Celo "Agents Open for Business" hackathon. Nothing below is claimed as working until it is linked to a mainnet transaction.

## The real problem: value, not trust

Lending to a friend or family member has no trust problem. You know they will pay you back.

The problem is that the money changes value while it is out. USD₮ is stable, but its value in local currency is not. The naira, rupiah, pesos and real all move against it, some of them sharply.

You lend 100 USD₮ when the rate is ₦1,500, so it feels like ₦150,000. Nobody says whether the debt is "100 dollars" or "₦150,000". At repayment:

- If the rate falls to ₦1,400, the 100 USD₮ repaid is worth only ₦140,000. The lender loses ₦10,000.
- If the rate rises to ₦1,600, a borrower who earns in naira must pay ₦160,000 to buy back 100 USD₮. The borrower loses ₦10,000.

It also happens the other way. A lender who saves in dollars lends ₦150,000 when it equals $100. Repaid ₦150,000 after the rate rises to ₦1,600, it is worth $93.75.

Both people acted honestly, and one of them still feels cheated. Nobody asks "pay back what?" when a friend is short of cash. The first question is always "when will you pay me back?"

## What Even is, and is not

Even is **not** a trust product. It does not hold collateral, score borrowers or protect against someone not paying. It is built for people who already trust each other.

Even fixes **what the debt is worth**. Before the money moves, both people choose what the debt is measured in: dollars, or local currency. On the due date, the agent repays exactly that value, converting on Textile FX when needed.

## How it works

1. The lender creates an agreement: amount, due date, and what the debt is measured in.
2. The borrower confirms, and sees the maximum they could pay in the worst case.
3. The borrower grants the agent a limited permission (an Altana session key). Onchain, it is limited to named contracts and methods (USD₮ and cNGN transfers and approvals, and the Textile FX contract), a spend cap per token per day, and an expiry. The borrower can revoke it in one transaction.
4. On the due date, the agent converts on Textile FX and pays the lender exactly the agreed value.
5. Both receive a receipt with the Celoscan links.

The agent never decides anything on its own. It carries out only what both people agreed: paying only the agreed lender is enforced by Even's own logic, and the onchain permission above bounds the worst case.

## An app, not a paper slip

Even is an app you use on your phone, with your Celo wallet: create an agreement, both confirm, repay on the due date, and keep the receipt with its onchain proof.

## Who it is for

Crypto users in Nigeria who save in dollars but live in naira, and lend to friends and family. Textile FX also supports the Indonesian rupiah (IDRX) and the Argentine peso, Brazilian real, Mexican peso and Colombian peso (Ripio wFIAT), so the same flow can work in those currencies. Naira is the first we prove.

Named user: _to be added_.

## Honest limits

- It settles the argument about value; it does not stop someone from defaulting.
- "Naira" in Even means cNGN, the naira stablecoin on Celo, not bank naira. A loan sent by bank transfer can be recorded but not settled by the agent.
- A naira loan repaid in naira, between two people who both think in naira, has no exchange-rate gap. Even adds nothing there.
- Only currencies tested with a real loan are claimed as working.
- Altana's session permission cannot pin a recipient address. The agreed lender is enforced by Even's own logic. The onchain spend cap and expiry are what limit the damage if the agent were misused.
- _To be completed as we build._

## Tracks

Stablecoin Corridors (Textile FX) and Altana Agent Wallets.

## Rubric

See [JUDGING.md](JUDGING.md).
