# Even

**Agree on the value before the money moves.**

Even Agent is an autonomous agent on Celo mainnet that settles loans between people who trust each other, at the value they agreed before any money moved, in their local currency or in dollars. It converts on Textile FX and acts from an Altana smart agentic wallet under a limited, revocable session key.

| | |
|---|---|
| Live app | https://even-agent-app.vercel.app/ |
| Demo video (3 min) | https://youtu.be/rXwdH9nSgc4 |
| Altana session-key demo (1 min: grant, refusal, revoke, refusal) | https://youtu.be/Bb8RXQX4f8k |
| Live proof: the agent's status and every transaction it handled | https://even-agent-app.vercel.app/#proof (raw JSON: https://even-agent-production.up.railway.app/proof) |
| Agent card (machine-readable) | https://even-agent-app.vercel.app/.well-known/agent-card.json |
| Agent wallet (Altana, EIP-7702) | [`0x6Fef5b8ff0d2a2F47B8e136D435335Fbf6C0D783`](https://celoscan.io/address/0x6Fef5b8ff0d2a2F47B8e136D435335Fbf6C0D783) |
| ERC-8004 identity | Agent ID **10189** (registry `0x8004A169FB4a3325136EB29fA0ceB6D2e539a432`) |
| Attribution tag (ERC-8021) | `celo_ebbe2cd69837`, on every transaction the agent sends |
| Tracks | Stablecoin Corridors (Textile FX) and Smart Agentic Wallets (Altana) |
| Judges' guide, criterion by criterion | [JUDGES.md](JUDGES.md) |

Built solo by Chrysolite for Celo's *Agents Open for Business* hackathon on Loops House. Unaudited beta: small amounts only.

## For judges: your criteria, in your words

Each line below quotes the organisers' wording, then where Even meets it. Full evidence, criterion by criterion, is in [JUDGES.md](JUDGES.md).

**Stablecoin Corridors (Textile FX)**

> "at least one tagged Textile FX conversion on Celo mainnet in a listed corridor … used in the product flow"

Met: Topaz's loan to Chukz was paid out as a tagged USD₮ to cNGN conversion, [`0x9801…c280`](https://celoscan.io/tx/0x98017257b57e53dd1dc79adbbfba647444611ff332c53862d5fed9f685d0c280). Five corridors run on mainnet.

> "payments in a local stablecoin reach a recipient outside the team"

Met: 13,028 cNGN reached Chukz and 13,029.91 cNGN reached Topaz, both independent wallets.

> "ERC-8004 identity"

Met: Agent ID 10189.

**Smart Agentic Wallets (Altana)**

> "the agent acts from a non-custodial Altana wallet under a session key a person grants (per-token spend cap, contract allowlist, expiry), enforced onchain and revocable in one transaction."

Met: every payment is sent by the session key; caps per token, an allowlist of six tokens plus Textile FX, expiry 1 Jan 2027. A mainnet demo shows a refused call, a one-transaction revoke, and a refusal after it ([video](https://youtu.be/Bb8RXQX4f8k)).

**The four criteria (25% each, both tracks)**

> **Quality of execution:** "It works on Celo mainnet end to end, the repo is clear, and a judge can follow the README to reproduce the core flow."

A full loan (lend, convert, repay, settle) ran on mainnet between two independent people. The agent runs 24/7 on its own. Reproduce it in [Try it in 3 minutes](#try-it-in-3-minutes).

> **Clear value proposition:** "The submission says in one or two sentences what the agent does, for whom, and why that beats how it is done today."

Even Agent settles loans between friends and family at the value they agreed before the money moved, in local currency or dollars. Today people agree an amount, not a value, so a rate move leaves one side short; Even settles who carries that risk before anyone pays.

> **Initial traction with tagged onchain activity:** "Tagged transactions and x402 payments to registered PayTo addresses, from independent users, during the hackathon window. Repeat use weighs more than one-off volume. …"

Independent users with their own wallets and funds, every transaction tagged `celo_ebbe2cd69837`, and repeat use (after the loan, Topaz came back and converted his cNGN to USD₮ with Even: [`0x2581…6a53`](https://celoscan.io/tx/0x2581cff493ca5d3d7d925447ef9d8f15ee82813ad0ef9ff0577b3608aa2d6a53)). Live count on the [proof list](https://even-agent-app.vercel.app/#proof). Team tests are kept off that list and [disclosed below](#team-wallets-not-counted-as-users). We do not use x402.

> **A named user and a real job done:** "The submission names a person or business, the job the agent does for them, and what it saves them in time or money."

Topaz lent Chukz 9 USD₮ fixed at ₦13,030 and got back exactly that value. It saved them the argument over what was owed, and a bank transfer plus manual conversion. Their own words: [Topaz](https://x.com/Topaz4kt/status/2129212702039941526), [Chukz](https://x.com/Goodluck9607/status/2129214598964244885).

## The problem

I lent you $100 when the exchange rate was ₦1,500 per USD₮, so it was worth ₦150,000 to me. You paid back $100 when the exchange rate was ₦1,400. You paid in full, and I'm still down ₦10,000 in naira value. If the rate had moved the other way, you would have paid ₦10,000 more in naira than you borrowed. Nobody was dishonest, but the deal still felt unfair.

Today people agree an amount, not a value, so nobody decides up front who absorbs the move. Even makes both people decide, before the money moves, what the debt is measured in:

- **Fixed in local currency:** the lender always gets back the same naira (or reais, pesos, rupiah) value. The borrower carries the exchange-rate risk.
- **Fixed in dollars:** the borrower always pays the same dollars. The lender carries the exchange-rate risk.

Even does not remove exchange-rate risk. It makes the risk explicit and puts it where both people agreed.

## Who it is for

Even is for two people who already trust each other and think in different currencies: a friend, a relative, a colleague.

- **People who hold dollars but live in naira, reais, pesos or rupiah.** They earn or save in USD₮, but their bills are in local money, so a rate move changes what a loan is really worth to them.
- **Friends and family who lend each other money.** Our named users are an example: Topaz lent dollars and Chukz, who lives in naira, borrowed them.
- **Not for strangers.** Even holds no collateral and cannot make anyone repay, so it suits loans between people who already trust each other.

## What Even Agent does

1. **Agree.** In the app, one person creates a loan slip: amount, currency, what the debt is fixed in, borrower, due date. The other opens the link, reviews the terms and confirms.
2. **Lend.** The lender sends USD₮ to Even Agent, with the loan's terms written into their own transaction. The agent converts on Textile FX and pays the borrower in their local currency as a stablecoin (cNGN, wBRL, wCOP, wARS or IDRX), or sends USD₮ as it is.
3. **Repay.** The borrower sends the repayment to Even Agent, again with the terms in their own transaction. The agent works out the agreed value at the live Textile FX rate, converts if needed, pays the lender that amount, and returns anything extra to the borrower.
4. **Convert.** Anyone can also send USD₮ or a local stablecoin to the agent and get the other back.

The agent runs 24/7 on a server (Railway), checking Celo every 15 seconds ([`settle.mjs` line 284](agent/settle.mjs#L284)). Nobody starts a settlement by hand. If a request is below Textile FX's minimum (about $1), the agent refunds it ([line 228](agent/settle.mjs#L228)). If a payout fails, it leaves the item unsettled and tries again on the next pass, so no money is lost.

### Where the agreement lives

The loan slip is the screen that writes the terms; the terms themselves are signed on Celo. Each person's transfer to the agent carries them:

- the lender's transfer: `EVENLEND1|loan id|borrower wallet|currency|agreed value|currency the borrower receives`
- the borrower's repayment: `EVEN1|loan id|lender wallet|currency|unit|agreed value|currency the lender receives`

Each side signs those terms with their own wallet, and nobody can change them afterwards. The agent reads them from the transaction ([`settle.mjs` lines 73-106](agent/settle.mjs#L73-L106)). The borrower's "Confirm" before any money moves is recorded in the app only, not on Celo.

## Cash out to a bank with MiniPay

A loan is only useful once it reaches the place people spend. Even pays out on Celo, and [MiniPay](https://minipay.to/), the Celo wallet from Opera, takes it the last step: its **Pay** button sends USD₮ to a bank in Nigeria, PIX in Brazil, Mercado Pago in Argentina and a bank in Indonesia, four of Even's five corridors. MiniPay is a free app for Android and iOS, available on Google Play and the App Store: [minipay.to](https://www.minipay.to).

1. The borrower uses their MiniPay address as their Even wallet, or sends the money there.
2. MiniPay pays out from USD₮, not from local tokens. A borrower holding wBRL, wARS or IDRX converts to USD₮ with Even's **Convert** (Textile FX) first. A borrower holding cNGN has a shorter route, described below.
3. In MiniPay they tap **Pay**, choose their country and bank, and the money arrives in their account.

We tested this ourselves on 6 Dec 2026: USD₮ from MiniPay to a Nigerian bank account arrived in seconds. MiniPay does not pay out itself: its Nigeria bank transfer is powered by Partna, and its cash-out screen compares offers from partners such as Cashramp, Fonbnk and Quidax. Even does not integrate with these payouts (there is no public API for it); it hands off to the wallet. The app's Wallet tab shows these steps.

**Cashing out cNGN.** cNGN can go straight to naira without touching USD₮. Textile's **Withdraw** screen ([app.textilecredit.com](https://app.textilecredit.com)) reads "From your cNGN balance on Celo" and compares offers from providers; on 6 Dec 2026 a 250,000 cNGN quote showed about ₦249,900 from Noblocks (₦0.9996 per cNGN) and about ₦249,872 from Onstacks. Textile states it never holds the funds. We have seen these offers but have not completed a withdrawal ourselves, and Even does not integrate with it; it is a route the borrower takes in Textile's own app. The alternative, for anyone who prefers MiniPay, is to ask for USD₮ when the loan is made (the debt stays fixed in naira either way), or to convert cNGN to USD₮ with Even first, which crosses the exchange rate twice and costs a little more in spread.

## Real use on Celo mainnet

**A complete loan between two independent people**, with their own wallets and their own funds (neither wallet was funded by the team), on 4 Dec 2026:

| Step | Who | Transaction |
|---|---|---|
| Topaz lends 9 USD₮; the agent converts it and pays Chukz 13,028 cNGN | Topaz → Even Agent → Chukz | [`0x9801…c280`](https://celoscan.io/tx/0x98017257b57e53dd1dc79adbbfba647444611ff332c53862d5fed9f685d0c280) |
| Chukz converts his cNGN to 8.99 USD₮ to repay | Chukz → Even Agent → Chukz | [`0x8f77…3e93`](https://celoscan.io/tx/0x8f77485bbfd95a65909e71be4d74e97ba14abd6bdfa74b486a591a78dfb63e93) |
| Chukz repays the agent | Chukz → Even Agent | [`0x6987…d16b`](https://celoscan.io/tx/0x6987dc80692770762e31681eb797185a02dcf2a077965bd6d7f9a871f162d16b) |
| The agent pays Topaz the agreed ₦13,030 in value (13,029.91 cNGN) | Even Agent → Topaz | [`0xa61d…91db`](https://celoscan.io/tx/0xa61d17fd46c1a1f169011d05b0e3f59946c51f1973c4c9dad3c2214fe45991db) |
| Topaz converts his cNGN to 8.98 USD₮ | Topaz → Even Agent → Topaz | [`0x2581…6a53`](https://celoscan.io/tx/0x2581cff493ca5d3d7d925447ef9d8f15ee82813ad0ef9ff0577b3608aa2d6a53) |

| Named user | Wallet | Public comment |
|---|---|---|
| Topaz (lender) | [`0x115047eaFD65345D6728F2EA199564Da6C42e4Db`](https://celoscan.io/address/0x115047eaFD65345D6728F2EA199564Da6C42e4Db) | [@Topaz4kt on X](https://x.com/Topaz4kt/status/2129212702039941526) |
| Chukz (borrower) | [`0x5d50B3DdA86555f997229B5ddE71b9F99F1aD263`](https://celoscan.io/address/0x5d50B3DdA86555f997229B5ddE71b9F99F1aD263) | [@Goodluck9607 on X](https://x.com/Goodluck9607/status/2129214598964244885) |

**The job done, and what it saved:** Topaz lent dollars to a friend who lives in naira. They fixed the debt in naira, so Topaz got back the ₦13,030 in value he lent, and Chukz knew exactly what he owed. The rate moved from about ₦1,448 to ₦1,451 per dollar between lending and repayment; this loan was repaid the same day, so the move was small. What it saves is the argument: nobody had to agree the value afterwards, and on a loan held for weeks the same rule decides who absorbs a ₦10,000 swing. No bank transfer, no fee from Even, settled in minutes.

The app shows this as **Value kept** on the agent's live status card, read from the agent's own records.

### Corridors tested on mainnet

Every row is a tagged Textile FX conversion made by Even Agent under its session key. Only naira has a complete loan between independent users; the others are team tests.

| Currency | Token | What was run | By |
|---|---|---|---|
| Nigerian naira | cNGN | Full loan (lend, repay, settle) and conversions both ways | Independent users and team |
| Brazilian real | wBRL | Full loan (lend, repay, settle) | Team wallets |
| Colombian peso | wCOP | Conversion, both directions | Team wallets |
| Argentine peso | wARS | Conversion, both directions | Team wallets |
| Indonesian rupiah | IDRX | Conversion, both directions | Team wallets |
| Mexican peso | wMXN | Not offered: Textile FX gave no quote when tried (3 Dec 2026) | — |

### Team wallets (not counted as users)

These wallets are ours. Their transactions are test and demo activity, not independent use:

- `0x057c4F6017684a3C82269e20451641a9Aef3DC19` (test and demo wallet)
- `0x9cD2b6A284bCeFD4788728bCD60326eb0CBA3c7A` (test and demo wallet; "Rita" in the demo video is a team member using it)
- `0x6Fef5b8ff0d2a2F47B8e136D435335Fbf6C0D783` (the agent wallet itself)

**The live proof list on the homepage shows independent users only.** Team tests are left out of it so nobody mistakes them for user traction; they are all disclosed here instead. Every one is tagged `celo_ebbe2cd69837` and public on Celoscan, and none counts toward the independent users above.

| Currency | What the test proved | Transactions |
|---|---|---|
| Nigerian naira (cNGN) | A loan sent in as USD₮ and paid out in cNGN, and cNGN converted back to USD₮ three times | [`0xeaaf…dd26`](https://celoscan.io/tx/0xeaaf071efb0b31e6daf0907eda987c9180d00f882a1348a85e521deb0df6dd26), [`0xd93e…1953`](https://celoscan.io/tx/0xd93e2631a46f2b7463127e6b93ee8cf556a4605cff12e2812fd738651df41953), [`0x6c92…368a`](https://celoscan.io/tx/0x6c926a986524654bade9ab1851951df396e1adc83f1510307bfee80f088e368a), [`0xd79d…bc6a`](https://celoscan.io/tx/0xd79dcd538704d338eb5c30e6f201e257644ff7c9fefcc846f4e374b3f29dbc6a), [`0x1e8f…a8fa`](https://celoscan.io/tx/0x1e8f4f72ea5a6135845bc6e553321d91b41cb726ec436dfa19f89048e73ca8fa) |
| Brazilian real (wBRL) | A loan sent in as USD₮ and converted to wBRL, then converted back to USD₮ twice | [`0x0b61…55f8`](https://celoscan.io/tx/0x0b61d895f0e67a770fdfc2ea6e32bdff76f34c5e3df4ee20f019387fccee55f8), [`0x2a7b…d40a`](https://celoscan.io/tx/0x2a7bb6c824583d02e871eab745350acedcbdf5cf856f6f610e37a7be1fd1d40a), [`0x8435…3cb0`](https://celoscan.io/tx/0x8435b4508cc17291ac8580e02d92a503c7196bfed3775f1705389437fdd23cb0) |
| Colombian peso (wCOP) | Conversion both directions | [`0x5d3f…a2c0`](https://celoscan.io/tx/0x5d3f80b5bb40df1fe65536950b2d606303701bf8b98cb3c242239515e3d1a2c0), [`0x824e…5247`](https://celoscan.io/tx/0x824eacfd4f62508a8d0c331bc3933a08e396320b16a27aeef81f86cff6595247) |
| Argentine peso (wARS) | Conversion both directions, twice | [`0xe831…7784`](https://celoscan.io/tx/0xe831ca8f995eb6b9c707a83b8e4e34a791f685e31dc1da29eb75596849b67784), [`0x998d…b080`](https://celoscan.io/tx/0x998de835173422de36e117d5c58baa75d50789d74cebc0794de58671661db080), [`0x7192…168c`](https://celoscan.io/tx/0x719280e6c043fbda24b48eff6648cc85e91b2d29b0f2dae99b26398379c3168c), [`0xe5ea…9a1e`](https://celoscan.io/tx/0xe5ea65eb0efdfe21624a87316f643e8cc71f465ea387a2595626b404aa989a1e) |
| Indonesian rupiah (IDRX) | Conversion both directions, twice | [`0xe3b1…4109`](https://celoscan.io/tx/0xe3b13ae78fe49b6fb55887d1afd4199c7278dea9066cc52c885c264d952e4109), [`0x6126…ecaf`](https://celoscan.io/tx/0x6126e09323d176873cd9b18122c861f416cfedea84898e21fb6485c6ede2ecaf), [`0xcab4…1217`](https://celoscan.io/tx/0xcab4dc0e1dce936bb96d099b56b40df5c0a91bdd43f817a1f0eeb73b77451217), [`0x5877…d639`](https://celoscan.io/tx/0x5877969073b1e8d560b31918900ba048446989b66e871a2f96c3e4df2c25d639) |
| Loans between team wallets | Three repayments sent in, and three payouts to the lender of the agreed value | [`0x1071…bc04`](https://celoscan.io/tx/0x1071574d4d5a770cb564f10b606d0c17dfe483dff5f1ac3997a4db8e56f5bc04), [`0xa107…ffa5`](https://celoscan.io/tx/0xa1078b801040f3b0599e6172e2286831e61d3c5acf721c6781307a868f7fffa5), [`0xd9f3…79a1`](https://celoscan.io/tx/0xd9f3a5ef4227f6e7726fce81c066e3f878cbc165d134c03635ccfeaf89d379a1), [`0x6702…84f0`](https://celoscan.io/tx/0x6702724924c2a94b6655df7c3edc9af962ee325fa5a26f899a47aee2119084f0), [`0x3e2d…fb46`](https://celoscan.io/tx/0x3e2d48d740fd0e193e618181050093072516e42f1b5729d9458144d7e47efb46), [`0x1f6d…6192`](https://celoscan.io/tx/0x1f6d1f51b0000c5abdb09f23c10061b359e9136fc59498be235aed4c45ad6192) |

The agent's own setup transactions (granting its session key, and its first tagged test payments) stay on the live list, each labelled as the agent's own test.

**One of them carries no tag, and here is why.** The session grant [`0xf321…72ae`](https://celoscan.io/tx/0xf32149e315f56631e1af754ac37e0912694d8081d015d90c8cabf2af3e4972ae) shows `"codes": null` in the feed. It was sent by the **owner** wallet to authorise the key, not by the agent, and no ERC-8021 suffix was attached to it. The tagging claim in this README is about what the agent sends: Even appends the suffix itself to every payment, conversion and refund in [`settle.mjs`](agent/settle.mjs#L58), so those carry `celo_ebbe2cd69837`. The feed prints the codes it reads back from each transaction rather than what we expect, which is why the untagged grant is visible instead of hidden.

## The Altana wallet and session key

The agent never signs payments with the owner key. Every payment, conversion and refund is sent by the **session key**, through Altana's relay:

- the session is loaded at [`settle.mjs` line 61](agent/settle.mjs#L61),
- every call goes through `client.execute({ session, ... })` at [lines 188, 207 and 239](agent/settle.mjs#L188).

The wallet owner granted that key with [`grant-session.mjs`](agent/grant-session.mjs). Its limits are enforced on Celo by the wallet, not by our code:

| Limit | Value |
|---|---|
| Daily spend cap per token | 150 USD₮, 250,000 cNGN, 900 wBRL, 550,000 wCOP, 275,000 wARS, 2,900,000 IDRX, plus 5 CELO of relay fees |
| Contract allowlist | `approve` and `transfer` on those six tokens, and the Textile FX reactor `0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3`. No other contract can be called. The reactor is allowed by address, with no restriction on which of its functions the agent may call; the per-token daily caps are what bound what a reactor call can move. |
| Expiry | 1 January 2027 00:00 UTC |
| Session key | `0xE7267D48784cDFb898bC0c8c5d7cDA480A995B35` |
| Current grant | [`0x8591…397c`](https://celoscan.io/tx/0x8591b09d43524f00a36e79359e2183b438c33408000a1c26d6e92ae77213397c) |
| Revocable | In one transaction by the wallet owner (shown below) |

The agent's own code also stops above the same caps ([`settle.mjs` line 24](agent/settle.mjs#L24), checked at lines 183, 205, 221 and 231), and the app refuses any single transaction above $150 in this beta.

### Proof that the limits hold: grant, refusal, revoke, refusal

[`altana-demo.mjs`](agent/altana-demo.mjs) grants a second, tiny session key on the same wallet and tests it on mainnet. Video: https://youtu.be/Bb8RXQX4f8k. This demo key is separate from the live agent's key, so revoking it shows the stop without halting the agent people are using; the live key is revoked the same way. Saved output: [`docs/evidence/altana-demo.json`](docs/evidence/altana-demo.json).

| Step | Expected | Result |
|---|---|---|
| 1. Owner grants a demo key: only `approve` on USD₮, 0.10 USD₮ a day, 1-day expiry | granted | [`0x8589…ccb1`](https://celoscan.io/tx/0x858915d906993a19e0bb107ae5aac32c4947c9bd17ca07832c970128a883ccb1) |
| 2. The key makes its one allowed call | succeeds | [`0xe6b2…7181`](https://celoscan.io/tx/0xe6b2e1ea757d9f485ab8be0a0dbcca4ec45d113aac582634be6632d8b5dd7181) |
| 3. The key calls cNGN, outside its allowlist | refused | Refused by the wallet: "This session key is not allowed to make this call" |
| 4. Owner revokes the key in one transaction | revoked | [`0xc4eb…1968`](https://celoscan.io/tx/0xc4ebca74406dac1b001184db6245ce8b7bbe82a4d6db3572ad88098cef971968) |
| 5. The key tries its allowed call again | refused | Refused: the key is no longer known to the wallet |

The live agent's key was not touched.

## Gas and fees, plainly

- Users pay their own Celo gas for the one transfer they send to the agent.
- The agent's transactions are relayed by Altana and paid in CELO from the agent wallet (capped at 5 CELO a day by the session). No sponsored gas.
- Even charges no fee. The Textile FX quote price applies to every conversion (taker fee about 0.02%). A repayment includes a 1% buffer for rate moves in the minute it takes; anything not needed goes back to the borrower.

## Try it in 3 minutes

You need two Celo wallets (any wallet; MiniPay works), about $2 USD₮ and a little CELO in each.

1. Open https://even-agent-app.vercel.app/app with wallet A and tap **New loan slip**: I'm lending, Naira, $1.50, **Fixed in naira**, wallet B's address, a due date. Share the link.
2. Open the link with wallet B and tap **Confirm**.
3. With wallet A, tap **Lend through Even Agent** and approve. Within about a minute the agent pays wallet B in cNGN; the slip ticks the step and links the transaction.
4. With wallet B, tap **Repay now** and approve. Within about a minute the agent pays wallet A the agreed naira value; the slip shows REPAID with three Celoscan links.

Your wallet may warn "You send assets and get nothing in return": wallet guards cannot see that the agent pays out in a second transaction. Check the recipient is the agent wallet `0x6Fef…D783`.

## Run it yourself

Needs Node.js 18 or later.

```
cd agent
npm install
npm test
```

`npm test` runs offline with no keys: it checks the live-feed server on sample records ([`agent/test`](agent/test)). Those records are fixtures with placeholder hashes, kept only so the test can run without a network. They are not evidence. The evidence is the tagged mainnet transactions in the tables above and the live feed.

Before running anything you need three things:

1. **An Altana smart agentic wallet.** Create one with the Altana SDK or app ([docs.altana.network](https://docs.altana.network)); the owner key of that wallet goes in `ADMIN_PRIVATE_KEY`.
2. **A fresh session key.** Generate any new private key and put it in `SESSION_PRIVATE_KEY`. `grant-session.mjs` is what gives it its limits on-chain; until then it can do nothing.
3. **A Textile FX API key** ([app.textilecredit.com](https://app.textilecredit.com)), in `TEXTILE_API_KEY`. The agent needs it to request firm quotes. Without it, `settle.mjs` falls back to signing a taker proof with the owner key, which is why the hosted agent uses the API key and holds no owner key at all.

Then copy `agent/.env.example` to `agent/.env`, fill in those three values, and:

```
node grant-session.mjs           # shows the grant and its cost; add --send to grant
node settle.mjs --auto           # the agent: watches Celo and settles on its own
node altana-demo.mjs             # the grant / refusal / revoke demo; add --send to run it
```

The app needs no build: `node app/server.mjs`, then open http://localhost:3000.

## Code map

| File | What it does |
|---|---|
| [`agent/settle.mjs`](agent/settle.mjs) | The agent. Watches transfers to its wallet, reads the terms from each transaction, converts on Textile FX, pays out, refunds, enforces caps. Builds the tag at [line 58](agent/settle.mjs#L58) and appends it at lines 176 and 234. |
| [`agent/grant-session.mjs`](agent/grant-session.mjs) | The owner grants the agent's session key (the live grant). |
| [`agent/altana-demo.mjs`](agent/altana-demo.mjs) | Grant, allowed call, refusal, revoke, refusal on mainnet. |
| [`agent/proof-server.mjs`](agent/proof-server.mjs) | The live proof feed and the agent's status card (`/proof`). |
| [`agent/host-start.mjs`](agent/host-start.mjs) | Starts the agent and the feed on the server. |
| [`app/app.html`](app/app.html), [`app/landing.html`](app/landing.html) | The app and the landing page. |
| [`app/agent-card.json`](app/agent-card.json) | The agent card served at `/.well-known/agent-card.json`. |

## Honest limits

- **Unaudited beta.** Small amounts only.
- Even fixes the **value**, not trust. It holds no collateral and cannot make anyone repay. Lend to people you already trust.
- The borrower's confirmation before money moves is stored in the app (browser and share link), not on Celo. The terms are signed on Celo when each person sends money.
- Altana session permissions cannot pin a recipient address. The recipient is read from the user's own transaction; the onchain caps, allowlist and expiry limit the damage if the agent were misused.
- **The server holds no owner key.** It holds only the limited session key (per-token caps, an allowlist, an expiry, revocable in one transaction). Textile FX quotes are authorised with a Textile API key instead of an owner signature; an API key cannot sign or send a payment. Granting and revoking the session is done from the owner's own computer, and every onchain payment is sent by the session key.
- The agent holds money for about a minute between receiving and paying it out.

## Tracks

**Stablecoin Corridors (Textile FX)** and **Smart Agentic Wallets (Altana)**. Each requirement, in the organisers' words, is answered in [JUDGES.md](JUDGES.md). The organisers' rubric is copied in [JUDGING.md](JUDGING.md).
