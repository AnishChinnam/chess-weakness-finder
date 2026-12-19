# Can earlier mistakes predict the next training theme?

For each game with a qualifying mistake, keep the theme of the largest drop in win chances. Use the previous theme to predict the next one with a first-order Markov model. Its transition counts are smoothed with five pseudo-observations distributed according to the player's earlier theme frequencies. The baseline always chooses the most frequent earlier theme. Both break ties alphabetically.

The first five observations initialize each player's model. Score each later label **before** updating counts. No future games enter training. The app recommends the frequency baseline until at least five predictions have been scored and the sequence model has more correct predictions. The comparison below scores each method independently.

| Player | Games analyzed | With a qualifying mistake | Sequence correct | Frequency correct |
| --- | ---: | ---: | ---: | ---: |
| Kasparov | 100 | 39 | 14/34 | 14/34 |
| Anand | 100 | 29 | 9/24 | 11/24 |
| Carlsen | 100 | 41 | 11/36 | 11/36 |
| Total | 300 | 109 | 34/94 (36.2%) | 36/94 (38.3%) |

The baseline won by two predictions. This small sample offers no evidence of a consistent advantage from using the immediately preceding theme. A forecast is conditional on a qualifying mistake occurring. It does not estimate the probability of a mistake.

## Reproduce

Download and extract [Kasparov](https://www.pgnmentor.com/players/Kasparov.zip), [Anand](https://www.pgnmentor.com/players/Anand.zip) and [Carlsen](https://www.pgnmentor.com/players/Carlsen.zip) from PGN Mentor. With Stockfish 18 on PATH, run from the project root.

```sh
node scripts/evaluate-forecast.mjs Kasparov.pgn Anand.pgn Carlsen.pgn
npm test
```

The evaluator takes the earliest 100 fully dated days per archive, one game per day, excluding nonstandard starting positions. It runs the site's classifier with a native engine budget of 1,000 nodes per position. The browser uses time-limited searches and can produce different labels. The labels are engine-derived proxies. The three historical grandmaster samples do not represent the wider player population. Tests replay the [saved theme sequences](forecast-results.jsonl) without needing Stockfish.
