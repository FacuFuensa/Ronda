const test = require("node:test");
const assert = require("node:assert/strict");

const {
  MODES,
  createSession,
  submitChoice,
  advanceCard,
  validateCustomCard,
  getRoundSummary,
} = require("../src/game");

const sampleCards = [
  {
    id: "qp-1",
    mode: "preferis",
    deck: "previa",
    intensity: "suave",
    prompt: "Que preferis?",
    optionA: "Mate gratis",
    optionB: "Delivery gratis",
  },
  {
    id: "yn-1",
    mode: "yonunca",
    deck: "previa",
    intensity: "picante",
    prompt: "Me hice el dormido para no saludar.",
  },
  {
    id: "qmp-1",
    mode: "probable",
    deck: "previa",
    intensity: "suave",
    prompt: "Llegar tarde a su casamiento",
  },
  {
    id: "deb-1",
    mode: "debate",
    deck: "previa",
    intensity: "fuego",
    prompt: "La pizza con anana es...",
    optionA: "Crimen",
    optionB: "Manjar",
  },
  {
    id: "vr-1",
    mode: "verdad",
    deck: "previa",
    intensity: "suave",
    prompt: "Cual fue tu peor papelon?",
    kind: "truth",
  },
];

test("exposes the expected game modes", () => {
  assert.deepEqual(
    MODES.map((mode) => mode.id),
    ["preferis", "yonunca", "probable", "debate", "verdad"],
  );
});

test("creates a session with filtered cards, players, and progress", () => {
  const session = createSession({
    cards: sampleCards,
    mode: "preferis",
    deck: "previa",
    intensity: "suave",
    players: ["Facu", "Miri"],
    roundLength: 3,
    seed: 7,
  });

  assert.equal(session.mode, "preferis");
  assert.equal(session.players.length, 2);
  assert.equal(session.queue.length, 1);
  assert.equal(session.currentCard.id, "qp-1");
  assert.equal(session.progress.current, 1);
  assert.equal(session.progress.total, 1);
});

test("keeps custom deck cards inside their selected deck", () => {
  const cards = [
    sampleCards[0],
    { ...sampleCards[0], id: "custom-1", deck: "custom", optionA: "Custom A" },
  ];

  const previa = createSession({
    cards,
    mode: "preferis",
    deck: "previa",
    intensity: "suave",
    players: ["Facu"],
  });
  const custom = createSession({
    cards,
    mode: "preferis",
    deck: "custom",
    intensity: "suave",
    players: ["Facu"],
  });

  assert.deepEqual(
    previa.queue.map((card) => card.id),
    ["qp-1"],
  );
  assert.deepEqual(
    custom.queue.map((card) => card.id),
    ["custom-1"],
  );
});

test("records option votes and reveals percentages when everyone voted", () => {
  let session = createSession({
    cards: sampleCards,
    mode: "preferis",
    deck: "previa",
    intensity: "suave",
    players: ["Facu", "Miri", "Vachu"],
    seed: 1,
  });

  session = submitChoice(session, { playerId: session.players[0].id, choice: "A" });
  assert.equal(session.currentVote.revealed, false);

  session = submitChoice(session, { playerId: session.players[1].id, choice: "B" });
  session = submitChoice(session, { playerId: session.players[2].id, choice: "A" });

  assert.equal(session.currentVote.revealed, true);
  assert.equal(session.currentVote.counts.A, 2);
  assert.equal(session.currentVote.counts.B, 1);
  assert.equal(session.currentVote.percentages.A, 67);
  assert.equal(session.currentVote.percentages.B, 33);
});

test("records probable votes against target players", () => {
  let session = createSession({
    cards: sampleCards,
    mode: "probable",
    deck: "previa",
    intensity: "suave",
    players: ["Facu", "Miri", "Vachu"],
    seed: 2,
  });

  session = submitChoice(session, {
    playerId: session.players[0].id,
    targetPlayerId: session.players[2].id,
  });
  session = submitChoice(session, {
    playerId: session.players[1].id,
    targetPlayerId: session.players[2].id,
  });
  session = submitChoice(session, {
    playerId: session.players[2].id,
    targetPlayerId: session.players[1].id,
  });

  assert.equal(session.currentVote.revealed, true);
  assert.equal(session.currentVote.winner.name, "Vachu");
  assert.equal(session.stats.playerMentions[session.players[2].id], 2);
});

test("advances cards and marks a finished round", () => {
  let session = createSession({
    cards: [
      { ...sampleCards[0], id: "qp-1" },
      { ...sampleCards[0], id: "qp-2", optionA: "Siesta", optionB: "Cafe" },
    ],
    mode: "preferis",
    deck: "previa",
    intensity: "suave",
    players: ["Facu"],
    seed: 3,
  });

  session = advanceCard(session);
  assert.equal(session.currentCard.id, "qp-2");
  assert.equal(session.progress.current, 2);
  assert.equal(session.finished, false);

  session = advanceCard(session);
  assert.equal(session.finished, true);
  assert.equal(session.currentCard, null);
});

test("validates custom cards by mode", () => {
  assert.equal(
    validateCustomCard({
      mode: "preferis",
      prompt: "Que preferis?",
      optionA: "A",
      optionB: "B",
      deck: "custom",
      intensity: "suave",
    }).ok,
    true,
  );

  assert.deepEqual(
    validateCustomCard({
      mode: "debate",
      prompt: "El mate va...",
      optionA: "Amargo",
      deck: "custom",
      intensity: "suave",
    }),
    { ok: false, error: "Necesitas completar las dos opciones." },
  );
});

test("builds a useful round summary", () => {
  let session = createSession({
    cards: sampleCards,
    mode: "probable",
    deck: "previa",
    intensity: "suave",
    players: ["Facu", "Miri", "Vachu"],
    seed: 4,
  });

  session = submitChoice(session, {
    playerId: session.players[0].id,
    targetPlayerId: session.players[2].id,
  });
  session = submitChoice(session, {
    playerId: session.players[1].id,
    targetPlayerId: session.players[2].id,
  });

  const summary = getRoundSummary(session);

  assert.equal(summary.cardsPlayed, 1);
  assert.equal(summary.mostMentioned.name, "Vachu");
  assert.equal(summary.players, 3);
});
