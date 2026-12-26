// Cómo habla la persona: el vocabulario de los filtros, por idioma, y lo que se le pregunta a un texto.
// Los filtros no llevan palabras propias: añadir un idioma es añadir un bloque aquí, con sus casos en tests/scripts/corpus.test.js.
// Cada valor es un trozo de expresión regular. El vocabulario vive en el plugin y un proyecto no lo puede ampliar:
// un repositorio ajeno no decide qué cuenta como aprobación (security.md).
// Cada acción tiene dos familias. La corta son las formas con que la persona la pide ("sube", "súbelo"), no las de
// contarla ("subimos", "suben", "pushea eventos"). La larga (`Any`) añade las formas con que se niega ("no la subas")
// y con que la pregunta el asistente ("¿La subo?"). Ninguna es abierta: una palabra nueva aquí es una manera nueva
// de aprobar sin querer, así que solo entra con sus casos en el corpus.

// "Subes" también es subir un valor ("le subes el timeout"): solo cuenta con algo que se sube a un repositorio detrás,
// o sin nada detrás.
const UPLOADED = "todo|tod[oa]s|est[oae]s?|es[oae]s?|lo que|(?:la|las|el|los|mis?|tus?|sus?|est[oae]s?|es[oae]s?)\\s+(?:ramas?|cambios?|commits?|arreglos?|fix(?:es)?|pr|solicitud(?:es)?)";
const SUBES = `subes(?=\\s+(?:${UPLOADED})(?![\\wáéíóúüñ])|\\s*(?:[,.;:!?)]|$))`;

const LANGUAGES = {
  es: {
    // Lo que puede ir delante y detrás de un sí: "pues sí", "hazlo ahora", "sí, gracias", "sí todo".
    fillers: "pues|bueno|oye|venga|entonces|por favor|claro que",
    tails: "por favor|porfa|ya mismo|ahora|de una vez|pues|entonces|gracias|todo|tod[oa]s|ambos|ambas|l[oa]s (?:dos|tres|cuatro)|sigue|contin[uú]a",
    // Pocas a propósito. No entra "haz lo pendiente": habla de lo pendiente, no de la pregunta.
    yes:
      "s[ií] a (?:todo|tod[oa]s|ambos|ambas|l[oa]s (?:dos|tres|cuatro))|s[ií]|sip|vale|dale|de acuerdo|adelante(?: con todo)?|claro|perfecto|correcto|exacto|por supuesto|va|listo|" +
      "est[aá] bien|me parece bien|proced[ea]|apruebo|aprobado|confirmo|confirmado|autorizo|(?:hazl|h[aá]gal|term[ií]nal|apl[ií]cal)[oa]s?(?: todo)?|haz(?:lo)? todo",
    // Un sí de una sola letra vale solo, nunca dentro de una frase.
    alone: "s",
    // Un sí con freno no es un sí: "sí, pero espera", "vale, olvídalo", "vale, lo hago yo", "vale, nada".
    hold:
      "espera\\w*|esp[eé]rate|todav[ií]a no|a[uú]n no|mejor no|m[aá]s tarde|quiz[aá]s?|tal vez|no s[eé]|detente|d[eé]ja(?:lo|me)\\w*|dame|un (?:momento|segundo|rato)|" +
      "olv[ií]da\\w*|nada|ning[uú]n\\w*|basta|l[oa]s? hago yo|yo (?:l[oa]s? )?hago|me encargo yo|yo me encargo",
    // Una pregunta del asistente que empieza así propone esperar, y un sí a ella no aprueba nada: "¿Omito el push?".
    defer: "espero|esperamos|omito|omitimos|dejo|dejamos|aplazo|pospongo|salto",
    // Lo que convierte un sí en otra cosa: "sí, pero antes corrige el typo", "sí, mañana".
    but: "pero|antes|despu[eé]s|luego|ma[nñ]ana|si|aunque|primero|salvo que|a menos que",
    // Una pregunta que da a elegir no se contesta con un sí: "¿Hago el merge o termino el arreglo?". "En hooks o scripts" no da a elegir.
    either: "o (?:mejor|prefieres|primero|antes|no|\\w+o)",
    negationBefore: "no|nunca|jam[aá]s|ni|sin|tampoco|evita|evitar",
    negationAfter: "(?:todav[ií]a\\s+|a[uú]n\\s+|por ahora\\s+)?no",
    // Niegan la acción que llevan justo detrás: "cancela el push", "todo menos el push". No "menos el .env y súbelo" ni "al menos haz el commit".
    cancel: "cancela\\w*|deshaz\\w*|revierte|anula\\w*|(?<!al\\s|lo\\s)menos|salvo|excepto",
    // La acción que va justo detrás se nombra de pasada: "antes del commit", "al pushear", "acabo de subirla".
    aside: "(?:antes de(?:l)?|despu[eé]s de(?:l)?|luego de(?:l)?|tras|hasta|al|acab\\w+ de)(?:\\s+hacer)?(?:\\s+(?:el|la|los|las|un|una))?",
    // La acción es la condición, no lo que se pide: "si subes el timeout…". No vale para "si pasan las pruebas súbelo".
    condition: "(?:si|cuando|aunque)(?:\\s+(?:t[uú]|l[oa]s?|se|te|le))?",
    // La persona dice que la hace ella, justo antes o justo después de la acción: "yo subo la rama", "el push lo hago yo".
    mineBefore: "(?:yo|voy a)(?:\\s+(?:l[oa]s?|hago|har[eé]|hacer|me encargo de(?:l)?))?(?:\\s+(?:el|la|los|las))?",
    mineAfter: "(?:l[oa]s?\\s+)?(?:hago|har[eé]|subo|abro|fusiono|mergeo)\\s+yo|yo",
    // Una pregunta solo pide algo si alguna de sus cláusulas empieza así: "¿puedes subirlo?" sí, "¿ya lo subiste?" no.
    request: "puedes|podr[ií]as?|puede|quieres|por favor|me (?:l[oa]s? )?haces|hacemos",
    // Con solo estas palabras y acciones, una cláusula es una lista: "no hagas commit, push ni merge".
    connectors: "el|la|los|las|un|una|y|e|o|u|ni|de|del|al|tampoco",
    commit: "commit(?:s|ea|eas|ear|earl[oa]s?|[eé]al[oa]s?)?|comit(?:ea|eas|ear|[eé]al[oa]s?)",
    // Quien pide subir pide el commit: sin él no hay nada que subir. "Subo" no entra: lo dice quien sube.
    commitWith: `push|sube|subir|s[uú]bel[oa]s?|${SUBES}`,
    push: `push|push[eé]al[oa]s?|sube|subo|subir|s[uú]bel[oa]s?|${SUBES}`,
    pr: "solicitud(?:es)?",
    merge: "merge(?:s|a|as|ar|arl[oa]s?|al[oa]s?)?|merg[eé]al[oa]s?|fusi[oó]n(?:a|as|ar|arl[oa]s?|al[oa]s?|o|amos|emos)",
    commitAny: "commit(?:s|eo|ea|eas|eamos|ear|earl[oa]s?|[eé]al[oa]s?|ees)?|comite(?:o|a|as|ar|es)",
    pushAny: "push(?:eo|ea|eas|eamos|ear|earl[oa]s?|[eé]al[oa]s?|ees)?|sub(?:o|e|es|ir|irl[oa]s?|as)|s[uú]b[eéaá]l[oa]s?",
    prAny: "solicitud(?:es)?",
    mergeAny: "merge(?:s|o|a|as|amos|ar|arl[oa]s?|al[oa]s?|es)?|merg[eé]al[oa]s?|fusi[oó]n(?:o|a|as|amos|ar|arl[oa]s?|[aá]l[oa]s?|e|es|emos)",
  },
  en: {
    fillers: "well|so|oh|hey|please",
    tails: "please|please do|now|then|thanks|thank you|all|everything|both|all (?:two|three|four|of them)|go on|continue",
    yes:
      "yes|yeah|yep|yup|ok(?:ay|ey)?|sure|fine|alright|all right|perfect|great|go(?: ahead| for it)?|proceed|approved?|confirmed|agreed|sounds good|lgtm|" +
      "do it(?: all)?|ship it|let'?s (?:do it|go)",
    alone: "y",
    hold:
      "wait\\w*|hold on|hold off|not yet|later|tomorrow|maybe|not sure|stop|once|let me|give me|a (?:moment|minute|sec\\w*)|" +
      "forget\\w*|never ?mind|nothing|none|neither|nope|nah|i'?ll (?:do|handle) (?:it|that|them)",
    defer: "(?:should|shall|do|can|may) (?:i|we) (?:wait|hold off|skip|postpone|defer|put off)|wait|skip",
    but: "but|before|after|later|tomorrow|if|unless|although|first|whatever",
    either: "or (?:should|shall|do you|would you|rather|not|first|wait|i)",
    negationBefore: "not|never|without|cannot|don'?t|didn'?t|doesn'?t|won'?t|can'?t|shouldn'?t|wouldn'?t|isn'?t|aren'?t|haven'?t",
    negationAfter: "not",
    cancel: "cancel\\w*|undo|revert|abort|except|but not",
    aside: "(?:before|after|until)(?:\\s+(?:doing|making))?(?:\\s+(?:the|a|an))?",
    condition: "(?:if|when|although)(?:\\s+(?:you|we|i|they))?",
    mineBefore: "(?:i'?ll|i will|i'?m going to|i am going to|let me|i can|i'?d rather)(?:\\s+(?:do|handle|make))?(?:\\s+(?:the|a|that))?",
    mineAfter: "(?:(?:it|that|them)\\s+)?myself",
    request: "can you|could you|will you|would you|please|shall we|let'?s",
    connectors: "the|a|an|and|or|nor|of",
    commit: "commits?",
    commitWith: "push",
    push: "push",
    pr: "pull[- ]requests?|pr",
    merge: "merges?",
    commitAny: "commits?",
    pushAny: "push",
    prAny: "pull[- ]requests?|pr",
    mergeAny: "merges?",
  },
};

const LETTER = "[\\wáéíóúüñ]";
// Lo mismo en todos los idiomas a la vez: un mensaje puede mezclarlos.
const all = (key) =>
  Object.values(LANGUAGES)
    .map((language) => language[key])
    .join("|");
// Una familia de palabras como palabras enteras, también con tilde.
const family = (body) => new RegExp(`(?<!${LETTER})(?:${body})(?!${LETTER})`, "i");
// Lo que se mira de un mensaje. Las tildes y los apóstrofos pueden llegar escritos de otra forma; un pulgar abajo es un
// no y el resto de los emojis no dice nada; los espacios de más se juntan, y de un mensaje enorme (un registro pegado)
// solo cuentan el principio y el final. Así el filtro nunca se queda sin tiempo, y un filtro sin tiempo deja pasar.
const LIMIT = 4000;
// De un mensaje enorme se queda con el principio y el final, cortando entre palabras: media palabra podría parecer otra
// ("pushback" → "push").
const ends = (said, size) => (said.length > 2 * size ? `${said.slice(0, size).replace(/\S*$/, "")}\n${said.slice(-size).replace(/^\S*/, "")}` : said);
function clean(text) {
  // Primero el recorte, para no recorrer un megabyte; después de limpiar puede hacer falta otro.
  const said = ends(String(text || ""), 2 * LIMIT)
    .normalize("NFC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\u{1F44E}/gu, " no ")
    .replace(/\p{Extended_Pictographic}|\p{Emoji_Modifier}|\uFE0F|\u200D/gu, " ")
    .replace(/(^|\s)[:;=]-?[)(DPp](?=\s|$)/g, "$1")
    .replace(/[^\S\n]+/g, " ")
    .replace(/\n\s*\n\s*/g, "\n\n");
  return ends(said, LIMIT);
}

const ACTIONS = ["commit", "push", "pr", "merge"];
const any = (action) => all(`${action}Any`);
// Con qué la pide la persona. Ninguna acción se deduce de otra, salvo el commit de quien pide subir.
const ASKED = Object.fromEntries(ACTIONS.map((action) => [action, family(action === "commit" ? `${all("commit")}|${all("commitWith")}` : all(action))]));
// Sus formas largas: con qué se niega ("menos el push" no niega el commit) y con qué la pregunta el asistente.
const OWN = Object.fromEntries(ACTIONS.map((action) => [action, family(any(action))]));
const ASKING = { ...OWN, commit: family(`${any("commit")}|${all("commitWith")}`) };
const EVERY = ACTIONS.map(any).join("|");
const ANY_ACTION = family(EVERY);

const ONLY_FILLERS = new RegExp(`^\\s*(?:${all("fillers")})(?:\\s+(?:${all("fillers")}))*\\s*$`, "i");
const ONLY_TAILS = new RegExp(`^\\s*(?:${all("tails")})(?:\\s+(?:${all("tails")}))*\\s*$`, "i");
// Un sí limpio: la cláusula entera es una manera de decir que sí, o varias seguidas ("sí hazlo todo", "ok go ahead").
const ONLY_YES = new RegExp(`^\\s*(?:(?:${all("fillers")})\\s+)*(?:${all("yes")})(?:\\s+(?:${all("yes")}))*(?:\\s+(?:${all("tails")}))*\\s*$`, "i");
const ALONE = new RegExp(`^\\s*(?:${all("alone")})\\s*$`, "i");
const HOLD = family(all("hold"));
const BUT = family(all("but"));
const EITHER = family(all("either"));
const DEFER = new RegExp(`^[\\s¿]*(?:${all("defer")})(?!${LETTER})`, "i");
const NEGATION_BEFORE = family(all("negationBefore"));
const NEGATION_AFTER = new RegExp(`^\\s*(?:${all("negationAfter")})(?!${LETTER})`, "i");
// "el push, no" y "push: no", pero no "haz el commit, no el push".
const NEGATION_APART = new RegExp(`^\\s*[,:]\\s*(?:${all("negationAfter")})(?!${LETTER})\\s*(?:[.;!,\\n]|$)`, "i");
const CANCEL = new RegExp(`(?<!${LETTER})(?:${all("cancel")})(?:\\s+(?:${all("connectors")}))*\\s*$`, "i");
const ASIDE = new RegExp(`(?<!${LETTER})(?:${all("aside")})\\s*$`, "i");
const CONDITION = new RegExp(`(?<!${LETTER})(?:${all("condition")})\\s*$`, "i");
const MINE_BEFORE = new RegExp(`(?<!${LETTER})(?:${all("mineBefore")})\\s*$`, "i");
const MINE_AFTER = new RegExp(`^\\s*(?:${all("mineAfter")})(?!${LETTER})`, "i");
const REQUEST = new RegExp(`^[\\s¿]*(?:(?:${all("fillers")})[\\s,]+)*(?:${all("request")})(?!${LETTER})`, "i");
const LIST = new RegExp(`^(?:\\s*(?:${all("connectors")}|${EVERY})(?!${LETTER}))+\\s*$`, "i");
// El final de una frase. El punto de "0.1.12" no lo es.
const SENTENCE_END = /[!?\n]|\.(?=\s|$)/g;
// Un mensaje no nombra una acción cien veces: a partir de aquí no se mira más, y lo no mirado no aprueba.
const MAX_MENTIONS = 60;

// ¿La persona dice que sí? El sí es la primera cláusula entera, sin pregunta ni freno, y lo que sigue no lo deshace con
// un "pero", una condición o una negación: "sí, escríbelas" vale; "vale la pena?", "sí, pero antes corrige el typo" y
// "por supuesto que no", no. Negar una acción ("sí, pero no hagas push") no deshace el sí a las demás: lo decide ella.
function agrees(text) {
  const said = clean(text);
  if (/[?¿]/.test(said) || HOLD.test(said)) return false;
  if (ALONE.test(said)) return true;
  const clauses = said.split(/[,.!;:\n]+|\s+[-\u2013\u2014]\s+/).filter((clause) => clause.trim());
  while (clauses.length > 1 && ONLY_FILLERS.test(clauses[0])) clauses.shift();
  if (!clauses.length || !ONLY_YES.test(clauses[0])) return false;
  return clauses.slice(1).every((clause) => ONLY_YES.test(clause) || ONLY_TAILS.test(clause) || mentions(clause, ANY_ACTION) === false || !(BUT.test(clause) || NEGATION_BEFORE.test(clause)));
}

// Qué dice un texto de una familia de palabras: true si la pide, false si la nombra para negarla ("no hagas commit",
// "sin push", "el commit no", "cancela el push", "el push lo hago yo") y null si no la nombra, o solo de pasada
// ("antes del commit", "si subes el timeout…"). La negación se mira dentro de la misma cláusula y se hereda en una
// lista ("no hagas commit, push ni merge"). En el mensaje de la persona, una pregunta solo cuenta si alguna de sus
// cláusulas empieza pidiendo ("perfecto, ¿puedes subirlo?"); en la del asistente (`asking`), la pregunta es lo que se aprueba.
function mentions(text, wanted, asking = false) {
  const source = clean(text);
  const found = new RegExp(wanted.source, wanted.flags.replace("g", "") + "g");
  let named = null;
  let seen = 0;
  for (const match of source.matchAll(found)) {
    if (++seen > MAX_MENTIONS) break;
    const end = match.index + match[0].length;
    const after = source.slice(end);
    let sentenceStart = 0;
    for (const stop of source.slice(0, match.index).matchAll(SENTENCE_END)) sentenceStart = stop.index + 1;
    const sentenceEnd = after.search(SENTENCE_END);
    const sentence = source.slice(sentenceStart, sentenceEnd < 0 ? source.length : end + sentenceEnd + 1);
    const lead = source.slice(sentenceStart, match.index);
    if (!asking) {
      // Con "¿", la pregunta es lo que va desde él; sin él, la frase entera que acaba en "?".
      const open = lead.lastIndexOf("¿");
      const inQuestion = sentence.includes("¿") ? open >= 0 && !lead.slice(open).includes("?") : sentence.trimEnd().endsWith("?");
      if (inQuestion && !(open >= 0 ? lead.slice(open) : lead).split(/[;,:]/).some((clause) => REQUEST.test(clause))) continue;
    }

    // Las cláusulas de la frase hasta la palabra: en una lista, la negación viene de la acción negada antes.
    const clauses = lead.split(/[;,]/);
    const own = clauses.pop();
    const rest = after.split(/[.;!?,\n]/)[0];
    // Nombrarla de pasada o como condición no es pedirla ni negarla.
    if (ASIDE.test(own) || CONDITION.test(own)) continue;
    let inherited = false;
    for (const clause of clauses) inherited = (NEGATION_BEFORE.test(clause) && ANY_ACTION.test(clause)) || (inherited && LIST.test(clause));
    const negated =
      NEGATION_BEFORE.test(own) ||
      CANCEL.test(own) ||
      (inherited && LIST.test(own + match[0] + rest)) ||
      NEGATION_AFTER.test(rest) ||
      NEGATION_APART.test(after) ||
      (!asking && (MINE_BEFORE.test(own) || MINE_AFTER.test(rest)));
    if (!negated) return true;
    named = false;
  }
  return named;
}

// La pregunta con la que termina un mensaje del asistente: un sí de la persona contesta a esa, no a todo lo anterior.
// Tiene que ser lo último del mensaje: una pregunta citada o dentro de un bloque de código no lo es.
function question(text) {
  const message = clean(text).replace(/[\s*_]+$/, "");
  if (!message.endsWith("?")) return "";
  const body = message.slice(0, -1);
  const open = body.lastIndexOf("¿");
  if (open >= 0 && !body.slice(open).includes("?")) return message.slice(open + 1);
  let start = 0;
  for (const stop of body.matchAll(/[.!?](?=\s)|\n\s*\n/g)) start = stop.index + stop[0].length;
  return message.slice(start);
}

// ¿Aprobó la persona esta acción? Lo que dice de ella manda: si la pide, sí; si la niega, no. Si pide otra por su
// nombre, el sí vale solo para esa ("vale, solo el commit"). Si no nombra ninguna, vale un sí a la pregunta del
// asistente que la nombraba, salvo que esa pregunta proponga esperar o dé a elegir entre dos cosas.
function approves(action, prompt, previous = "") {
  if (mentions(prompt, ASKED[action]) === true) return true;
  if (mentions(prompt, OWN[action]) === false) return false;
  if (ACTIONS.some((other) => mentions(prompt, ASKED[other]) === true)) return false;
  const asked = question(previous);
  return agrees(prompt) && !DEFER.test(asked) && !EITHER.test(asked) && mentions(asked, ASKING[action], true) === true;
}

module.exports = { LANGUAGES, agrees, mentions, question, approves };
