(function attachGame(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.RondaGame = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function createGameApi() {
  const MODES = [
    { id: "preferis", label: "Qué preferís", shortLabel: "A/B", needsOptions: true },
    { id: "yonunca", label: "Yo nunca", shortLabel: "Yo nunca", needsOptions: false },
    { id: "probable", label: "Quién es más probable", shortLabel: "Quién", needsOptions: false },
    { id: "debate", label: "Debate", shortLabel: "VS", needsOptions: true },
    { id: "verdad", label: "Verdad o reto", shortLabel: "V/R", needsOptions: false },
  ];

  const INTENSITIES = ["suave", "picante", "fuego"];
  const INTENSITY_RANK = { suave: 0, picante: 1, fuego: 2 };

  function normalizeText(value) {
    return String(value || "").trim();
  }

  function slugify(value, fallback) {
    const slug = normalizeText(value)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return slug || fallback;
  }

  function uniqueId(prefix, value, index) {
    return `${prefix}-${slugify(value, "jugador")}-${index + 1}`;
  }

  function normalizePlayers(players) {
    const source = Array.isArray(players) && players.length ? players : ["Facu", "Miri"];
    return source
      .map((player, index) => {
        const name = normalizeText(typeof player === "string" ? player : player.name);
        const id = normalizeText(typeof player === "string" ? "" : player.id) || uniqueId("p", name, index);
        return {
          id,
          name: name || `Jugador ${index + 1}`,
          color: typeof player === "object" && player.color ? player.color : defaultColor(index),
        };
      })
      .slice(0, 10);
  }

  function defaultColor(index) {
    const colors = ["#ff3d7f", "#7c5cff", "#cbf352", "#28d4e8", "#ffd45a", "#ff8a3d"];
    return colors[index % colors.length];
  }

  function allowedByIntensity(cardIntensity, selectedIntensity) {
    const selectedRank = INTENSITY_RANK[selectedIntensity] ?? 0;
    const cardRank = INTENSITY_RANK[cardIntensity || "suave"] ?? 0;
    return cardRank <= selectedRank;
  }

  function createEmptyVote(card, mode) {
    return {
      cardId: card ? card.id : null,
      mode,
      choices: {},
      counts: {},
      percentages: {},
      revealed: false,
      winner: null,
    };
  }

  function filterCards(cards, mode, deck, intensity) {
    const selectedDeck = deck || "previa";
    return (Array.isArray(cards) ? cards : []).filter((card) => {
      if (card.mode !== mode) return false;
      const cardDeck = card.deck || "previa";
      const deckMatches = selectedDeck === "all" || cardDeck === selectedDeck;
      return deckMatches && allowedByIntensity(card.intensity, intensity || "suave");
    });
  }

  function createSession(options) {
    const config = options || {};
    const mode = config.mode || "preferis";
    if (!MODES.some((item) => item.id === mode)) {
      throw new Error(`Modo desconocido: ${mode}`);
    }

    const players = normalizePlayers(config.players);
    const filtered = filterCards(config.cards, mode, config.deck, config.intensity);
    const limit = Math.max(1, Number(config.roundLength) || 12);
    const queue = filtered.slice(0, limit);
    const currentCard = queue[0] || null;

    return {
      id: `session-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      mode,
      deck: config.deck || "previa",
      intensity: config.intensity || "suave",
      roundLength: limit,
      players,
      queue,
      index: 0,
      currentCard,
      currentVote: createEmptyVote(currentCard, mode),
      finished: queue.length === 0,
      progress: {
        current: queue.length ? 1 : 0,
        total: queue.length,
      },
      stats: {
        optionTotals: { A: 0, B: 0, SI: 0, NO: 0, done: 0, skipped: 0 },
        playerMentions: Object.fromEntries(players.map((player) => [player.id, 0])),
        completedChallenges: 0,
        skippedChallenges: 0,
      },
    };
  }

  function cloneSession(session) {
    return {
      ...session,
      players: session.players.map((player) => ({ ...player })),
      queue: session.queue.map((card) => ({ ...card })),
      currentCard: session.currentCard ? { ...session.currentCard } : null,
      currentVote: {
        ...session.currentVote,
        choices: { ...session.currentVote.choices },
        counts: { ...session.currentVote.counts },
        percentages: { ...session.currentVote.percentages },
        winner: session.currentVote.winner ? { ...session.currentVote.winner } : null,
      },
      progress: { ...session.progress },
      stats: {
        optionTotals: { ...session.stats.optionTotals },
        playerMentions: { ...session.stats.playerMentions },
        completedChallenges: session.stats.completedChallenges,
        skippedChallenges: session.stats.skippedChallenges,
      },
    };
  }

  function submitChoice(session, payload) {
    if (!session || session.finished || !session.currentCard) return session;

    const next = cloneSession(session);
    const data = payload || {};
    const playerId = normalizeText(data.playerId) || next.players[0]?.id;
    if (!playerId) return next;

    if (next.mode === "probable") {
      const targetPlayerId = normalizeText(data.targetPlayerId);
      if (!targetPlayerId) return next;
      const previous = next.currentVote.choices[playerId]?.targetPlayerId;
      if (previous && previous !== targetPlayerId) {
        next.stats.playerMentions[previous] = Math.max(0, (next.stats.playerMentions[previous] || 0) - 1);
      }
      next.currentVote.choices[playerId] = { targetPlayerId };
      if (!previous || previous !== targetPlayerId) {
        next.stats.playerMentions[targetPlayerId] = (next.stats.playerMentions[targetPlayerId] || 0) + 1;
      }
      return revealIfReady(next);
    }

    if (next.mode === "verdad") {
      const result = data.result === "skipped" ? "skipped" : "done";
      const previous = next.currentVote.choices[playerId]?.result;
      next.currentVote.choices[playerId] = { result };
      if (previous && previous !== result) {
        next.stats.optionTotals[previous] = Math.max(0, (next.stats.optionTotals[previous] || 0) - 1);
      }
      if (!previous || previous !== result) {
        next.stats.optionTotals[result] = (next.stats.optionTotals[result] || 0) + 1;
      }
      next.currentVote.revealed = true;
      next.currentVote.counts = countValues(next.currentVote.choices, "result");
      return next;
    }

    const normalizedChoice = normalizeChoice(next.mode, data.choice);
    if (!normalizedChoice) return next;
    const previous = next.currentVote.choices[playerId]?.choice;
    next.currentVote.choices[playerId] = { choice: normalizedChoice };

    if (previous && previous !== normalizedChoice) {
      next.stats.optionTotals[previous] = Math.max(0, (next.stats.optionTotals[previous] || 0) - 1);
    }
    if (!previous || previous !== normalizedChoice) {
      next.stats.optionTotals[normalizedChoice] = (next.stats.optionTotals[normalizedChoice] || 0) + 1;
    }

    return revealIfReady(next);
  }

  function normalizeChoice(mode, choice) {
    const raw = normalizeText(choice).toUpperCase();
    if (mode === "yonunca") {
      if (["SI", "SÍ", "YES", "TRUE", "LO HICE"].includes(raw)) return "SI";
      if (["NO", "FALSE"].includes(raw)) return "NO";
      return raw === "A" ? "SI" : raw === "B" ? "NO" : null;
    }
    if (raw === "A" || raw === "B") return raw;
    return null;
  }

  function revealIfReady(session) {
    const voteCount = Object.keys(session.currentVote.choices).length;
    const needed = Math.max(1, session.players.length);
    const next = cloneSession(session);

    if (next.mode === "probable") {
      next.currentVote.counts = countValues(next.currentVote.choices, "targetPlayerId");
      next.currentVote.winner = findWinningPlayer(next.players, next.currentVote.counts);
    } else {
      next.currentVote.counts = countValues(next.currentVote.choices, "choice");
      next.currentVote.percentages = percentages(next.currentVote.counts);
    }

    next.currentVote.revealed = voteCount >= needed;
    return next;
  }

  function countValues(choices, key) {
    return Object.values(choices).reduce((counts, item) => {
      const value = item[key];
      if (value) counts[value] = (counts[value] || 0) + 1;
      return counts;
    }, {});
  }

  function percentages(counts) {
    const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
    if (!total) return {};
    return Object.fromEntries(
      Object.entries(counts).map(([key, value]) => [key, Math.round((value / total) * 100)]),
    );
  }

  function findWinningPlayer(players, counts) {
    const [winnerId, count] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0] || [];
    if (!winnerId) return null;
    const player = players.find((item) => item.id === winnerId);
    return player ? { ...player, count } : null;
  }

  function advanceCard(session) {
    if (!session || session.finished) return session;
    const next = cloneSession(session);
    const index = next.index + 1;
    const currentCard = next.queue[index] || null;

    next.index = index;
    next.currentCard = currentCard;
    next.finished = !currentCard;
    next.currentVote = createEmptyVote(currentCard, next.mode);
    next.progress = {
      current: currentCard ? index + 1 : next.queue.length,
      total: next.queue.length,
    };
    return next;
  }

  function validateCustomCard(card) {
    const draft = card || {};
    const mode = normalizeText(draft.mode);
    const prompt = normalizeText(draft.prompt);
    const optionA = normalizeText(draft.optionA);
    const optionB = normalizeText(draft.optionB);
    const deck = normalizeText(draft.deck) || "custom";
    const intensity = normalizeText(draft.intensity) || "suave";

    if (!MODES.some((item) => item.id === mode)) {
      return { ok: false, error: "Elegí un tipo de juego válido." };
    }
    if (prompt.length < 4) {
      return { ok: false, error: "La carta necesita una consigna más clara." };
    }
    if (!INTENSITIES.includes(intensity)) {
      return { ok: false, error: "Elegí una intensidad válida." };
    }
    if (!deck) {
      return { ok: false, error: "Elegí un mazo." };
    }
    if ((mode === "preferis" || mode === "debate") && (!optionA || !optionB)) {
      return { ok: false, error: "Necesitas completar las dos opciones." };
    }

    return {
      ok: true,
      card: {
        id: draft.id || `custom-${Date.now()}-${Math.random().toString(16).slice(2)}`,
        mode,
        deck,
        intensity,
        prompt,
        optionA,
        optionB,
        kind: draft.kind === "dare" ? "dare" : "truth",
        custom: true,
      },
    };
  }

  function getRoundSummary(session) {
    const choicesOnCurrent = session?.currentVote ? Object.keys(session.currentVote.choices).length : 0;
    const cardsPlayed = session?.finished
      ? session.queue.length
      : Math.min(session.index + (choicesOnCurrent ? 1 : 0), session.queue.length);
    const mostMentioned = findWinningPlayer(session.players, session.stats.playerMentions);

    return {
      cardsPlayed,
      totalCards: session.queue.length,
      players: session.players.length,
      mostMentioned,
      optionTotals: { ...session.stats.optionTotals },
      mode: MODES.find((item) => item.id === session.mode)?.label || session.mode,
      finished: Boolean(session.finished),
    };
  }

  return {
    MODES,
    INTENSITIES,
    createSession,
    submitChoice,
    advanceCard,
    validateCustomCard,
    getRoundSummary,
  };
});
