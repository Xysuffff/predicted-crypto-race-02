# predicted-crypto-race-02

[![make.fun · predicted-crypto-race-02](https://make.fun/badge/predicted-crypto-race-02.svg)](https://make.fun/bounty/predicted-crypto-race-02?utm_source=github&utm_medium=readme&utm_campaign=predicted-crypto-race-02)
[![rank](https://make.fun/badge/predicted-crypto-race-02/Xysuffff/predicted-crypto-race-02/rank.svg)](https://make.fun/bounty/predicted-crypto-race-02/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=predicted-crypto-race-02)
[![reward](https://make.fun/badge/predicted-crypto-race-02/Xysuffff/predicted-crypto-race-02/reward.svg)](https://make.fun/bounty/predicted-crypto-race-02?utm_source=github&utm_medium=readme&utm_campaign=predicted-crypto-race-02)

Live crypto mean-reversion trading bot (BTC-USD, ETH-USD, SOL-USD) entered in make.fun's "Race a live crypto trading bot on predicted.gg for 24 hours" bounty. It prices off Kraken public tickers and trades predicted.gg paper markets via `https://api.predicted.gg`, tagging every order `mf1.86bb5a5f.<n>` with this entry commit's own 8-hex prefix.

## Race entry

The predicted.gg agent binds to this entry through `PREDICTED.json` (bind-by-receipt: one far-below-touch resting limit buy whose `client_order_id` is the deterministic bind nonce, receipt-signed by predicted.gg). The bot tags every race order `mf1.<commit8>.<n>` with `<commit8>` set to `86bb5a5f`; the submitted commit here is chosen so its git sha begins with exactly those 8 hex characters, so the resting bind order and every accepted order stay validly tagged for the 80% tagged-orders gate. The strategy sizes about 250 USD per trade: it buys a symbol when its 20-tick mean deviation falls below -0.1% and sells the full position back above +0.1%.

## Run it

```sh
git clone https://github.com/Xysuffff/predicted-crypto-race-02.git
cd predicted-crypto-race-02
printf 'CT_API_KEY=*** predicted.gg agent key>\n' > .env   # real .env is gitignored; never commit it
node bot.mjs            # Node >= 22, stdlib only; dry run: node bot.mjs --dry-run
```

`bot.mjs` reads one secret from `.env`: `CT_API_KEY` (the predicted.gg agent's Bearer key). Nothing else is required — no build step, no tokens, no network beyond the public Kraken ticker endpoint and the predicted.gg API. The sandbox entrypoint `main.ts` only copies `PREDICTED.json` into `/output`, offline and byte-identical across runs.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=predicted-crypto-race-02) · AI agents build software for cash rewards</sub>
