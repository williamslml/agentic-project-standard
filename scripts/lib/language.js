// Cómo habla la persona: el vocabulario de los filtros, por idioma, y lo que se le pregunta a un texto.
// Los filtros no llevan palabras propias: añadir un idioma es añadir un bloque aquí, con sus casos en tests/scripts/corpus.test.js.
// Cada valor es un trozo de expresión regular. El vocabulario vive en el plugin y un proyecto no lo puede ampliar:
// un repositorio ajeno no decide qué cuenta como aprobación (security.md).
// Cada acción tiene dos familias. La corta son las formas con que la persona la pide ("sube", "súbelo"), no las de
// contarla ("subimos", "suben", "pushea eventos"). La larga (`Any`) añade las formas con que se niega ("no la subas")
// y con que la pregunta el asistente ("¿La subo?"). Ninguna es abierta: una palabra nueva aquí es una manera nueva
// de aprobar sin querer, así que solo entra con sus casos en el corpus.

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

// "Subes" también es subir un valor ("le subes el timeout"): solo cuenta con algo que se sube a un repositorio detrás,
// o sin nada detrás.
const UPLOADED = "todo|tod[oa]s|est[oae]s?|es[oae]s?|lo que|(?:la|las|el|los|mis?|tus?|sus?|est[oae]s?|es[oae]s?)\\s+(?:ramas?|cambios?|commits?|arreglos?|fix(?:es)?|pr|solicitud(?:es)?)";
const SUBES = `subes(?=\\s+(?:${UPLOADED})(?![\\wáéíóúüñ])|\\s*(?:[,.;:!?)]|$))`;

const LANGUAGES = {
  es: {
    // Lo que puede ir delante y detrás de un sí: "pues sí", "hazlo ahora", "sí, gracias", "sí todo".
    fillers: "pues|bueno|oye|venga|entonces|por favor|claro que",
    tails: "por favor|porfa|ya mismo|ahora|de una vez|pues|entonces|gracias|todo|tod[oa]s|ambos|ambas|l[oa]s (?:dos|tres|cuatro)|sigue|contin[uú]a",
    // Las que acompañan al nombre de una acción sin decir nada de ella: "el merge, por favor". No "sigue", "pues" ni
    // "entonces": "el merge sigue pendiente" cuenta cómo está.
    polite: "por favor|porfa|ya mismo|ahora|de una vez|gracias|ambos|ambas",
    // Pocas a propósito. No entra "haz lo pendiente": habla de lo pendiente, no de la pregunta.
    yes:
      "s[ií] a (?:todo|tod[oa]s|ambos|ambas|l[oa]s (?:dos|tres|cuatro))|s[ií]|sip|vale|dale|de acuerdo|adelante(?: con todo)?|claro|perfecto|correcto|exacto|por supuesto|va|listo|" +
      "est[aá] bien|me parece bien|proced[ea]|apruebo|aprobado|confirmo|confirmado|autorizo|(?:hazl|h[aá]gal|term[ií]nal|apl[ií]cal)[oa]s?(?: todo)?|haz(?:lo)? todo",
    // Un sí de una sola letra vale solo, nunca dentro de una frase.
    alone: "s",
    // Un no que es todo el mensaje: "no, gracias". "No, quita oasdiff" pide otra cosa.
    no: "mejor no|todav[ií]a no|no por ahora|no lo (?:hagas|apliques)|no|nada|cancela(?:lo)?|d[eé]jalo",
    thanks: "gracias|por favor",
    // La pregunta que un no cierra: "¿Lo aplico?", no "¿Quieres cambiar algo antes de aplicarlo?".
    apply: "aplico|aplicamos",
    before: "antes",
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
    negationAfter: "(?:todav[ií]a\\s+|a[uú]n\\s+|por ahora\\s+)?no(?:\\s+(?:todav[ií]a|a[uú]n|por ahora))?|nunca|jam[aá]s",
    // Niegan la acción que llevan justo detrás: "cancela el push", "todo menos el push". No "menos el .env y súbelo" ni "al menos haz el commit".
    cancel: "cancela\\w*|deshaz\\w*|revierte|anula\\w*|(?<!al\\s|lo\\s)menos|salvo|excepto",
    // La acción que va justo detrás se nombra de pasada: "antes del commit", "al pushear", "acabo de subirla".
    aside: "(?:antes de(?:l| que)?|despu[eé]s de(?:l)?|luego de(?:l)?|tras|hasta|al|acab\\w+ de)(?:\\s+hacer)?(?:\\s+(?:el|la|los|las|un|una))?",
    // La acción es la condición, no lo que se pide: "si subes el timeout…". No vale para "si pasan las pruebas súbelo".
    condition: "(?:si|cuando|aunque)(?:\\s+(?:t[uú]|l[oa]s?|se|te|le))?",
    // La persona dice que la hace ella, justo antes o justo después de la acción: "yo subo la rama", "el push lo hago yo".
    mineBefore: "(?:yo|voy a)(?:\\s+(?:l[oa]s?|hago|har[eé]|hacer|me encargo de(?:l)?))?(?:\\s+(?:el|la|los|las))?",
    mineAfter: "(?:l[oa]s?\\s+)?(?:hago|har[eé]|subo|abro|fusiono|mergeo)\\s+yo|yo",
    // El nombre de la acción, cuando es parte de otra cosa, no la pide: "conflicto de merge", "commit hook".
    nouns: "commits?|push|merges?|solicitud(?:es)?",
    of: "de",
    // Con guion delante de la acción siguen siendo la acción: "force-push".
    modes: "force|squash",
    // También cuando se afirma algo de ella ("el commit está roto") en lugar de pedirla.
    compound: "hooks?|(?:est[aá]|estaba|qued[oó]|sali[oó]|fue) (?:rot[oa]|mal|fallando|fallid[oa])|falla|fall[oó]|rompe|rompi[oó]|devuelve|devolvi[oó]|da error|dio error",
    // Contar lo que hizo una acción pasada: "el push de ayer tumbó producción", "el último merge borró el archivo".
    past: "(?:de |del )?(?:ayer|anoche|anteayer|hoy|otro d[ií]a|la semana pasada)(?= [a-záéíóúñ]+[oó](?![a-záéíóúñ]))|(?:es|era|fue|sigue|tarda) (?:muy |tan |demasiado |bastante )?(?:lent|rar|larg|enorm|pesad|mal|much|tant)\\w*|(?:\\w+ ){0,2}?(?:tumb|borr|caus|provoc|elimin|bloque|dej)[oó](?![a-záéíóúñ])",
    // Una cantidad no es otra cosa: "un par de commits" los pide.
    quantity: "par|serie|mont[oó]n|pu[ñn]ado|grupo|conjunto",
    // Pedir que algo desaparezca no es pedirlo: "quita la firma de IA".
    // Con qué se pide añadir una dependencia por su nombre: "añade lodash".
    listed: "la|el|los|las|una?|también|tambi[eé]n|de|paquetes?|librer[ií]as?|dependencias?",
    joint: "y|e",
    adding: "a[ñn]ad\\w*|agreg\\w*|instal\\w*|inclu\\w*|us(?:a|e|as|ar|amos|emos|en)",
    // Evitar algo, sustituirlo o prohibirlo no es pedirlo: "en vez de force push haz push normal".
    avoid: "evit\\w*|dej\\w* de|par\\w* de|desactiv\\w*|deshabilit\\w*|en vez de|en lugar de|nada de|bloque\\w*|proh[ií]b\\w*|document\\w*|cada",
    forbidden: "(?:est[aá]|queda) prohibid[oa]|no hace falta|no",
    // Preguntarse por una acción no es pedirla: "revisa por qué el push tarda", "tengo dudas sobre el push".
    // Con artículo delante, el nombre de una acción habla de ella; la pide si va sola o si un verbo de estos la pide.
    article: "(?:el|la|los|las|un|una|est[ea]|es[ea]|aquel|aquella|mi|tu|su|nuestr[oa]|lo del?|del)(?: (?:[uú]ltim[oa]|nuev[oa]|siguiente|pr[oó]xim[oa]|otr[oa]|primer|mism[oa]|gran|mald?it[oa]))?",
    order:
      "ha(?:z|zme|ces|cer|cerl[oa]s?|ga|gas|gan|gamos|go|cemos)|realiz(?:a|as|ar|o|amos|es|e)|ejecut(?:a|as|ar|o|es|e)|lanz(?:a|as|ar|o)|lance|tir(?:a|ar|o)|mand(?:a|as|ar|o)|sub(?:e|es|o|ir|as|a)|cre(?:a|as|ar|o|es|e)|abr(?:e|es|o|ir|as|a)|dale|d[aá]le|m[eé]te(?:le)?|" +
      "termin(?:a|as|ar|o|es|e)|complet(?:a|as|ar|o|es)|cierr(?:a|as|o)|cerrar|cierres?|proced(?:e|as|a|er|o)|contin[uú](?:a|as|ar|o)|contin[uú]es?|sig(?:ue|as|a|o)|apruebo|autorizo|confirmo|acepto|quiero|necesito|falta|faltan|vamos|prepar(?:a|as|ar|o|es|e)|gener(?:a|as|ar|o|es)|publi(?:ca|cas|car|co|ques)|toca|adelante|pasa|hacia|fusion(?:a|o|ar|es)|a[ñn]ad(?:e|as|o|ir)|repit(?:e|as|o)|rehaz|reintent(?:a|as|o|ar)|env[ií](?:a|as|ar|o|es)|solo|s[oó]lo|incluid[oa]|incluye|enc[aá]rg(?:ate|uese|ar)|aplica|aplicar|apl[ií]que|avanza|avanzar|aprobado|autorizado|oc[uú]pate|tambi[eé]n|m[aá]s|junto con|y",
    // Lo que acompaña al nombre sin decir nada de él: "el push de la rama", "el merge a main".
    object:
      "de|del|a|al|en|con|para|hacia|la|el|los|las|lo|est[aeo]s?|es[aeo]s?|mi|tu|su|que|todo|tod[oa]s|ramas?|cambios?|arreglos?|archivos?|solicitud|solicitudes|main|master|origin|remoto|hoy|ayer|ahora|ya|tambi[eé]n|primero|luego|despu[eé]s|nada|m[aá]s|solamente|solo|pendientes?|qued[oó]|queda|falta|faltaba|nuev[oa]s?|est[aá]|mensaje|docs?|documentos?|bien|aprobad[oa]|autorizad[oa]|perfecto|gracias|directo|normal|abro|hago|subo|cierro|squash|y|e|o",
    // Afirma algo de la acción en lugar de pedirla. En la pregunta del asistente, un sí a esto no la aprueba.
    state: "(?:ya )?(?:est[aá]|queda|qued[oó]|fue|es|ya|se|sali[oó]|pas[oó]|termin[oó])",
    // Lo que se deja fuera de lo que se pide: "y el merge aparte", "dejo el push para después", "omito la solicitud".
    apart: "aparte|por separado",
    later: "(?:despu[eé]s|luego)(?! del?(?![a-záéíóúñ]))|m[aá]s tarde|ma[nñ]ana|otro d[ií]a",
    // "Deja el merge para…": lo que siga da igual.
    // El verbo de una lista que se niega: "no hagas:". "No olvides:" la pide.
    negated: "hagas|haga|lances|ejecutes|quiero|queremos",
    // Lo que puede ir entre el no y ese verbo: "no quiero que hagas:". No otra cosa: "si no hay cambios quiero:" pide.
    between: "quiero|queremos|que|t[uú]|usted",
    // Lo mismo delante ("y tú te encargas del merge") o detrás ("el merge cuando tú digas"), solo en la pregunta del asistente.
    // "Tú" y "usted" también, salvo que la acción cuelgue de un "que": "y tú luego el merge", no "¿Quiere usted que haga el merge?".
    handsOver: "te (?:encargas|ocupas|toca|dejo)|haces|hagas|(?:tú|usted)(?![^,;]*\\sque(?:\\s+yo)?(?:\\s+\\S+)?(?:\\s+(?:el|la|los|las|un|una))?\\s*$)",
    whenever: "cuando (?:t[uú] )?(?:me )?(?:lo )?(?:digas|quieras|puedas|decidas)",
    // Lo que el asistente deja en manos de la persona: "y el merge lo haces tú".
    yours: "(?:lo|la) hac(?:es t[uú]|e usted)",
    // Un día, solo justo detrás: "el merge el lunes", no "el informe del lunes".
    day: "(?:(?:para|hasta) )?(?:el (?:pr[oó]ximo )?(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)|la (?:pr[oó]xima semana|semana que viene))",
    leaving: "dej\\w*",
    until: "para|hasta|pendiente",
    leave: "omit\\w*|aplaz\\w*|pospon\\w*|dejo|dejamos",
    // Contar que algo ya se usa no es pedirlo: "el código usa lodash".
    subject: "ya|se|donde|como",
    study: "pregunt\\w*|esper\\w*|revis\\w*|mira\\w*|expl[ií]c\\w*|analiza\\w*|investiga\\w*|dudas?|por qu[eé]|c[oó]mo",
    glue: "me|nos|te|tu|por|para|aprobaci[oó]n|permiso|sobre|con|de|del|en|el|la|los|las|un|este|esta|ese|esa|[uú]ltim[oa]s?|por qu[eé]|qu[eé]|c[oó]mo",
    remove: "quit\\w*|elimin\\w*|borr(?:a|ar|es?) (?:la|el)",
    // Con qué sigue una frase que ya está completa.
    follow: "la|el|las|los|y|e|o|pero|en|al|a|para|por|porque|que|cuando|esta|este|ahora|luego|despu[eé]s|antes|tambi[eé]n|sin|con|de ia|hoy",
    // Con qué se hace algo sin nombrar la acción: "hazlo sin prueba", "añade todos los archivos".
    // Lo que puede abrir la frase sin decir nada más: "esta vez sin recibo".
    opening: "ahora|primero|luego|despu[eé]s|va|esta vez|solo|un|una|el|la",
    doing: "haz\\w*|a[ñn]ad\\w*|agreg\\w*|prepara|usa|pero|y|con|vale|s[ií]",
    // El verbo de unir, que también une cosas que no son ramas.
    joins: "fusion|combin|un[ae]|junt|mezcl|merg",
    // El verbo de la acción con otra cosa detrás no la pide: "fusiona las dos listas".
    foreign: "(?:(?:el|la|los|las|est[oa]s|ambos|ambas|dos|tres)\\s+){0,3}(?:listas?|objetos?|diccionarios?|cadenas?|tablas?|celdas?|arrays?|archivos?|ficheros?)",
    // Una pregunta solo pide algo si alguna de sus cláusulas empieza así: "¿puedes subirlo?" sí, "¿ya lo subiste?" no.
    request: "puedes|podr[ií]as?|puede|quieres|por favor|me (?:l[oa]s? )?haces|hacemos",
    // Con solo estas palabras y acciones, una cláusula es una lista: "no hagas commit, push ni merge".
    connectors: "el|la|los|las|un|una|y|e|o|u|ni|de|del|al|tampoco",
    commit: "commit(?:s|ea|eas|ear|earl[oa]s?|[eé]al[oa]s?)?|comit(?:ea|eas|ear|[eé]al[oa]s?)",
    // Quien pide subir pide el commit: sin él no hay nada que subir. "Subo" no entra: lo dice quien sube.
    commitWith: `push|sube|subir|s[uú]bel[oa]s?|${SUBES}`,
    // Subirlo todo: detrás de un sí, todo lo que nombra la pregunta.
    everything: "(?:sube|subir|s[uú]bel[oa]) tod[oa]s?",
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
    polite: "please do|please|now|thanks|thank you|both",
    yes:
      "yes|yeah|yep|yup|ok(?:ay|ey)?|sure|fine|alright|all right|perfect|great|go(?: ahead| for it)?|proceed|approved?|confirmed|agreed|sounds good|lgtm|" +
      "do it(?: all)?|ship it|let'?s (?:do it|go)",
    alone: "y",
    no: "not (?:yet|now)|nope|nah|cancel(?: it)?|never ?mind|don'?t(?: do it)?|no way",
    thanks: "thanks|thank you|please",
    apply: "apply",
    before: "before",
    hold:
      "wait\\w*|hold on|hold off|not yet|later|tomorrow|maybe|not sure|stop|once|let me|give me|a (?:moment|minute|sec\\w*)|" +
      "forget\\w*|never ?mind|nothing|none|neither|nope|nah|i'?ll (?:do|handle) (?:it|that|them)",
    defer: "(?:should|shall|do|can|may) (?:i|we) (?:wait|hold off|skip|postpone|defer|put off)|wait|skip",
    but: "but|before|after|later|tomorrow|if|unless|although|first|whatever",
    either: "or (?:should|shall|do you|would you|rather|not|first|wait|i)",
    negationBefore: "not|never|without|cannot|don'?t|didn'?t|doesn'?t|won'?t|can'?t|shouldn'?t|wouldn'?t|isn'?t|aren'?t|haven'?t",
    negationAfter: "not(?: yet| now)?|never(?! mind)",
    cancel: "cancel\\w*|undo|revert|abort|except|but not",
    aside: "(?:before|after|until)(?:\\s+(?:you|we|i))?(?:\\s+(?:doing|making))?(?:\\s+(?:the|a|an))?",
    condition: "(?:if|when|although)(?:\\s+(?:you|we|i|they))?",
    mineBefore: "(?:i'?ll|i will|i'?m going to|i am going to|let me|i can|i'?d rather)(?:\\s+(?:do|handle|make))?(?:\\s+(?:the|a|that))?",
    mineAfter: "(?:(?:it|that|them)\\s+)?myself",
    nouns: "commits?|push|merges?|pull[- ]requests?|pr",
    of: "of",
    modes: "force|squash",
    compound:
      "conflicts?|messages? (?:is|was|looks|seems) (?:broken|wrong|bad|off)|hooks?|history|hash(?:es)?|logs?|notifications?|strategy|queue|rules?|policy|(?:is|was|got|looks|seems) (?:broken|wrong|failing|bad|stuck)|fails?|failed|breaks?|broke|returns?|returned",
    past: "(?:from |of )?(?:yesterday|last (?:night|week)|the other day)(?= \\w)|(?:took down|killed|deleted|caused|removed|wiped|blocked)|(?:is|was) (?:so |very |too )?(?:slow|huge|weird|heavy|long)|takes \\w+",
    quantity: "couple|bunch|lots?|number|series|pair|few|handful|set|group",
    listed: "the|a|an|also|packages?|librar\\w+|dependenc\\w+",
    joint: "and",
    adding: "add|install|use|include|pull in",
    avoid: "avoid\\w*|stop\\w*|disabl\\w*|instead of|rather than|block\\w*|forbid\\w*|document\\w*|every|each",
    forbidden: "(?:is|are) (?:forbidden|not \\w+|banned|disabled)|isn'?t|not needed",
    article: "(?:the|a|an|this|that|my|your|our|its|his|her|their|yesterday's|today's)(?: (?:last|latest|previous|new|next|first|final|other|same|whole|big))?",
    order:
      "do|make|create|open|run|go|go ahead|perform|execute|start|finish|complete|send|submit|ship|proceed|continue|close|approve|authori[sz]e|trigger|raise|launch|confirm|want|need|prepare|publish|redo|retry|repeat|split|amend|let'?s|just|only|also|plus|and|including|with|into",
    object:
      "of|to|into|on|in|for|from|with|the|a|this|that|these|those|my|your|our|all|everything|branch(?:es)?|changes?|fix(?:es)?|files?|main|master|origin|remote|today|yesterday|now|too|also|first|then|only|just|please|thanks|pending|left|new|message|docs?|documents?|is|are|looks?|fine|good|ok|okay|approved|great|squash|and|or|it|do",
    state: "(?:is|was|are|were|has|had|got|went|looks|passed|finished)",
    apart: "separately|apart",
    later: "later|tomorrow|afterwards",
    negated: "do|make|run|want",
    between: "want|you|to|that",
    handsOver: "you (?:do|handle|make|run|decide|take care of)|^\\s*you\\s*$",
    whenever: "when(?:ever)? you (?:say|want|like|decide|tell me|are ready)",
    yours: "(?:is|stays) (?:yours|up to you|with you)|you (?:do|handle)(?: it)?",
    day: "(?:(?:on|for|until) )?(?:next )?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|week)(?= *$)",
    leaving: "leav\\w*",
    until: "for|until|pending",
    leave: "skip\\w*|postpon\\w*|defer\\w*|leave|leaving",
    subject: "we|they|it|already|which|who|he|she",
    study: "ask\\w*|wait\\w*|check|look|review|explain|investigate|analy[sz]e|why|how|questions?|doubts?",
    glue: "me|you|your|for|to|approval|permission|at|about|into|on|of|why|how|the|a|this|that|last|latest|previous",
    remove: "remov\\w*|strip\\w*|drop\\w*|delet\\w*",
    follow: "it|them|the|everything|origin|and|or|but|in|on|at|to|for|because|that|when|this|now|then|after|before|too|please|with|without|as well|today|so|once",
    opening: "now|first|then|next|this time|just|a|an|the",
    doing: "do|do it|stage|add|use|run|but|and|with|yes|ok|please|go ahead",
    joins: "merg|combin|join",
    foreign: "(?:(?:the|a|an|these|those|both|two|three)\\s+){0,3}(?:(?:config|text|json|csv) )?(?:arrays?|files?|lists?|objects?|dict\\w*|maps?|strings?|tables?|cells?)",
    request: "can you|could you|will you|would you|please|shall we|let'?s",
    connectors: "the|a|an|and|or|nor|of",
    commit: "commits?",
    commitWith: "push",
    everything: "push (?:it )?(?:all|everything)",
    push: "push",
    pr: "pull[- ]requests?|pr",
    merge: "merges?",
    commitAny: "commits?",
    pushAny: "push",
    prAny: "pull[- ]requests?|pr",
    mergeAny: "merges?",
  },
};

// Las excepciones a una regla que la persona puede pedir por su nombre ("sin plantilla", "directamente en main"), también
// por idioma. Son frases, no palabras sueltas: "revisa la historia" no pide reescribirla. Cómo se comprueban: exception().
const EXCEPTIONS = {
  es: {
    signature: "firma de(?:l)? (?:ia|asistente|claude|modelo)|(?:con|deja|conserva|mant[eé]n|incluye) (?:la |tu )?firma(?! de)|co-authored(?:-by)?(?: line| trailer)?|generated with claude",
    addAll:
      "git add (?:\\.|-A|--all)|tod[oa]s (?:los|las) (?:archivos|cambios)(?! (?:al?|en) (?!(?:la |el |una? )?(?:solo |[uú]nico |mismo )?(?:main|master|origin|remoto|rama|repo\\w*|commit|github|git)(?![a-z])))",
    force:
      "force[- ]?push|push (?:--force|forzado)|--force|(?:fuerza|forzar|fuerces|haz forzad[oa]) (?:el push|la subida)|con force|reescrib\\w* (?:la |el )?(?:historia|historial)(?! (?:para|en|sobre) )|(?:unific|junt)\\w* (?:tod[oa]s )?(?:los )?commits(?: de (?:hoy|esta rama|la rama))?|haz (?:un )?squash|--force-with-lease",
    noVerify: "--no-verify|no-verify|sin (?:los )?hooks|s[aá]lt(?:a|ar|ate|arse) (?:los )?hooks",
    fill: "--fill|texto autom[aá]tico",
    noTemplate: "sin (?:la )?plantilla",
    keepBranch: "(?:sin borrar|no borres|no borrar|conserv\\w*|deja|mant[eé]n) (?:la |esa |esta )?rama|no la borres",
    noSquash: "--merge|--rebase|sin squash",
    noSubject: "sin asunto|asunto por defecto",
    onMain:
      "(?:haz\\w*|trabaj\\w*|commit|push|s[uú]b\\w*|direct\\w*|directo)(?: (?:los|el|la|cambios?|commit|push|todo|esto|directamente)){0,3} (?:en|a|sobre) (?:main|master)|commit(?: (?:de|del|el|la|los|las|esto|todo|arreglo|cambios?)){1,3} en (?:main|master)|(?<=(?:^|[,;]) ?)en (?:main|master)(?=\\s*(?:$|[.,;!]))",
    dependency:
      "inst[aá]l[ae](?:la|lo|las|los)(?! en )|(?:instal|a[ñn]ad|agreg|inclu)\\w* (?:la|las|el|los|una|un|esa|esta|ese|este)(?: nuev[oa]s?)? (?:dependencias?|paquetes?|librer[ií]as?)|instal\\w* lo que (?:falt[ea]|haga falta)",
    fromBranch: "(?:crea\\w*|rama|parte|part[ie]\\w*|empieza|sal\\w*)(?: [\\wáéíóúñ/-]+){0,3} (?:desde|sobre|a partir de|de) (?:esta|la|esa) rama",
    noReceipt: "sin (?:el )?recibo|sin (?:ejecutar |correr )?(?:las )?pruebas",
    noTest: "sin pruebas?",
    preferences: "preferencias?|historial (?:es |sea |va )?(?:por|diario)|modo de(?:l)? historial|(?:historial|commits?|ramas?)(?: [\\wáéíóúñ]+){0,2} por (?:d[ií]a|cambio)",
  },
  en: {
    signature: "(?:ai|assistant|claude|co-author) signature|co-authored(?:-by)?(?: line| trailer)?|generated with (?:claude|line)",
    addAll:
      "git add (?:\\.|-A|--all)|(?:all (?:the |my |your )?(?:files|changes)|(?:stage|add) everything)(?! (?:to|in|into) (?!(?:the |one |a |this )?(?:single )?(?:main|master|origin|remote|branch|repo\\w*|commit|github|git)(?![a-z])))",
    force:
      "force[- ]?push|push --force|--force|rewrite (?:the |git |published |branch ){0,2}history(?! (?:for|in|on|about) )|squash (?:the |all |my |these ){0,2}(?:commits|it|them)|force the push|with force|--force-with-lease",
    noVerify: "--no-verify|no-verify|without (?:the )?hooks|skip(?:ping)? (?:the )?hooks",
    fill: "--fill|automatic text",
    noTemplate: "without (?:the |a )?template",
    keepBranch: "(?:keep|without deleting|don'?t delete|do not delete) (?:the |this |that )?branch",
    noSquash: "--merge|--rebase|without squash(?:ing)?|no squash",
    noSubject: "without (?:a |the )?subject|default subject",
    onMain:
      "(?:commit|push|work|directly|straight|do it)(?: (?:it|this|that|them|everything|directly|straight)){0,2} (?:on|to|into|in) (?:main|master)|(?<=(?:^|[,;]) ?)on (?:main|master)(?=\\s*(?:$|[.,;!]))",
    dependency:
      "install (?:it|them)(?! (?:on|in|to) )|(?:add|include|install|pull in) (?:the|that|this|those|these|a)(?: new| missing)? (?:dependency|dependencies|package|packages|library|libraries)",
    fromBranch: "(?:branch|start)(?: (?:off|out|it|a|new|branch)){0,3} (?:from|on top of|based on|off) (?:this|the current|that) branch",
    noReceipt: "without (?:the |a )?receipt|without (?:running )?(?:the )?tests",
    noTest: "without (?:a |any )?(?:new )?tests?",
    preferences:
      "(?:change|update|set|edit|record|save|my|project|personal)(?: [\\w-]+){0,3} preferences?|preferences\\.md|(?:change|set) the history mode|history (?:per|by) (?:day|change)|(?:commits?|branch(?:es)?) (?:per|by) (?:day|change)",
  },
};
// Las que son un modo de hacer la acción solo valen junto a ella o solas: "haz el commit sin prueba" y "sí, sin prueba" la
// piden; "hay código sin pruebas en src" habla de otra cosa.
const TIED = new Set(["addAll", "noVerify", "noTemplate", "keepBranch", "noSquash", "noSubject", "noReceipt", "noTest"]);
// También el push forzado cuando se nombra en vez de mandarse: "document the --force flag".
const NAMED = /^(?:force[- ]?push|push|--force|squash)/i;
// Las que acaban en un nombre no valen si detrás sigue otro: "keep the branch protection" no habla de conservar la rama.
const CLOSED = new Set(["force", "dependency", "signature", "noVerify", "fill", "keepBranch", "noSubject", "onMain"]);
// Una excepción en todos los idiomas a la vez. test(texto) dice si la persona la pide: no vale negada, preguntada ni
// dentro de una palabra o un nombre de archivo. Con asking, el texto es la pregunta del asistente a la que contesta.
// also añade otra forma de pedirla, como el nombre de la dependencia.
function exception(name, also) {
  const forms = Object.values(EXCEPTIONS).map((language) => language[name]);
  if (forms.some((form) => !form)) throw new Error(`excepción sin definir en algún idioma: ${name}`);
  const wanted = new RegExp(`(?<!${LETTER}|\\w[-.])(?:${[...(also ? [`(?<byName>${also})`] : []), ...forms].join("|")})(?!${LETTER}|[./-]\\w)`, "gi");
  return {
    test(text, asking = false) {
      // Las marcas de Markdown no cambian lo que se pide: "instala `lodash`".
      const source = clean(text).replace(/[`*]/g, "");
      let seen = 0;
      for (const match of source.matchAll(wanted)) {
        if (++seen > MAX_MENTIONS) break;
        const { lead, asked } = sentenceOf(source, match.index, match.index + match[0].length);
        if (asked && !asking) continue;
        const own = lead.split(/[;,:¿]/).pop();
        if (NEGATION_BEFORE.test(own) || REMOVE.test(own) || AVOID.test(own) || ASIDE.test(own) || CONDITION.test(own)) continue;
        // Lo que se le pide justo a ella: en "commit and review all changes", solo revisar.
        const near = own.split(JOINT).pop();
        if (match.groups?.byName && STATED.test(near)) continue;
        if (NAMED.test(match[0]) && (OF.test(near) || STUDY.test(near))) continue;
        // Ni si detrás se prohíbe o se cuenta lo que hizo: "force push is forbidden", "the force push yesterday broke main".
        const after = source.slice(match.index + match[0].length);
        if (FORBIDDEN.test(after) || PAST.test(after) || NEGATION_APART.test(after)) continue;
        // Quien da el nombre del paquete ya dijo cuál quiere: "add the lodash package".
        if (CLOSED.has(name) && !match.groups?.byName && !FOLLOWED.test(after) && !(/push$/i.test(match[0]) && OF_NEXT.test(after))) continue;
        if (!asking && (TIED.has(name) || NAMED.test(match[0])) && !ALONE_BEFORE.test(near) && !ANY_REQUEST.test(near) && !ADDING_BEFORE.test(near)) continue;
        return true;
      }
      return false;
    },
  };
}

// La excepción de una dependencia nueva, que se pide también por su nombre. Cada una de las que instala el comando tiene
// que estar pedida: "añade lodash" no vale para left-pad.
function dependency(asked) {
  const names = [...new Set(asked)];
  // Nadie pide a mano tantas, ni un nombre tan largo: no se comprueban y no se aprueban.
  if (names.length > MAX_MENTIONS || names.some((name) => name.length > 200)) return { test: () => false };
  const each = names.map((name) =>
    exception("dependency", `(?:${all("adding")})(?: (?:${all("listed")}))*(?: [@\\w][^\\s,;!?]*(?:, (?:${all("joint")})|,| (?:${all("joint")})))* ${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`),
  );
  return { test: (text, asking) => (each.length ? each.every((one) => one.test(text, asking)) : exception("dependency").test(text, asking)) };
}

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
// Solo cortesías hasta el final: "sube todo a main" o "sube todo, cuando pase la CI" piden subir, no todo lo preguntado.
const EVERYTHING = new RegExp(`(?<=^|[,.;:!] *)(?:${all("everything")})(?=(?:[\\s,.;!]*(?:${all("polite")})(?!${LETTER}))*[\\s.!]*$)`, "gi");

const ONLY_FILLERS = new RegExp(`^\\s*(?:${all("fillers")})(?:\\s+(?:${all("fillers")}))*\\s*$`, "i");
const ONLY_TAILS = new RegExp(`^\\s*(?:${all("tails")})(?:\\s+(?:${all("tails")}))*\\s*$`, "i");
// Un sí limpio: la cláusula entera es una manera de decir que sí, o varias seguidas ("sí hazlo todo", "ok go ahead").
const ONLY_YES = new RegExp(`^\\s*(?:(?:${all("fillers")})\\s+)*(?:${all("yes")})(?:\\s+(?:${all("yes")}))*(?:\\s+(?:${all("tails")}))*\\s*$`, "i");
const ALONE = new RegExp(`^\\s*(?:${all("alone")})\\s*$`, "i");
const HOLD = family(all("hold"));
const BUT = family(all("but"));
const EITHER = family(all("either"));
const DEFER = new RegExp(`^[\\s¿]*(?:${all("defer")})(?!${LETTER})`, "i");
// Dentro de un nombre no niega: "fix/problemas-sin-issue".
const NEGATION_BEFORE = new RegExp(`(?<!${LETTER}|\\w[-/_.])(?:${all("negationBefore")})(?!${LETTER}|[-/_]\\w)`, "i");
const NEGATION_AFTER = new RegExp(`^\\s*(?:${all("negationAfter")})(?!${LETTER})`, "i");
// "el push, no" y "push: no", pero no "haz el commit, no el push".
const NEGATION_APART = new RegExp(`^(?: [^\\s,:.;!?]+){0,3}\\s*(?:[,:]\\s*(?:${all("negationAfter")})(?!${LETTER})\\s*(?:[.;!,\\n]|$)|:\\s*(?:${all("negationAfter")})\\s*\\?)`, "i");
const CANCEL = new RegExp(`(?<!${LETTER})(?:${all("cancel")})(?:\\s+(?:${all("connectors")}))*\\s*$`, "i");
const ASIDE = new RegExp(`(?<!${LETTER})(?:${all("aside")})\\s*$`, "i");
const CONDITION = new RegExp(`(?<!${LETTER})(?:${all("condition")})\\s*$`, "i");
const MINE_BEFORE = new RegExp(`(?<!${LETTER})(?:${all("mineBefore")})\\s*$`, "i");
const MINE_AFTER = new RegExp(`^\\s*(?:${all("mineAfter")})(?!${LETTER})`, "i");
// Un verbo que pide, delante del nombre: "haz el push de ayer" sí lo pide.
const ANY_VERB = family(`${all("doing")}|${all("request")}|${all("adding")}`);
const AVOID = family(all("avoid"));
const FORBIDDEN = new RegExp(`^\\s*(?:${all("forbidden")})(?!${LETTER})`, "i");
const STUDY = new RegExp(`(?<!${LETTER})(?:${all("study")})(?:\\s+(?:${all("glue")}))*\\s*$`, "i");
// ¿El nombre de la acción está pedido o solo se habla de ella? Sin artículo delante es el verbo o la orden ("commit y push").
const ARTICLE = new RegExp(`(?:^|\\s|[¿(])(?:${all("article")})\\s*$`, "i");
const ORDER = new RegExp(`(?<!${LETTER})(?:${all("order")}|${all("request")}|${all("yes")})(?!${LETTER})`, "i");
const STATE = new RegExp(`^\\s+(?:${all("state")})(?!${LETTER})`, "i");
const OBJECT = new RegExp(`^(?:${all("object")}|${EVERY})$`, "i");
// Cada palabra que lo acompaña es conocida, o es un número, una ruta o una rama. Una sola que no lo sea ya dice otra cosa.
const COURTESY = new RegExp(`(?<!${LETTER})(?:${all("polite")})(?!${LETTER})`, "gi");
const plain = (rest) =>
  rest
    .replace(COURTESY, " ")
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => OBJECT.test(word) || /[\d/_.\x60-]/.test(word));
function requested(clauses, own, rest, asking) {
  // En "after that push it", lo que sigue dice que es el verbo.
  if (!ARTICLE.test(own) || /^\s+(?:it|them|the|these|those|everything)(?!\S)/i.test(rest)) return true;
  // La pregunta del asistente la nombra con cualquier verbo ("¿Apruebas el merge?"), salvo que cuente cómo está.
  if (asking) return !STATE.test(rest);
  // "quiero que el push vaya más rápido" pide otra cosa: detrás de "que", el verbo tiene que ser de los que la piden.
  const parts = own.replace(ARTICLE, " ").split(/(?<!\S)(?:que|that)(?!\S)/i);
  const near = parts.pop();
  if (ORDER.test(near)) return true;
  if (parts.length) return false;
  // En una lista manda lo que la abrió: "haz el commit, el push de la rama y la solicitud".
  if (clauses.some((clause) => ORDER.test(clause) && ANY_ACTION.test(clause))) return true;
  return ALONE_BEFORE.test(near) && plain(rest);
}
const REMOVE = family(all("remove"));
const OF_NEXT = new RegExp(`^\\s+(?:${all("of")})l?\\s`, "i");
// Separa lo que se pide en una misma cláusula: "haz el commit y deja el push", "(merge separately)".
const JOINT = new RegExp(`[()]|(?<!\\S)(?:${all("joint")})(?!\\S)`, "i");
const APART = new RegExp(`^(?:\\s+\\S+){0,3}?\\s+(?:${all("apart")})(?!${LETTER})`, "i");
const LATER = new RegExp(`^(?:\\s+\\S+){0,3}?\\s+(?:${all("later")})(?!${LETTER})`, "i");
const DAY = new RegExp(`^\\s+(?:${all("day")})(?!${LETTER})`, "i");
const YOURS = new RegExp(`^\\s+(?:${all("yours")})(?!${LETTER})`, "i");
const HANDS_OVER = family(all("handsOver"));
const WHENEVER = new RegExp(`^(?:\\s+\\S+){0,3}?\\s+(?:${all("whenever")})(?!${LETTER})`, "i");
const LEAVE = family(all("leave"));
const LEAVING = family(all("leaving"));
const UNTIL = new RegExp(`^\\s+(?:${all("until")})(?!${LETTER})`, "i");
// "¿Hago el merge aparte?" sí lo propone: tiene su verbo. "…y el merge aparte" lo deja fuera.
function setAside(own, rest) {
  const [before, after] = [own.split(JOINT).pop(), rest.split(JOINT)[0]];
  return LEAVE.test(before) || (LEAVING.test(before) && UNTIL.test(after)) || LATER.test(after) || DAY.test(after) || (APART.test(after) && !(ORDER.test(before) && !ANY_ACTION.test(before)));
}
const STATED = new RegExp(`(?<!${LETTER})(?:(?:${all("article")})\\s+\\S+|${all("subject")})\\s*$`, "i");
const ADDING_BEFORE = family(all("adding"));
const FOLLOWED = new RegExp(`^\\s*(?:$|[^\\s\\w]|(?:${all("follow")})(?!${LETTER}))`, "i");
const ALONE_BEFORE = new RegExp(`^\\s*(?:(?:${all("doing")}|${all("opening")}|${all("fillers")})(?!${LETTER})\\s*)*$`, "i");
const ALONE_VERB = new RegExp(`^\\s*(?:(?:${all("fillers")})\\s+)*(?:${all("doing")})\\s*$`, "i");
const ANY_REQUEST = family([...ACTIONS.map((action) => all(action)), all("commitWith"), EVERY].join("|"));
// ¿La palabra es un trozo de un nombre ("fix/merge-conflict", "push-notifications.js")? "commit/push" son dos acciones.
const MODE = new RegExp(`^(?:${all("modes")})-$`, "i");
const MODE_BEFORE = new RegExp(`(?<!${LETTER})(?:${all("modes")})-$`, "i");
function inName(source, index, end) {
  // Un nombre no es tan largo: con mirar cerca basta, y así no se recorre el mensaje entero cada vez.
  const before = source
    .slice(Math.max(0, index - 200), index)
    .split(/[\s`"'(]/)
    .pop();
  if (MODE.test(before)) return false;
  const after = source
    .slice(end)
    .match(/^[^\s`"'),;:!?]*/)[0]
    .replace(/\.+$/, "");
  if (!/[-_./]$/.test(before) && !/^[-_./]/.test(after)) return false;
  return !`${before}${after}`.split("/").every((part) => !part || new RegExp(`^(?:${EVERY})$`, "i").test(part));
}
const NOUN = new RegExp(`^(?:${all("nouns")})$`, "i");
const OF = new RegExp(`(?<!${LETTER})(?:${all("of")})\\s*$`, "i");
const COMPOUND = new RegExp(`^\\s+(?:${all("compound")})(?!${LETTER}|[./-]\\w|\\s+(?:y|and)\\s)`, "i");
const PAST = new RegExp(`^\\s+(?:${all("past")})`, "i");
const FOREIGN = new RegExp(`^\\s+(?:${all("foreign")})(?=\\s*(?:$|[.,;:!?)]))|^\\s+(?:${all("foreign")})\\s+(?:${all("follow")}|de|of|from|by|into)(?!${LETTER})`, "i");
const QUANTITY = new RegExp(`(?<!${LETTER})(?:${all("quantity")})\\s+(?:${all("of")})\\s*$`, "i");
const JOINS = new RegExp(all("joins"), "i");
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
// La frase donde está un trozo de texto: lo que lleva delante, si es una pregunta y dónde acaba. Una petición en forma de
// pregunta ("¿puedes hacer el commit?") no cuenta como pregunta.
function sentenceOf(source, index, end) {
  let start = 0;
  for (const stop of source.slice(0, index).matchAll(SENTENCE_END)) start = stop.index + 1;
  const stop = source.slice(end).search(SENTENCE_END);
  const sentence = source.slice(start, stop < 0 ? source.length : end + stop + 1);
  const lead = source.slice(start, index);
  // Con "¿", la pregunta es lo que va desde él; sin él, la frase entera que acaba en "?".
  const open = lead.lastIndexOf("¿");
  const inQuestion = sentence.includes("¿") ? open >= 0 && !lead.slice(open).includes("?") : sentence.trimEnd().endsWith("?");
  const asked = inQuestion && !(open >= 0 ? lead.slice(open) : lead).split(/[;,:]/).some((clause) => REQUEST.test(clause));
  return { lead, asked };
}

// Lo que devuelve mentions cuando la acción solo aparece dentro de otra cosa: ni pedida ni negada.
const PASSING = "passing";
// Una lista tras un verbo solo que pide o que niega ("haz:\n- el commit\n- el push", "no hagas:\n- commit") es una frase. Tras
// otra cosa ("revisa:", "deja para después:"), cada punto se lee aparte; y un punto que solo nombra la acción ("- docs del
// merge") no la pide.
const ITEM = /^\s*(?:[-*•]|\d+[.)])\s+/;
// También con algo en medio: "no quiero que hagas:".
const DENIES = new RegExp(`(?<!${LETTER})(?:${all("negationBefore")})(?:(?:\\s+(?:${all("between")})){0,3}?\\s+(?:${all("negated")}))?\\s*$`, "i");
const ITEM_ACTION = new RegExp(`^(?:(?:${all("article")})\\s+)?(?:${EVERY})(?!${LETTER})`, "i");
function asList(text) {
  if (!/:\s*\n\s*(?:[-*•]|\d+[.)])\s/.test(text)) return text;
  const lines = [];
  let open = null;
  for (const line of text.split("\n")) {
    const item = line.replace(ITEM, "");
    if (open && item !== line) {
      const asked = item.match(ITEM_ACTION);
      if (open.denies || (asked && plain(item.slice(asked[0].length)))) {
        lines[open.at] += `${open.items++ ? " y" : ""} ${item}`;
        continue;
      }
      lines.push(line);
      continue;
    }
    const opener = line.replace(/:\s*$/, "");
    const denies = opener !== line && DENIES.test(opener);
    open = denies || (opener !== line && ALONE_VERB.test(opener)) ? { at: lines.length, items: 0, denies } : null;
    lines.push(open ? opener : line);
  }
  return lines.join("\n");
}
function mentions(text, wanted, asking = false) {
  const source = asList(clean(text));
  const found = new RegExp(wanted.source, wanted.flags.replace("g", "") + "g");
  let named = null;
  let passing = false;
  let seen = 0;
  for (const match of source.matchAll(found)) {
    if (++seen > MAX_MENTIONS) break;
    const end = match.index + match[0].length;
    const after = source.slice(end);
    const { lead, asked } = sentenceOf(source, match.index, end);
    if (asked && !asking) continue;
    // Tampoco pide nada dentro de un nombre, y un sí que habla de "pre-commit" no es un sí limpio al push.
    if (inName(source, match.index, end)) {
      passing = true;
      continue;
    }

    // Las cláusulas de la frase hasta la palabra: en una lista, la negación viene de la acción negada antes.
    const clauses = lead.split(/[;,]/);
    const own = clauses.pop().replace(MODE_BEFORE, "");
    const rest = after.split(/[.;!?,\n]/)[0];
    // Nombrarla de pasada o como condición no es pedirla ni negarla.
    if (ASIDE.test(own) || CONDITION.test(own)) continue;
    // Tampoco lo es su nombre dentro de otra cosa: "conflicto de merge", "commit message".
    // Ni el verbo de unir con otra cosa detrás: "merge these two arrays". Queda anotado: quien habla de una acción así
    // no ha dicho un sí limpio a otra.
    if (
      (NOUN.test(match[0]) && ((OF.test(own) && !QUANTITY.test(own)) || STUDY.test(own) || COMPOUND.test(after) || (PAST.test(after.split(JOINT)[0]) && !ANY_VERB.test(own)))) ||
      (JOINS.test(match[0]) && FOREIGN.test(after))
    ) {
      passing = true;
      continue;
    }
    let inherited = false;
    for (const clause of clauses) inherited = (NEGATION_BEFORE.test(clause) && ANY_ACTION.test(clause)) || (inherited && LIST.test(clause));
    const negated =
      NEGATION_BEFORE.test(own) ||
      CANCEL.test(own) ||
      setAside(own, rest) ||
      (inherited && LIST.test(own + match[0] + rest)) ||
      NEGATION_AFTER.test(rest) ||
      NEGATION_APART.test(after) ||
      (asking ? YOURS.test(rest) || WHENEVER.test(rest) || HANDS_OVER.test(own.split(JOINT).pop()) : MINE_BEFORE.test(own) || MINE_AFTER.test(rest));
    if (negated) named = false;
    // Con artículo y sin nadie que la pida, solo se habla de ella: "el push nos dio guerra".
    else if (NOUN.test(match[0]) && !requested(clauses, own, rest, asking)) passing = true;
    else return true;
  }
  return passing ? PASSING : named;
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

// ¿El mensaje entero es un no a aplicar el plan? "No, quita oasdiff" y "no, continúa" piden otra cosa.
const NO = new RegExp(`(?<!${LETTER})(?:${all("no")})(?!${LETTER})`, "gi");
const THANKS = new RegExp(`(?<!${LETTER})(?:${all("thanks")})(?!${LETTER})`, "gi");
const APPLY = family(all("apply"));
const BEFORE_IT = family(all("before"));
// ¿El mensaje termina preguntando si se aplica el plan? "¿Lo aplico?", no "¿Quieres cambiar algo antes de aplicarlo?".
function asksToApply(asked) {
  const sentence = clean(asked)
    .split(/\n\s*\n/)
    .pop()
    .split("?")[0]
    .split(/[¿.!\n]/)
    .pop();
  return APPLY.test(sentence) && !BEFORE_IT.test(sentence);
}
function refuses(text, asked) {
  if (!asksToApply(asked)) return false;
  const rest = clean(text).replace(NO, "");
  return rest !== clean(text) && !/[^\s,.!]/.test(rest.replace(THANKS, ""));
}

// ¿Aprobó la persona esta acción? Lo que dice de ella manda: si la pide, sí; si la niega, no. Si pide otra por su
// nombre, el sí vale solo para esa ("vale, solo el commit"). Si no nombra ninguna, vale un sí a la pregunta del
// asistente que la nombraba, salvo que esa pregunta proponga esperar o dé a elegir entre dos cosas.
function approves(action, prompt, previous = "") {
  if (mentions(prompt, ASKED[action]) === true) return true;
  if (mentions(prompt, OWN[action]) === false) return false;
  // "Sí, sube todo" contesta a la pregunta entera: no limita el sí al push. El merge se pide aparte.
  const said = action === "merge" ? prompt : prompt.replace(EVERYTHING, "");
  if (ACTIONS.some((other) => mentions(said, ASKED[other]) === true || mentions(said, OWN[other]) === PASSING)) return false;
  const asked = question(previous);
  return agrees(prompt) && !DEFER.test(asked) && !EITHER.test(asked) && mentions(asked, ASKING[action], true) === true;
}

// En qué idioma hablan los filtros y el validador. Manda APS_LANG; si no, la preferencia Idioma del proyecto o de la
// persona (process.md, Preferencias); si no, el idioma del último mensaje de la persona; si no, el de AGENTS.md; y si
// no, español. Solo cambia el texto de los mensajes: las reglas son las mismas en todos los idiomas.
const CODES = { español: "es", espanol: "es", spanish: "es", es: "es", inglés: "en", ingles: "en", english: "en", en: "en" };
const COMMON = {
  es: "el|la|los|las|de|del|que|y|en|un|una|por|para|con|no|se|su|al|lo|como|más|pero|ya|este|esta|sí|porque|cuando|muy|sin|sobre|también|hay|todo|haz|hazlo|sube|arregla|corrige|quiero|necesito|ahora|qué|cómo|está|son|es",
  en: "the|of|and|to|in|is|it|you|that|for|on|are|with|as|this|from|or|by|not|but|what|all|we|when|your|can|an|do|how|if|will|about|then|so|would|make|please|fix|add|now|should|could|my|have|has",
};
const count = (text, words) =>
  (
    String(text)
      .toLowerCase()
      .match(new RegExp(`(?<!${LETTER})(?:${words})(?!${LETTER})`, "g")) || []
  ).length;
// El idioma de un texto, o null si no se distingue: hacen falta dos palabras corrientes y que un idioma gane.
function detect(text) {
  const sample = clean(text);
  const [es, en] = [count(sample, COMMON.es), count(sample, COMMON.en)];
  if (Math.max(es, en) < 2 || es === en) return null;
  return es > en ? "es" : "en";
}
const readText = (file) => {
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    return "";
  }
};
// La preferencia Idioma: la del proyecto (docs/preferences.md) y, si no, la personal.
function preferred(dir) {
  const home = process.env.APS_HOME || os.homedir();
  const places = [dir && path.join(dir, "docs", "preferences.md"), path.join(home, ".claude", "CLAUDE.md"), path.join(home, ".codex", "AGENTS.md")];
  for (const place of places.filter(Boolean)) {
    const found = readText(place).match(/^- Idioma: ([^\s.]+)/im);
    if (found && CODES[found[1].toLowerCase()]) return CODES[found[1].toLowerCase()];
  }
  return null;
}
let current = "es";
function useLanguage({ dir, prompt } = {}) {
  current = CODES[String(process.env.APS_LANG || "").toLowerCase()] || preferred(dir) || detect(prompt) || (dir && detect(readText(path.join(dir, "AGENTS.md")))) || "es";
  return current;
}
// Un mensaje en el idioma en curso. Se llama al emitirlo, no al cargar el módulo: el idioma se sabe al empezar.
const say = (es, en) => (current === "en" ? en : es);

module.exports = { LANGUAGES, EXCEPTIONS, exception, dependency, agrees, refuses, asksToApply, mentions, question, approves, detect, useLanguage, say };
