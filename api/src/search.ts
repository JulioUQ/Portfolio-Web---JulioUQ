/**
 * Proveedor «search»: responde sin ningún modelo, solo con fragmentos del contenido publicado.
 * Gratuito, sin claves y sin texto inventado: la respuesta son frases literales de la web y sus enlaces.
 *
 * Relevancia: además de la puntuación BM25, cada fragmento debe cubrir una parte suficiente del vocabulario
 * de la pregunta (ponderado por IDF). Las palabras que no aparecen en la web pesan al máximo, así que
 * «¿Cuál fue su salario en Tragsatec?» no pasa el umbral aunque «Tragsatec» coincida.
 */
import type { ChatTurn } from './provider.ts';
import { normalize, type Index, type Lang } from './retrieval.ts';

export interface SearchAnswer {
  answer: string;
  sources: { title: string; url: string }[];
  insufficient: boolean;
}

/** Proporción mínima del vocabulario de la pregunta que debe contener un fragmento. */
export const MIN_COVERAGE = 0.7;
/** Un fragmento entra en la respuesta si puntúa al menos esta fracción del mejor. */
const MIN_RELATIVE_SCORE = 0.45;
const MAX_FRAGMENTS = 3;
const MAX_PROJECTS = 5;
const MAX_SNIPPET_CHARS = 320;

/**
 * Palabras de la pregunta que no aportan tema: verbos de pregunta y el nombre de Julio (aparece en todo el sitio).
 * Ya normalizadas (sin tildes y con el recorte de plurales de normalize).
 */
const QUESTION_WORDS = new Set(
  (
    'julio ubeda quesada investigo investigaba encontro hizo hice dijo sabe saber cuenta explica explicame habla ' +
    'muestra decir puede podria tuvo tenia y entonce eso esto alli ' +
    'did doe find found know show explain say could much many also then he him his she her they their rela relation relate research researched'
  ).split(/\s+/),
);

/** Palabras que indican el tipo de respuesta («¿qué proyectos…?»): no cuentan para la relevancia, pero priorizan tarjetas de proyecto. */
const PROJECT_WORDS = new Set(['proyecto', 'project', 'portfolio']);

/** Datos personales que el portfolio no publica: se responde que no consta sin buscar coincidencias casuales. */
const PRIVATE_TOPICS = new Set(['edad', 'age', 'old', 'salario', 'sueldo', 'salary', 'wage', 'cobra', 'cobraba', 'telefono', 'phone', 'casado', 'married', 'hijo', 'children', 'religion', 'nacio', 'born', 'cumpleano', 'birthday']);

/** Líneas de metadatos que no responden a nada por sí solas. */
const METADATA_LINE = /^(Áreas|Areas|Herramientas|Tools|Autoría|Authorship|Publicación|Publication|Artículo|Article|Copia pública|Public copy|Código y datos|Code and data|Ámbito|Scope|Contexto|Context)\s*:/i;
/** Frases que resumen un caso: se prefieren cuando la pregunta no apunta a una frase concreta. */
const SUMMARY_LINE = /^(Hallazgo principal|Main finding|Key finding|Resultado principal|Mi papel|My role)\s*:/i;

const TEXT = {
  es: {
    intro: 'Esto es lo que recoge el portfolio:',
    none: 'No encuentro esa información en el portfolio.',
  },
  en: {
    intro: 'This is what the portfolio says:',
    none: 'I can’t find that information in the portfolio.',
  },
} as const;

/**
 * Preguntar qué o dónde estudió es preguntar por su formación. Sin tilde, «estudió» se confundiría con el
 * sustantivo «estudio» (el estudio del fletán negro) y «cursó» con «curso», así que la forma verbal se sustituye
 * por el tema antes de normalizar; el sustantivo sigue contando como tal.
 */
const STUDY_VERBS: Record<Lang, RegExp> = {
  es: /(?<!\p{L})(estudió|estudiaba|cursó|cursaba)(?!\p{L})/giu,
  en: /\b(studied|(?<=\b(?:did|does|do)\s+(?:\S+\s+){0,2})study)\b/giu,
};
const STUDY_TOPIC: Record<Lang, string> = { es: 'formación', en: 'education' };

function contentTerms(text: string, lang: Lang): string[] {
  return [...new Set(normalize(text.replace(STUDY_VERBS[lang], ` ${STUDY_TOPIC[lang]} `)))].filter((t) => !QUESTION_WORDS.has(t));
}

/** Divide un fragmento en frases o viñetas y quita marcas de lista. */
function sentences(text: string): string[] {
  return text
    // Corta tras el punto final de una palabra, no tras iniciales como «J.».
    .split(/\n+|(?<=[a-záéíóúñ0-9)»]{2}[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡0-9«(])/)
    .map((s) => s.replace(/^[-•·]\s*/, '').trim())
    .filter((s) => s.length > 35);
}

function trim(s: string): string {
  if (s.length <= MAX_SNIPPET_CHARS) return s;
  const cut = s.slice(0, MAX_SNIPPET_CHARS);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

/**
 * Formación y cronología enlazan proyectos relacionados: en Formación cada línea termina en «(centro, años): enlaces»
 * y en la cronología el hito acaba en «Relacionado: enlaces». Esos enlaces no describen la titulación ni el hito.
 */
const EDUCATION_RELATED = /\):\s[^\n]*/g;
const MILESTONE_RELATED = /\s(Relacionado|Related):\s[^\n]*$/;

/** Texto del fragmento sin los enlaces a proyectos relacionados (solo Formación y cronología). */
function withoutLinks(id: string, text: string): string {
  if (id.startsWith('bg-edu-')) return text.replace(EDUCATION_RELATED, ')');
  if (id.startsWith('bg-milestone-')) return text.replace(MILESTONE_RELATED, '');
  return text;
}

/**
 * Pregunta sobre un proyecto como conjunto («¿De qué fue su TFM?»): si todo lo que coincide está en la
 * línea de contexto (tipo de trabajo), la respuesta es el resumen del proyecto, no otra frase suelta.
 */
function projectSummary(index: Index, text: string, current: string[]): string | null {
  const [header = '', summary = ''] = text.split('\n');
  const headerWords = new Set(normalize(header));
  const words = new Set(normalize(text));
  const has = (set: Set<string>, t: string) => set.has(t) || index.expand(t).some((v) => set.has(v));
  const matched = current.filter((t) => has(words, t));
  return matched.length && matched.every((t) => has(headerWords, t)) && summary.length > 35 ? trim(summary) : null;
}

/** Elige la frase (o las dos) del fragmento que mejor responden a la pregunta. */
function snippet(index: Index, text: string, current: string[], previous: string[]): string {
  const all = sentences(text);
  // Fuera metadatos y líneas de contexto cortas sin frase («Big data · Máster en Ciencia de Datos (UOC)»).
  const usable = all.filter((s) => !METADATA_LINE.test(s) && !(s.includes(' · ') && !/[.!?]$/.test(s) && s.length < 90));
  const scored = (usable.length ? usable : all).map((s, i) => {
    const words = new Set(normalize(s));
    const has = (t: string) => index.expand(t).some((v) => words.has(v)) || words.has(t);
    const score =
      current.reduce((a, t) => a + (has(t) ? index.idf(t) : 0), 0) +
      0.3 * previous.reduce((a, t) => a + (has(t) ? index.idf(t) : 0), 0) +
      (SUMMARY_LINE.test(s) ? 0.5 : 0);
    return { s, i, score };
  });
  if (!scored.length) return trim(text.replace(/\s+/g, ' '));
  const best = [...scored].sort((a, z) => z.score - a.score || a.i - z.i);
  const picked = best.slice(0, 1);
  // Una segunda frase si también responde y cabe.
  if (best[1] && best[1].score > 0 && best[1].score >= best[0].score * 0.6 && picked[0].s.length + best[1].s.length < MAX_SNIPPET_CHARS) {
    picked.push(best[1]);
  }
  return trim(
    picked
      .sort((a, z) => a.i - z.i)
      .map((p) => p.s)
      .join(' '),
  );
}

export function searchAnswer(index: Index, lang: Lang, turns: ChatTurn[]): SearchAnswer {
  const none: SearchAnswer = { answer: TEXT[lang].none, sources: [], insufficient: true };
  const users = turns.filter((t) => t.role === 'user');
  const currentText = users.at(-1)?.content ?? '';
  const raw = contentTerms(currentText, lang);
  if (raw.some((t) => PRIVATE_TOPICS.has(t))) return none;

  const wantsProjects = raw.some((t) => PROJECT_WORDS.has(t));
  let current = raw.filter((t) => !PROJECT_WORDS.has(t));
  // Repregunta: la pregunta anterior aporta contexto para ordenar, pero la relevancia se mide con la actual.
  let previous = users.length > 1 ? contentTerms(users.at(-2)!.content, lang).filter((t) => !current.includes(t) && !PROJECT_WORDS.has(t)) : [];
  // Si la pregunta actual no tiene tema propio («¿y eso cuándo?»), se usa la anterior.
  if (!current.length && previous.length) {
    current = previous;
    previous = [];
  }
  if (!current.length) return none;

  const total = current.reduce((a, t) => a + index.idf(t), 0);
  // El término más específico de la pregunta (el menos frecuente en la web) debe aparecer en cada fragmento elegido.
  const rarest = [...current].sort((a, z) => index.idf(z) - index.idf(a))[0];
  const hits = index
    .searchWeighted([...current.map((term) => ({ term, weight: 1 })), ...previous.map((term) => ({ term, weight: 0.5 }))], 40)
    .map((h) => {
      const isProject = h.chunk.id.startsWith('project-');
      // Las listas de trabajo relacionado citan otros artículos: pesan menos que el contenido del caso.
      // Lo mismo en Formación y cronología: una coincidencia que solo está en un enlace a proyecto no pesa como el proyecto.
      const plain = withoutLinks(h.chunk.id, h.chunk.text);
      const rarestIn = (s: string) => {
        const words = new Set(normalize(s));
        return words.has(rarest) || index.expand(rarest).some((v) => words.has(v));
      };
      const onlyInLinks = plain !== h.chunk.text && !rarestIn(`${h.chunk.title} ${plain}`);
      const factor =
        (/-related$/.test(h.chunk.id) || onlyInLinks ? 0.5 : 1) * (/-lead$/.test(h.chunk.id) ? 1.3 : 1) * (wantsProjects && isProject ? 1.5 : 1);
      return {
        ...h,
        isProject,
        score: h.score * factor,
        coverage: current.reduce((a, t) => a + (h.matched.has(t) ? index.idf(t) : 0), 0) / total,
      };
    })
    .filter((h) => h.coverage >= MIN_COVERAGE && h.matched.has(rarest))
    .sort((a, z) => z.score - a.score);
  if (!hits.length) return none;

  // «¿Qué proyectos…?»: se listan tarjetas de proyecto con su título.
  const projectHits = wantsProjects ? hits.filter((h) => h.isProject) : [];
  const pool = projectHits.length ? projectHits : hits;
  const best = pool[0].score;
  const chosen = pool.filter((h) => h.score >= best * MIN_RELATIVE_SCORE).slice(0, projectHits.length ? MAX_PROJECTS : MAX_FRAGMENTS);

  const seenSnippets = new Set<string>();
  const parts: string[] = [];
  for (const h of chosen) {
    const text = withoutLinks(h.chunk.id, h.chunk.text);
    const s = (h.isProject && projectSummary(index, text, current)) || snippet(index, text, current, previous);
    if (seenSnippets.has(s)) continue;
    seenSnippets.add(s);
    // Proyectos e hitos de la cronología llevan su título (en los hitos, con lugar y periodo) para que se sepa de qué hablan.
    parts.push(h.isProject || h.chunk.id.startsWith('bg-milestone-') ? `• ${h.chunk.title}: ${s}` : `• ${s}`);
  }
  const seenUrls = new Set<string>();
  const sources = chosen
    .filter((h) => (seenUrls.has(h.chunk.url) ? false : (seenUrls.add(h.chunk.url), true)))
    .map((h) => ({ title: h.chunk.title, url: h.chunk.url }));

  return { answer: [TEXT[lang].intro, ...parts].join('\n\n'), sources, insufficient: false };
}
