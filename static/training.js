import { Chess } from "./vendor/chess.js";
import { reviewBoard } from "./appearance.js?v=15";
const key = "chess-recall-v1",
  day = 86400000;
export function priority(x, history) {
  const group = history.filter((v) => v.piece === x.piece);
  const misses = group.filter((v) => !v.ok).length;
  return x.loss * (1 + (1 + misses) / (2 + group.length));
}
export function collect(state, moves, side, now) {
  const map = new Map(state.deck.map((x) => [x.fen, x]));
  for (const m of moves) {
    if (
      !m.bestUci ||
      !m.bestSan ||
      m.bestSan === "—" ||
      (side && m.color !== side) ||
      m.loss < 5 ||
      m.san === m.bestSan
    )
      continue;
    if (!map.has(m.fenBefore))
      map.set(m.fenBefore, {
        piece: m.piece,
        fen: m.fenBefore,
        answer: m.bestUci,
        san: m.bestSan,
        loss: m.loss,
        due: now,
        streak: 0,
        played: m.san,
        line: (m.line || []).slice(0, 4),
      });
  }
  state.deck = [...map.values()]
    .sort((a, b) => a.due - b.due || b.loss - a.loss)
    .slice(0, 100);
  return state;
}
export function grade(state, item, ok, now) {
  item.streak = ok ? item.streak + 1 : 0;
  item.due =
    now + (ok ? [1, 3, 7, 14, 30][Math.min(4, item.streak - 1)] * day : 600000);
  state.history.push({ now, ok, piece: item.piece });
  state.history = state.history.slice(-500);
}
export function mountTraining(el, moves, side, appearance) {
  let state = { deck: [], history: [] };
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved?.deck) && Array.isArray(saved.history))
      state = saved;
  } catch {}
  collect(state, moves, side, Date.now());
  const $ = (s) => el.querySelector(s);
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      $("small").textContent =
        "Storage unavailable. Practice lasts for this session.";
    }
  }
  function draw() {
    const now = Date.now(),
      due = state.deck
        .filter((x) => x.due <= now)
        .sort(
          (a, b) => priority(b, state.history) - priority(a, state.history),
        ),
      item = due[0];
    el.innerHTML =
      '<summary></summary><p></p><div class="practice-body"></div><small></small><button class="text-button" type="button">Clear practice history</button>';
    $("summary").textContent =
      "Practice your mistakes · " + due.length + " due";
    const rate = (rows) =>
      rows.length ? rows.filter((r) => r.ok).length + "/" + rows.length : "—";
    $("p").textContent =
      "First-choice matches · Last 7 days " +
      rate(state.history.filter((x) => x.now > now - 7 * day)) +
      " · Previous week " +
      rate(
        state.history.filter(
          (x) => x.now <= now - 7 * day && x.now > now - 14 * day,
        ),
      );
    $("button").onclick = () => {
      if (
        confirm("Clear saved practice positions and scores on this device?")
      ) {
        state = { deck: [], history: [] };
        save();
        draw();
      }
    };
    const body = $(".practice-body");
    if (!item) {
      body.textContent = state.deck.length
        ? "Next review " +
          new Date(Math.min(...state.deck.map((x) => x.due))).toLocaleString()
        : "Review a game to save positions with at least a five-point drop in winning chances.";
      return;
    }
    $("small").textContent =
      "Priority combines your drop in winning chances with previous practice misses for the same piece.";
    const board = new Chess(item.fen),
      white = board.turn() === "w";
    body.innerHTML =
      '<h3></h3><div class="board"></div><form><label>Find the engine move <input maxlength="10" placeholder="Nf3 or g1f3" required></label><button>Check</button></form><button class="secondary">Reveal move</button><p role="status"></p>';
    $("h3").textContent = (white ? "White" : "Black") + " to move";
    const paint = (move = null) =>
      ($(".board").innerHTML = reviewBoard(item.fen, {
        appearance,
        whiteBottom: white,
        move,
      }));
    paint();
    function finish(ok) {
      grade(state, item, ok, Date.now());
      save();
      $("form").remove();
      const text =
        (ok ? "Matched. " : "Compare the lines. ") +
        "You played " +
        item.played +
        ". Stockfish preferred " +
        item.san +
        ". " +
        item.line.join(" ") +
        " · Review " +
        new Date(item.due).toLocaleString();
      $("[role=status]").textContent = text;
      paint({
        from: item.answer.slice(0, 2),
        to: item.answer.slice(2, 4),
        label: "Best",
      });
      $(".secondary").textContent = "Next position";
      $(".secondary").onclick = draw;
    }
    $(".secondary").onclick = () => finish(false);
    $("form").onsubmit = (e) => {
      e.preventDefault();
      let m;
      try {
        m = board.move($("input").value.trim());
      } catch {}
      if (!m) {
        $("[role=status]").textContent = "Enter a legal move.";
        return;
      }
      finish(m.from + m.to + (m.promotion || "") === item.answer);
    };
    let from = "";
    $(".board").onclick = (e) => {
      const sq = e.target.closest("[data-square]")?.dataset.square;
      if (!sq || !$("input")) return;
      if (!from || board.get(sq)?.color === board.turn()) from = sq;
      else {
        $("input").value = from + sq;
        from = "";
        return;
      }
      $("input").value = from;
    };
  }
  el.ontoggle = () => {
    if (el.open) {
      try {
        const newer = JSON.parse(localStorage.getItem(key));
        if (newer?.deck) state = newer;
      } catch {}
      draw();
    }
  };
  draw();
  save();
}
