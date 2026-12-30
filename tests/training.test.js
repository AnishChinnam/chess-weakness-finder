import test from "node:test";
import assert from "node:assert/strict";
import { collect, grade } from "../static/training.js";
test("personalized recall preserves schedules and filters player", () => {
  const m = {
    fenBefore: "x",
    bestUci: "e7e5",
    bestSan: "e5",
    san: "f5",
    loss: 7,
    color: "b",
  };
  const s = collect(
    { deck: [], history: [] },
    [m, { ...m, fenBefore: "y", color: "w" }],
    "b",
    5,
  );
  assert.equal(s.deck.length, 1);
  grade(s, s.deck[0], true, 5);
  collect(s, [m], "b", 10);
  assert.equal(s.deck[0].due, 86400005);
  grade(s, s.deck[0], false, 100);
  assert.equal(s.deck[0].due, 600100);
});
import { priority } from "../static/training.js";
test("missed knight exercises get higher priority at equal loss", () => {
  const past = [
    { piece: "n", ok: false },
    { piece: "b", ok: true },
  ];
  assert(
    priority({ loss: 10, piece: "n" }, past) >
      priority({ loss: 10, piece: "b" }, past),
  );
});
