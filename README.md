# Even

**Agree what the money is worth before you lend it.**

Even is an agent on Celo that repays a loan at the value both people agreed, whatever the exchange rate does in between.

> Status: work in progress for the Celo "Agents Open for Business" hackathon. Nothing below is claimed as working until it is linked to a mainnet transaction.

## The problem

You lend a friend 100 USD₮ when it is worth ₦1,500, so you both think of it as ₦150,000. Two weeks later the rate has moved. If the naira weakened, repaying 100 USD₮ leaves the lender short. If it strengthened, the borrower who bought USD₮ with naira overpaid. Either way someone feels cheated by a friend.

Nobody planned for it, because when a friend is short of cash the first question is "when will you pay back?" and never "pay back what, in which currency?"

## What Even does

1. The lender and borrower choose what the debt is: a fixed dollar amount, or a fixed local-currency amount (for example ₦30,000).
2. The borrower sees the maximum they could pay and approves it once.
3. On the due date the agent converts on Textile FX and pays the lender exactly the agreed value.
4. Both get a receipt with Celoscan links.

The agent can pay only the agreed lender, only up to the agreed maximum, and only until the due date. The borrower can revoke its permission at any time.

## Who it is for

Crypto users in Nigeria who save in dollars but measure money in naira, and lend to friends and family. Named user: _to be added_.

## Honest limits

- Built for people who already trust each other. It settles the argument about value; it does not stop someone from defaulting.
- _To be completed as we build._

## Tracks

Stablecoin Corridors (Textile FX) and Altana Agent Wallets.

## Rubric

See [JUDGING.md](JUDGING.md).