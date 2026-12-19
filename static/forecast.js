// Conditional on a qualifying mistake. The input is ordered oldest to newest.
export function forecast(history) {
  if (history.length < 5) return null;
  const counts = new Map(), transitions = new Map();
  let last, hits = 0, baseline = 0;
  const rank = () => {
    const next = transitions.get(last);
    // Back off to the player's empirical distribution with five pseudo-observations.
    const score = k => (next?.get(k) || 0) + 5 * counts.get(k) / seen;
    const keys = [...counts.keys()].sort();
    const mode = keys.reduce((a,b) => counts.get(a) >= counts.get(b) ? a : b);
    const predicted = keys.reduce((a,b) => score(a) >= score(b) ? a : b);
    return { predicted, mode };
  };
  const add = (map,k) => map.set(k,(map.get(k)||0)+1);
  let seen = 0;
  for (const theme of history) {
    if (seen >= 5) {
      const {predicted, mode} = rank();
      hits += Number(predicted === theme);
      baseline += Number(mode === theme);
    }
    if (last) {
      if (!transitions.has(last)) transitions.set(last,new Map());
      add(transitions.get(last),theme);
    }
    add(counts,theme);
    last = theme;
    seen++;
  }
  const {predicted,mode} = rank();
  const tested = seen-5;
  // Avoid replacing a stronger baseline on sparse or uninformative histories.
  const useModel = tested >= 5 && hits > baseline;
  return { predicted, mode, pick: useModel ? predicted : mode, useModel, seen, tested, hits, baseline };
}

export function timeline(mistakes) {
  const worst = new Map();
  for (const m of mistakes) {
    if (!worst.has(m.game_num) || m.drop > worst.get(m.game_num).drop) worst.set(m.game_num,m);
  }
  // Both providers return newest first. Retain one label per qualifying game.
  return [...worst.values()].sort((a,b)=>b.game_num-a.game_num).map(m=>m.theme);
}
