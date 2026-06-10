(function startRondaApp() {
  const app = document.getElementById("app");
  const game = window.RondaGame;
  const data = window.RondaData;
  const storage = {
    players: "ronda.players.v1",
    cards: "ronda.customCards.v1",
  };

  const modeCopy = {
    preferis: {
      title: "Qué preferís",
      display: "¿Qué preferís?",
      icon: "A/B",
      desc: "Elegí una opción y bancá la postura.",
      mark: "?",
    },
    yonunca: {
      title: "Yo nunca",
      display: "Yo nunca",
      icon: "YO",
      desc: "El clásico para confesar sin ponerse solemnes.",
      mark: "YO",
    },
    probable: {
      title: "Quién es",
      display: "Quién es más probable",
      icon: "Q",
      desc: "La mesa apunta y después se defiende.",
      mark: "@",
    },
    debate: {
      title: "Debate",
      display: "Debate",
      icon: "VS",
      desc: "Team A contra Team B, sin tibios.",
      mark: "VS",
    },
    verdad: {
      title: "Verdad o reto",
      display: "Verdad o reto",
      icon: "V/R",
      desc: "Turnos rápidos, verdades y desafíos.",
      mark: "!",
    },
  };

  const state = {
    view: "home",
    mode: "preferis",
    deck: "previa",
    intensity: "suave",
    roundLength: 8,
    players: loadJson(storage.players, data.DEFAULT_PLAYERS),
    customCards: loadJson(storage.cards, []),
    session: null,
    truthTurn: 0,
    notice: "",
    formMode: "preferis",
    formKind: "truth",
  };

  app.addEventListener("click", onClick);
  app.addEventListener("submit", onSubmit);
  app.addEventListener("input", onInput);
  render();

  function loadJson(key, fallback) {
    try {
      const stored = window.localStorage.getItem(key);
      return stored ? JSON.parse(stored) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      state.notice = "No se pudo guardar en este navegador.";
    }
  }

  function allCards() {
    return data.BUILT_IN_CARDS.concat(state.customCards);
  }

  function render() {
    app.innerHTML = shell(renderView());
  }

  function shell(content) {
    return `
      <div class="shell">
        <header class="topline">
          <button class="brand" data-action="go" data-view="home" aria-label="Ir al inicio">
            <span class="brand-mark">R</span>
            <span class="brand-name">RONDA</span>
          </button>
          <div class="top-actions">
            <button class="button secondary" data-action="go" data-view="decks">Mazos</button>
            <button class="button secondary" data-action="go" data-view="create">Crear</button>
            ${state.session && !state.session.finished ? '<button class="button cyan" data-action="go" data-view="play">Mesa</button>' : ""}
          </div>
        </header>
        ${content}
      </div>
    `;
  }

  function renderView() {
    if (state.view === "setup") return renderSetup();
    if (state.view === "play") return renderPlay();
    if (state.view === "create") return renderCreate();
    if (state.view === "decks") return renderDecks();
    if (state.view === "results") return renderResults();
    return renderHome();
  }

  function renderNotice() {
    if (!state.notice) return "";
    return `<div class="notice">${escapeHtml(state.notice)}</div>`;
  }

  function renderHome() {
    return `
      <main class="view hero">
        <section class="hero-copy">
          <div class="eyebrow">Juego social de cartas</div>
          <h1 class="headline">RON<span class="accent">DA</span></h1>
          <p class="lead">Un celular en la mesa, cartas rápidas y amigos con ganas de discutir pavadas importantes.</p>
          ${renderNotice()}
          <div class="actions">
            <button class="button pink" data-action="go" data-view="setup"><strong>Jugar ahora</strong></button>
            <button class="button secondary" data-action="quick-start">Partida rápida</button>
          </div>
          <div class="mode-strip">
            ${game.MODES.map((mode) => renderModeTile(mode.id, "select-mode")).join("")}
          </div>
        </section>
        <section class="hero-art" aria-hidden="true">
          <img src="assets/table-ronda.svg" alt="">
        </section>
      </main>
    `;
  }

  function renderModeTile(modeId, action) {
    const copy = modeCopy[modeId];
    return `
      <button class="mode-tile ${state.mode === modeId ? "is-selected" : ""}" data-action="${action}" data-mode="${modeId}">
        <span class="mode-icon">${copy.icon}</span>
        <span>
          <span class="mode-title">${copy.title}</span>
          <span class="mode-desc">${copy.desc}</span>
        </span>
      </button>
    `;
  }

  function renderSetup() {
    return `
      <main class="view grid-page">
        <aside class="side-rail">
          <div>
            <div class="eyebrow">Nueva mesa</div>
            <h1 class="section-title">${modeCopy[state.mode].display}</h1>
            <p class="section-subtitle">${modeCopy[state.mode].desc}</p>
          </div>
          <button class="button pink" data-action="start-session"><strong>Empezar ronda</strong></button>
          <button class="button secondary" data-action="go" data-view="home">Volver</button>
        </aside>
        <section>
          ${renderNotice()}
          <div class="panel">
            <span class="control-label">Modo</span>
            <div class="mode-strip">
              ${game.MODES.map((mode) => renderModeTile(mode.id, "set-mode")).join("")}
            </div>
          </div>
          <div class="panel">
            <span class="control-label">Mazo</span>
            <div class="chip-grid">
              ${data.DECKS.map((deck) => `
                <button class="chip ${state.deck === deck.id ? "is-selected" : ""}" data-action="set-deck" data-deck="${deck.id}">
                  ${escapeHtml(deck.name)} · ${countDeckCards(deck.id)}
                </button>
              `).join("")}
            </div>
          </div>
          <div class="panel">
            <span class="control-label">Intensidad</span>
            <div class="chip-grid">
              ${["suave", "picante", "fuego"].map((level) => `
                <button class="chip ${state.intensity === level ? "is-selected" : ""}" data-action="set-intensity" data-intensity="${level}">
                  ${labelIntensity(level)}
                </button>
              `).join("")}
            </div>
          </div>
          <div class="panel">
            <span class="control-label">Jugadores</span>
            <div class="player-list">
              ${state.players.map((player) => renderPlayerRow(player)).join("")}
            </div>
            <form class="input-row" data-form="add-player">
              <label class="sr-only" for="new-player">Sumar jugador</label>
              <input id="new-player" name="name" maxlength="18" placeholder="Nuevo jugador">
              <button class="button cyan" type="submit">Sumar</button>
            </form>
          </div>
          <div class="panel">
            <span class="control-label">Cartas por ronda</span>
            <div class="round-stepper">
              <button data-action="round-minus" aria-label="Menos cartas">-</button>
              <span>${state.roundLength}</span>
              <button data-action="round-plus" aria-label="Más cartas">+</button>
            </div>
          </div>
        </section>
      </main>
    `;
  }

  function renderPlayerRow(player) {
    return `
      <div class="player-row">
        <span class="avatar" style="background:${escapeAttribute(player.color)}">${escapeHtml(initials(player.name))}</span>
        <span class="player-name">${escapeHtml(player.name)}</span>
        <button class="icon-button" title="Quitar jugador" data-action="remove-player" data-player="${escapeAttribute(player.id)}">×</button>
      </div>
    `;
  }

  function renderPlay() {
    const session = state.session;
    if (!session || session.finished || !session.currentCard) {
      state.view = session?.finished ? "results" : "setup";
      return renderView();
    }

    const copy = modeCopy[session.mode];
    const progress = session.progress.total ? Math.round((session.progress.current / session.progress.total) * 100) : 0;

    return `
      <main class="view play-layout">
        <section class="game-card" data-mark="${escapeAttribute(copy.mark)}">
          <div class="card-meta">
            <span>${copy.display}</span>
            <span>${session.progress.current}/${session.progress.total}</span>
          </div>
          ${renderPrompt(session.currentCard)}
          <div class="progress-rail" aria-hidden="true">
            <div class="progress-line"><div class="progress-fill" style="--progress:${progress}%"></div></div>
          </div>
        </section>
        <aside class="vote-panel">
          ${renderVotePanel(session)}
        </aside>
      </main>
    `;
  }

  function renderPrompt(card) {
    if (card.mode === "preferis") {
      return `<h1 class="prompt">¿Qué preferís?</h1>`;
    }
    if (card.mode === "debate") {
      return `<h1 class="prompt">${escapeHtml(card.prompt)}</h1>`;
    }
    if (card.mode === "probable") {
      return `<h1 class="prompt">¿Quién es más probable que <span>${escapeHtml(card.prompt)}</span>?</h1>`;
    }
    if (card.mode === "verdad") {
      const label = card.kind === "dare" ? "Reto" : "Verdad";
      return `<h1 class="prompt"><span>${label}.</span> ${escapeHtml(card.prompt)}</h1>`;
    }
    return `<h1 class="prompt"><span>Yo nunca...</span> ${escapeHtml(card.prompt)}</h1>`;
  }

  function renderVotePanel(session) {
    if (session.currentVote.revealed) {
      return renderReveal(session);
    }

    if (session.mode === "verdad") {
      const player = session.players[state.truthTurn % session.players.length];
      return `
        ${renderTurn(player, "Turno")}
        <div class="choice-stack">
          <button class="choice-button" data-action="truth-result" data-result="done"><b>✓</b>Cumplido</button>
          <button class="choice-button" data-action="truth-result" data-result="skipped"><b>×</b>Paso</button>
        </div>
      `;
    }

    const pending = nextPendingPlayer(session);
    if (!pending) return renderReveal(session);

    if (session.mode === "probable") {
      return `
        ${renderTurn(pending, "Vota")}
        <div class="choice-stack">
          ${session.players.map((player) => `
            <button class="target-button" data-action="vote-player" data-player="${escapeAttribute(pending.id)}" data-target="${escapeAttribute(player.id)}">
              <span class="avatar" style="background:${escapeAttribute(player.color)}">${escapeHtml(initials(player.name))}</span>
              ${escapeHtml(player.name)}
            </button>
          `).join("")}
        </div>
      `;
    }

    return `
      ${renderTurn(pending, "Vota")}
      <div class="choice-stack">
        ${renderChoiceButton("A", session.currentCard.optionA || "Lo hice")}
        ${renderChoiceButton("B", session.currentCard.optionB || (session.mode === "yonunca" ? "No me pasó" : "Opción B"))}
      </div>
    `;
  }

  function renderTurn(player, label) {
    return `
      <div class="turn">
        <span class="avatar" style="background:${escapeAttribute(player.color)}">${escapeHtml(initials(player.name))}</span>
        <span class="turn-copy"><small>${label}</small><strong>${escapeHtml(player.name)}</strong></span>
      </div>
    `;
  }

  function renderChoiceButton(choice, text) {
    return `
      <button class="choice-button" data-action="vote-choice" data-choice="${choice}">
        <b>${choice}</b>
        <span>${escapeHtml(text)}</span>
      </button>
    `;
  }

  function renderReveal(session) {
    if (session.mode === "probable") {
      const rows = session.players
        .map((player) => ({ player, count: session.currentVote.counts[player.id] || 0 }))
        .sort((a, b) => b.count - a.count);
      const total = Math.max(1, Object.values(session.currentVote.counts).reduce((sum, count) => sum + count, 0));
      return `
        <div class="eyebrow">Resultado</div>
        <div class="result-list">
          ${rows.map(({ player, count }) => `
            <div class="result-row" style="--pct:${Math.round((count / total) * 100)}%">
              <span class="result-fill"></span>
              <span class="result-content"><span>${escapeHtml(player.name)}</span><span>${count}</span></span>
            </div>
          `).join("")}
        </div>
        ${renderNextControls()}
      `;
    }

    if (session.mode === "verdad") {
      const result = Object.values(session.currentVote.choices)[0]?.result === "skipped" ? "Pasó" : "Cumplido";
      return `
        <div class="eyebrow">Turno cerrado</div>
        <h2 class="section-title">${result}</h2>
        ${renderNextControls()}
      `;
    }

    const labels = session.mode === "yonunca"
      ? { SI: "Lo hice", NO: "No me pasó" }
      : { A: session.currentCard.optionA, B: session.currentCard.optionB };
    const counts = session.currentVote.counts;
    const percentages = session.currentVote.percentages;
    const keys = session.mode === "yonunca" ? ["SI", "NO"] : ["A", "B"];

    return `
      <div class="eyebrow">Votación cerrada</div>
      <div class="result-list">
        ${keys.map((key) => `
          <div class="result-row" style="--pct:${percentages[key] || 0}%">
            <span class="result-fill"></span>
            <span class="result-content">
              <span>${escapeHtml(labels[key] || key)}</span>
              <span>${percentages[key] || 0}% · ${counts[key] || 0}</span>
            </span>
          </div>
        `).join("")}
      </div>
      ${renderNextControls()}
    `;
  }

  function renderNextControls() {
    return `
      <div class="play-actions">
        <button class="button" data-action="next-card"><strong>Siguiente</strong></button>
        <button class="button secondary" data-action="finish-round">Terminar ronda</button>
      </div>
    `;
  }

  function renderCreate() {
    const mode = state.formMode;
    const needsOptions = mode === "preferis" || mode === "debate";
    return `
      <main class="view grid-page">
        <aside class="side-rail">
          <div>
            <div class="eyebrow">Carta nueva</div>
            <h1 class="section-title">Crear carta</h1>
            <p class="section-subtitle">Se guarda en este navegador y aparece en tus rondas.</p>
          </div>
          <button class="button secondary" data-action="go" data-view="decks">Ver mazos</button>
        </aside>
        <section>
          ${renderNotice()}
          <form class="create-form" data-form="create-card">
            <div>
              <span class="control-label">Tipo</span>
              <div class="chip-grid">
                ${game.MODES.map((item) => `
                  <button type="button" class="chip ${mode === item.id ? "is-selected" : ""}" data-action="set-form-mode" data-mode="${item.id}">
                    ${modeCopy[item.id].display}
                  </button>
                `).join("")}
              </div>
            </div>
            <label>
              <span class="control-label">Consigna</span>
              <textarea name="prompt" maxlength="180" placeholder="${placeholderFor(mode)}" required></textarea>
            </label>
            ${needsOptions ? `
              <div class="field-grid">
                <label>
                  <span class="control-label">Opción A</span>
                  <input name="optionA" maxlength="70" required>
                </label>
                <label>
                  <span class="control-label">Opción B</span>
                  <input name="optionB" maxlength="70" required>
                </label>
              </div>
            ` : ""}
            ${mode === "verdad" ? `
              <div>
                <span class="control-label">Clase</span>
                <div class="chip-grid">
                  <button type="button" class="chip ${state.formKind === "truth" ? "is-selected" : ""}" data-action="set-form-kind" data-kind="truth">Verdad</button>
                  <button type="button" class="chip ${state.formKind === "dare" ? "is-selected" : ""}" data-action="set-form-kind" data-kind="dare">Reto</button>
                </div>
              </div>
            ` : ""}
            <div class="field-grid">
              <label>
                <span class="control-label">Mazo</span>
                <select name="deck">
                  ${data.DECKS.map((deck) => `<option value="${deck.id}" ${deck.id === "custom" ? "selected" : ""}>${escapeHtml(deck.name)}</option>`).join("")}
                </select>
              </label>
              <label>
                <span class="control-label">Intensidad</span>
                <select name="intensity">
                  <option value="suave">Suave</option>
                  <option value="picante">Picante</option>
                  <option value="fuego">Fuego</option>
                </select>
              </label>
            </div>
            <div class="form-actions">
              <button class="button pink" type="submit"><strong>Guardar carta</strong></button>
              <button class="button secondary" type="button" data-action="go" data-view="setup">Jugar</button>
            </div>
          </form>
        </section>
      </main>
    `;
  }

  function renderDecks() {
    return `
      <main class="view grid-page">
        <aside class="side-rail">
          <div>
            <div class="eyebrow">Biblioteca</div>
            <h1 class="section-title">Mazos</h1>
            <p class="section-subtitle">${state.customCards.length} cartas creadas en este navegador.</p>
          </div>
          <button class="button pink" data-action="go" data-view="create"><strong>Crear carta</strong></button>
          <button class="button secondary" data-action="reset-custom">Borrar cartas propias</button>
        </aside>
        <section class="deck-list">
          ${renderNotice()}
          ${data.DECKS.map((deck) => `
            <div class="deck-row">
              <span class="deck-cover" style="background:${escapeAttribute(deck.accent)}">${escapeHtml(deck.name.slice(0, 2).toUpperCase())}</span>
              <span>
                <span class="deck-name">${escapeHtml(deck.name)}</span>
                <span class="deck-count">${countDeckCards(deck.id)} cartas disponibles</span>
              </span>
              <button class="button secondary" data-action="deck-play" data-deck="${deck.id}">Jugar</button>
            </div>
          `).join("")}
        </section>
      </main>
    `;
  }

  function renderResults() {
    const session = state.session;
    const summary = session ? game.getRoundSummary(session) : null;
    const mostMentioned = summary?.mostMentioned?.name || "Mesa pareja";
    return `
      <main class="view grid-page">
        <aside class="side-rail">
          <div>
            <div class="eyebrow">Fin de ronda</div>
            <h1 class="section-title">Buena ronda</h1>
            <p class="section-subtitle">Queda guardada la configuración para volver a jugar rápido.</p>
          </div>
          <button class="button pink" data-action="restart-session"><strong>Jugar de nuevo</strong></button>
          <button class="button secondary" data-action="go" data-view="setup">Cambiar mesa</button>
        </aside>
        <section class="results-grid">
          <div class="result-row big">
            <span class="deck-cover">#</span>
            <span><span class="result-value">${summary?.cardsPlayed || 0}</span><span class="result-label">cartas jugadas</span></span>
          </div>
          <div class="result-row big">
            <span class="deck-cover" style="background:var(--pink)">M</span>
            <span><span class="result-value">${escapeHtml(mostMentioned)}</span><span class="result-label">más mencionado</span></span>
          </div>
          <div class="result-row big">
            <span class="deck-cover" style="background:var(--cyan)">P</span>
            <span><span class="result-value">${summary?.players || state.players.length}</span><span class="result-label">jugadores</span></span>
          </div>
          <button class="button cyan" data-action="share-results">Compartir resultado</button>
        </section>
      </main>
    `;
  }

  function onClick(event) {
    const trigger = event.target.closest("[data-action]");
    if (!trigger) return;

    const action = trigger.dataset.action;
    if (action === "go") return go(trigger.dataset.view);
    if (action === "select-mode") {
      state.mode = trigger.dataset.mode;
      return go("setup");
    }
    if (action === "set-mode") {
      state.mode = trigger.dataset.mode;
      return render();
    }
    if (action === "set-deck") {
      state.deck = trigger.dataset.deck;
      return render();
    }
    if (action === "set-intensity") {
      state.intensity = trigger.dataset.intensity;
      return render();
    }
    if (action === "round-minus") {
      state.roundLength = Math.max(3, state.roundLength - 1);
      return render();
    }
    if (action === "round-plus") {
      state.roundLength = Math.min(20, state.roundLength + 1);
      return render();
    }
    if (action === "remove-player") return removePlayer(trigger.dataset.player);
    if (action === "start-session") return startSession();
    if (action === "quick-start") return quickStart();
    if (action === "vote-choice") return voteChoice(trigger.dataset.choice);
    if (action === "vote-player") return votePlayer(trigger.dataset.player, trigger.dataset.target);
    if (action === "truth-result") return truthResult(trigger.dataset.result);
    if (action === "next-card") return nextCard();
    if (action === "finish-round") return finishRound();
    if (action === "set-form-mode") {
      state.formMode = trigger.dataset.mode;
      return render();
    }
    if (action === "set-form-kind") {
      state.formKind = trigger.dataset.kind;
      return render();
    }
    if (action === "deck-play") {
      state.deck = trigger.dataset.deck;
      return go("setup");
    }
    if (action === "reset-custom") return resetCustomCards();
    if (action === "restart-session") return restartSession();
    if (action === "share-results") return shareResults();
  }

  function onSubmit(event) {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    const name = form.dataset.form;
    if (!name) return;
    event.preventDefault();
    if (name === "add-player") addPlayer(form);
    if (name === "create-card") createCard(form);
  }

  function onInput(event) {
    if (event.target.matches("input, textarea")) {
      state.notice = "";
    }
  }

  function go(view) {
    state.view = view || "home";
    state.notice = "";
    render();
  }

  function addPlayer(form) {
    const formData = new FormData(form);
    const name = String(formData.get("name") || "").trim();
    if (!name) {
      state.notice = "Poné un nombre para sumar a la mesa.";
      return render();
    }
    if (state.players.length >= 10) {
      state.notice = "Hasta 10 jugadores para que la ronda no se haga eterna.";
      return render();
    }
    const player = {
      id: `p-${Date.now().toString(36)}`,
      name,
      color: playerColor(state.players.length),
    };
    state.players = state.players.concat(player);
    saveJson(storage.players, state.players);
    render();
  }

  function removePlayer(playerId) {
    if (state.players.length <= 1) {
      state.notice = "Dejá al menos un jugador en la mesa.";
      return render();
    }
    state.players = state.players.filter((player) => player.id !== playerId);
    saveJson(storage.players, state.players);
    render();
  }

  function startSession() {
    const session = game.createSession({
      cards: allCards(),
      mode: state.mode,
      deck: state.deck,
      intensity: state.intensity,
      players: state.players,
      roundLength: state.roundLength,
    });

    if (!session.queue.length) {
      state.notice = "No hay cartas para esa combinación. Probá otro mazo o intensidad.";
      return render();
    }

    state.session = session;
    state.truthTurn = 0;
    state.view = "play";
    state.notice = "";
    render();
  }

  function quickStart() {
    state.mode = "preferis";
    state.deck = "previa";
    state.intensity = "picante";
    state.roundLength = 8;
    startSession();
  }

  function voteChoice(choice) {
    const session = state.session;
    const player = nextPendingPlayer(session);
    if (!player) return render();
    const normalized = session.mode === "yonunca" ? (choice === "A" ? "SI" : "NO") : choice;
    state.session = game.submitChoice(session, { playerId: player.id, choice: normalized });
    render();
  }

  function votePlayer(playerId, targetPlayerId) {
    state.session = game.submitChoice(state.session, { playerId, targetPlayerId });
    render();
  }

  function truthResult(result) {
    const player = state.session.players[state.truthTurn % state.session.players.length];
    state.session = game.submitChoice(state.session, { playerId: player.id, result });
    render();
  }

  function nextCard() {
    const wasTruth = state.session.mode === "verdad";
    state.session = game.advanceCard(state.session);
    if (wasTruth) {
      state.truthTurn = (state.truthTurn + 1) % Math.max(1, state.players.length);
    }
    state.view = state.session.finished ? "results" : "play";
    render();
  }

  function finishRound() {
    if (state.session) {
      state.session = { ...state.session, finished: true };
    }
    state.view = "results";
    render();
  }

  function restartSession() {
    startSession();
  }

  function createCard(form) {
    const formData = new FormData(form);
    const draft = {
      mode: state.formMode,
      prompt: formData.get("prompt"),
      optionA: formData.get("optionA"),
      optionB: formData.get("optionB"),
      deck: formData.get("deck"),
      intensity: formData.get("intensity"),
      kind: state.formKind,
    };
    const result = game.validateCustomCard(draft);
    if (!result.ok) {
      state.notice = result.error;
      return render();
    }
    state.customCards = state.customCards.concat(result.card);
    saveJson(storage.cards, state.customCards);
    state.notice = "Carta guardada. Ya está disponible en la mesa.";
    form.reset();
    render();
  }

  function resetCustomCards() {
    state.customCards = [];
    saveJson(storage.cards, state.customCards);
    state.notice = "Cartas propias borradas de este navegador.";
    render();
  }

  async function shareResults() {
    const summary = state.session ? game.getRoundSummary(state.session) : null;
    const text = `RONDA: ${summary?.cardsPlayed || 0} cartas jugadas con ${summary?.players || state.players.length} jugadores.`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "RONDA", text });
      } catch {
        state.notice = "No se compartió el resultado.";
      }
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      state.notice = "Resultado copiado.";
    } else {
      state.notice = text;
    }
    render();
  }

  function nextPendingPlayer(session) {
    if (!session) return null;
    return session.players.find((player) => !session.currentVote.choices[player.id]) || null;
  }

  function countDeckCards(deckId) {
    return allCards().filter((card) => card.deck === deckId).length;
  }

  function placeholderFor(mode) {
    if (mode === "preferis") return "Ej: ¿Qué preferís?";
    if (mode === "debate") return "Ej: El mejor plan de sábado es...";
    if (mode === "probable") return "Ej: se mude sin avisar";
    if (mode === "verdad") return "Ej: ¿Cuál fue tu peor excusa?";
    return "Ej: Me fui de un grupo sin avisar.";
  }

  function labelIntensity(level) {
    return { suave: "Suave", picante: "Picante", fuego: "Fuego" }[level] || level;
  }

  function playerColor(index) {
    const colors = ["#ff3d7f", "#cbf352", "#7c5cff", "#28d4e8", "#ffd45a", "#ff8a3d"];
    return colors[index % colors.length];
  }

  function initials(name) {
    return String(name || "?").trim().slice(0, 2).toUpperCase();
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function escapeAttribute(value) {
    return escapeHtml(value).replace(/`/g, "&#096;");
  }
})();
