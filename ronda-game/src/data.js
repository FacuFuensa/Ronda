(function attachData(root, factory) {
  const data = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = data;
  }
  root.RondaData = data;
})(typeof globalThis !== "undefined" ? globalThis : window, function createData() {
  const BUILT_IN_CARDS_SEED = {
    value: 0,
    next() {
      this.value += 1;
      return String(this.value).padStart(3, "0");
    },
  };

  const DEFAULT_PLAYERS = [
    { id: "p-facu", name: "Facu", color: "#ff3d7f" },
    { id: "p-miri", name: "Miri", color: "#cbf352" },
    { id: "p-vachu", name: "Vachu", color: "#7c5cff" },
    { id: "p-tomi", name: "Tomi", color: "#28d4e8" },
  ];

  const DECKS = [
    { id: "previa", name: "Previa", accent: "#ff3d7f" },
    { id: "amigos", name: "Amigos", accent: "#cbf352" },
    { id: "pareja", name: "Pareja", accent: "#7c5cff" },
    { id: "viaje", name: "Viaje", accent: "#28d4e8" },
    { id: "random", name: "Random", accent: "#ffd45a" },
    { id: "custom", name: "Mi mazo", accent: "#ff8a3d" },
  ];

  const BUILT_IN_CARDS = [
    card("preferis", "previa", "suave", "Que preferís?", "Tener mate gratis de por vida", "Tener delivery gratis de por vida"),
    card("preferis", "previa", "suave", "Que preferís?", "No volver a llegar tarde", "Que nadie te clave el visto"),
    card("preferis", "previa", "picante", "Que preferís?", "Que se lea en voz alta tu último chat", "Que se publique tu última búsqueda"),
    card("preferis", "amigos", "suave", "Que preferís?", "Plan perfecto pero sin música", "Música perfecta pero sin comida"),
    card("preferis", "amigos", "picante", "Que preferís?", "Saber siempre cuándo te mienten", "Que nunca se den cuenta cuando mentís"),
    card("preferis", "random", "suave", "Que preferís?", "Hablar con animales por un día", "Entender todos los idiomas por una noche"),
    card("preferis", "random", "fuego", "Que preferís?", "Ganarte un viaje sin poder elegir destino", "Elegir destino pero viajar con tu ex"),
    card("preferis", "viaje", "suave", "Que preferís?", "Perder la valija", "Perder el cargador el primer día"),
    card("preferis", "pareja", "suave", "Que preferís?", "Cita sorpresa perfecta", "Plan simple pero con tu comida favorita"),

    prompt("yonunca", "previa", "suave", "Me hice el dormido para no saludar a alguien."),
    prompt("yonunca", "previa", "suave", "Dije 'ya salgo' estando todavía en casa."),
    prompt("yonunca", "previa", "picante", "Stalkeé a alguien y se me escapó un like."),
    prompt("yonunca", "amigos", "suave", "Me reí de un chiste que no entendí."),
    prompt("yonunca", "amigos", "picante", "Le eché la culpa a otro por algo que hice yo."),
    prompt("yonunca", "random", "suave", "Inventé una excusa absurda para cancelar un plan."),
    prompt("yonunca", "viaje", "suave", "Me perdí en una ciudad y fingí que estaba todo bajo control."),
    prompt("yonunca", "pareja", "picante", "Volví a mirar fotos viejas de alguien que ya fue."),

    prompt("probable", "previa", "suave", "llegue tarde hasta a su propio cumpleaños"),
    prompt("probable", "previa", "picante", "mande un audio de ocho minutos a las cuatro de la mañana"),
    prompt("probable", "amigos", "suave", "organice un plan y después no vaya"),
    prompt("probable", "amigos", "picante", "se haga famoso por un papelón"),
    prompt("probable", "random", "suave", "termine viviendo en otro país de golpe"),
    prompt("probable", "viaje", "suave", "se enamore en unas vacaciones de una semana"),
    prompt("probable", "pareja", "picante", "diga 'no me pasa nada' cuando le pasa todo"),

    card("debate", "previa", "suave", "La pizza con ananá es...", "Crimen", "Manjar"),
    card("debate", "previa", "suave", "El mate va...", "Amargo", "Dulce"),
    card("debate", "previa", "picante", "Llegar tarde es...", "Imperdonable", "Parte del encanto"),
    card("debate", "amigos", "suave", "El mejor plan es...", "Casa con comida", "Salir sin rumbo"),
    card("debate", "random", "suave", "La mejor comida es...", "Milanesa", "Empanada"),
    card("debate", "viaje", "suave", "En viaje hay que...", "Planificar todo", "Improvisar"),
    card("debate", "pareja", "picante", "Los celos son...", "Red flag", "Prueba de amor"),

    truth("previa", "suave", "Cuál fue tu peor papelón en una salida?"),
    truth("previa", "picante", "A quién de la mesa le escribirías a las 3 AM?"),
    dare("previa", "suave", "Hablá con acento inventado hasta tu próximo turno."),
    dare("previa", "picante", "Mandá un audio cantando un estribillo elegido por la mesa."),
    truth("amigos", "suave", "Qué secreto inocente te cuesta admitir?"),
    dare("amigos", "suave", "Elegí a alguien y hacé una imitación amable."),
    truth("random", "suave", "Qué cosa chiquita te da vergüenza admitir que te encanta?"),
    dare("random", "fuego", "Dejá que la mesa elija tu próxima foto de perfil por cinco minutos."),
    truth("viaje", "suave", "Cuál fue la peor decisión que tomaste viajando?"),
    dare("pareja", "picante", "Decí una virtud inesperada de alguien de la mesa."),
  ];

  function card(mode, deck, intensity, prompt, optionA, optionB) {
    return {
      id: `${mode}-${deck}-${BUILT_IN_CARDS_SEED.next()}`,
      mode,
      deck,
      intensity,
      prompt,
      optionA,
      optionB,
    };
  }

  function prompt(mode, deck, intensity, text) {
    return {
      id: `${mode}-${deck}-${BUILT_IN_CARDS_SEED.next()}`,
      mode,
      deck,
      intensity,
      prompt: text,
    };
  }

  function truth(deck, intensity, text) {
    return {
      id: `verdad-${deck}-${BUILT_IN_CARDS_SEED.next()}`,
      mode: "verdad",
      deck,
      intensity,
      kind: "truth",
      prompt: text,
    };
  }

  function dare(deck, intensity, text) {
    return {
      id: `reto-${deck}-${BUILT_IN_CARDS_SEED.next()}`,
      mode: "verdad",
      deck,
      intensity,
      kind: "dare",
      prompt: text,
    };
  }

  return {
    DEFAULT_PLAYERS,
    DECKS,
    BUILT_IN_CARDS,
  };
});
