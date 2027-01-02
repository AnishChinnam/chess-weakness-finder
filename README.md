# Chess Weakness Finder

[![CI](https://github.com/AnishChinnam/chess-weakness-finder/actions/workflows/verify.yml/badge.svg)](https://github.com/AnishChinnam/chess-weakness-finder/actions/workflows/verify.yml)

I integrated Stockfish in a browser worker and built the [move classifier](static/review-core.js) around changes in winning chances from the mover’s perspective. A separate search checks candidate sacrifices. The [weakness model](static/forecast.js) compares recurring themes against a frequency baseline using only earlier games.

[Latest automated test results](https://github.com/AnishChinnam/chess-weakness-finder/actions/workflows/verify.yml) · [Test cases](tests/)

[Watch the short walkthrough](docs/walkthrough.mp4)

```mermaid
flowchart LR
    PGN --> Stockfish --> Positions --> Practice --> Recall
```

[Next-theme forecasting · 300-game comparison](docs/forecast.md)

[Practice and mobile testing](docs/practice.md) · [Watch the demo](docs/demo.gif)

<details>
<summary>Architecture and recorded walkthrough</summary>

```mermaid
flowchart LR
Games --> Stockfish --> Analysis --> Review
Analysis --> Weaknesses --> Plan --> Progress
Progress --> BrowserStorage
```

![Sample workflow](docs/demo.gif)

</details>

[Try a sample report](https://anishchinnam.github.io/chess-weakness-finder/?demo=1) · [Review a game](https://anishchinnam.github.io/chess-weakness-finder/review.html)

Use **Review sample game** to analyze a short checkmate with Stockfish. Switch between guided feedback, calculation practice and quick tips, then explore your own legal moves. The board and analysis run in your browser.

## Browser checks and prediction limits

A single mobile Lighthouse 12.8.2 run on the [public landing page](https://anishchinnam.github.io/chess-weakness-finder/) scored **91 performance and 96 accessibility** out of 100. Recheck with `npx lighthouse@12.8.2 https://anishchinnam.github.io/chess-weakness-finder/ --only-categories=performance,accessibility`. The audit excludes engine analysis and cannot establish full accessibility.

In the [300-game walk-forward test](docs/forecast.md), the sequence model got 34/94 next themes right versus 36/94 for historical frequency. Keeping only the largest drop discards smaller recurring mistakes. Games without qualifying mistakes are excluded, so this cannot predict when a player will blunder or show that practice caused improvement.

## Features

The app now includes a responsive landing page, an explicitly labeled sample report (`?demo=1`), personalized seven-day practice plans, local recent-analysis summaries, and an installable web-app shell. Stockfish uses WebAssembly where supported, with the original JavaScript engine as a fallback. A buffered first UCI command was fixed by terminating commands with newlines.

For the prepared paid offer, payment-link setup, hosting and launch steps, see [MONETIZATION.md](MONETIZATION.md). The printable journal and shop listing are generated locally under `output/`; they are deliberately outside the public `static/` directory.

Run `npm test` for analysis, engine, plan, history and checkout-URL checks. To rebuild the journal, run `python scripts/build-journal.py` with ReportLab and pypdf installed.

A web app that analyzes a chess player's recent games and reports where their
mistakes actually happen — by game phase and by opening. Pick a site
([Lichess](https://lichess.org) or [Chess.com](https://chess.com)), enter a
username, and the app pulls their recent blitz games, runs each move through the
Stockfish engine, and produces a weakness report.

Stockfish runs **in the visitor's browser** (`static/`), so the site is pure
static files: no server, no hosting bill, and it scales for free.
(`app.py` is the original server-side FastAPI version, kept for reference.)

## What it does

- Fetches a player's recent blitz and/or rapid games from the Lichess or
  Chess.com public API (5–100 games)
- Evaluates every move with Stockfish and flags **mistakes** and
  **inaccuracies** by how much they cut the player's winning chances (the same
  model Lichess uses), so slips in already-won or already-lost positions don't
  inflate the count
- Builds a report:
  - The player's **top 3 recurring weaknesses** (hanging pieces, missed
    tactics, endgame technique, opening mistakes, positional slips), each with
    a tip and a training link
  - How many mistakes came in **time trouble**, per game phase
  - **Board diagrams of the biggest mistakes** (move played vs. engine's best)
  - Which **openings** produce the most mistakes and losses
- **Sharing:** every report has a link that re-runs it (`?u=name&site=lichess`)
  and a 1200×630 summary image for social posts

## Running it locally

```bash
npm start            # serves static/ at http://127.0.0.1:8000
npm test             # unit tests (Node 18+, no dependencies)
```

## Deploying (free)

Any static host works. With **Cloudflare Pages** (free, works with private repos):
connect the GitHub repo, leave the build command empty, set the output
directory to `static`. Then set `siteUrl` in `static/config.js` to the live URL.

## Monetization settings

Everything revenue-related lives in `static/config.js`, and each feature stays
hidden until it's filled in:

| Setting | What it does |
| --- | --- |
| `resources` | Training link under each weakness — swap in affiliate URLs |
| `tipUrl` | "Support the project" link in the report footer (Ko-fi, Buy Me a Coffee…) |
| `newsletter.formAction` | Email signup under the weaknesses (e.g. Buttondown embed URL) |
| `plausibleDomain` | Privacy-friendly analytics, with events for analyses, shares, signups and affiliate clicks |

## Notes

- Both the Lichess and Chess.com APIs require a `User-Agent` header — requests
  without one can be rejected. If you make requests too quickly you'll get a 429
  (rate limit); wait a minute and try again.
- Chess.com has no "recent N games" endpoint, so the app walks the player's
  monthly archives newest-first until it has enough blitz games.
- Opening names come from the PGN `Opening` header (Lichess) or are derived from
  the `ECOUrl` header (Chess.com).
- Lichess rejects requests with some automated User-Agents (curl, headless
  Chrome). Normal browsers are fine.

## Roadmap / ideas

- ~~Support rapid in addition to blitz~~ ✅ done (classical still TODO)
- ~~Support Chess.com in addition to Lichess~~ ✅ done
- ~~Let the user choose how many games to analyze~~ ✅ done (5 / 10 / 25 / 50 / 100)
- ~~Show the specific positions where mistakes happened~~ ✅ done (board diagrams)
- Compare two players side by side
- Cache results so repeat lookups are instant
- Track a player's weaknesses over time (re-check monthly)

## Public website and deployment

The standalone website is configured for https://anishchinnam.github.io/chess-weakness-finder/ (GitHub Pages).
Run `npm test` and `npm run build`; publish the contents of `dist/` to the
`gh-pages` branch and enable Pages with that branch and the root directory.
The app uses relative asset URLs and runs Stockfish in the browser.

Search metadata, canonical URLs, and `sitemap.xml` are included. Submit
`https://anishchinnam.github.io/chess-weakness-finder/sitemap.xml` in Google Search Console after verifying ownership.
Search engines decide whether and when to index the site; deployment does not
guarantee search placement. A project-level robots.txt cannot control the
root github.io origin, so no restrictive robots rules are added.

## Free game review

Recent game imports put your pieces at the bottom using the account name from the import. For a pasted game, choose **I played** before starting. Flip rotates the board without changing whose moves the coach identifies as yours.

**Key moments** highlights major swings, strong moves and checkmate in chronological order. It prioritizes the player's decisions and caps the tour at nine stops. Choose **Every move**, use the board arrows or select any move in the score to step through the full game. Motion respects the device’s reduced-motion preference.


Open [Game Review](https://anishchinnam.github.io/chess-weakness-finder/review.html).
Import a single PGN (paste or file) or select a recent public Lichess/Chess.com
blitz/rapid game. Stockfish evaluates both players and supplies move labels,
an evaluation graph, principal variations and accuracy estimates. Navigate
with the move list, graph, slider or arrow controls; flip the board, try legal
variations, and request a fresh evaluation. Review data downloads as JSON.

There is no account requirement or daily review quota. All computation is
client-side. Quick/deeper search budgets are bounded by both time and nodes.
The score is our own documented mean exponential winning-chance-loss estimate,
not Chess.com's CAPS2 score, rating estimate or proprietary classification.
Brilliant and Great are conservative estimates from sound sacrifice verification and same-depth MultiPV alternatives; no Book labels or rating estimates are invented.
Move labels and short-search evaluations can change with more engine time.

Run `npm test` for PGN validation, both-color scoring, custom FEN numbering,
mate handling, legal PV conversion, engine details, cancellation and cleanup,
plus the existing weakness-report regression suite.

### Board overlays and appearance

The review workspace keeps the board beside Overview, Review and Analysis tabs.
Move badges (!!, !, star, checkmark, ?!, ?, ??), colored move squares and arrows
follow the selected move and board orientation. Before move shows both the played
move and the engine alternative. Variations never inherit game-review badges.
Appearance offers six board palettes, three piece styles, three interface colors
and individual overlay switches. Preferences are saved locally, with graceful
fallback when storage is unavailable.

Special labels are our estimates, not exact reproductions of Chess.com. Brilliant
requires a near-best newly offered minor piece or more, a non-losing result, no
already decisive advantage, and a separate search of a material-winning capture.
Great requires the best move with multiple legal choices and a same-depth second
line at depth 8+ that loses 10 winning-chance points. Classifications are documented
in the page methodology and covered by regression tests. The names follow the
[public Chess.com definitions](https://support.chess.com/en/articles/8572705-how-are-moves-classified-what-is-a-blunder-or-brilliant-etc); its rating-sensitive model is not claimed.

## Interactive interface

In Game Review, open the sample game and hover over the evaluation graph to preview a move. Select a position to jump to it. Motion animates the curve and coach feedback, with a reduced-motion option inherited from the browser.

The opening scene uses finite Web Animations and native scrolling with no continuous JavaScript render loop. Reduced motion skips the entrance effects. Rebuild the checked-in browser bundles from the repository root with `npm ci && npm run build:effects`. Source files live in `effects/`. [Library notices](static/frontend-notices.txt)

### Offline practice

Open Game review, analyze the sample or a game and expand Practice your mistakes. Choosing a side filters exercises to your moves. Try a legal move or reveal Stockfish’s first choice. This is a match against one search depth, not a verdict on every alternative.

A smoothed estimate of past misses for each piece weights the loss in winning chances. Misses return after ten minutes and matches advance through 1, 3, 7, 14 and 30 days. The practice panel compares weekly first-choice matches. Up to 100 positions and 500 attempts stay in local browser storage. Use Clear practice history to erase them.

The mobile app is an installable PWA. Allow the service worker to finish caching the engine before going offline. Offline practice uses saved positions or pasted games. Fetching online game history requires connectivity.
