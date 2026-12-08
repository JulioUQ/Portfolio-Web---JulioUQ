import type { Lang } from '../i18n/routes';

/** Textos del chat (botón flotante, sección de la portada y ventana). */
export interface ChatContent {
  launcher: string;
  title: string;
  intro: string;
  disclaimer: string;
  suggestionsLabel: string;
  suggestions: string[];
  inputLabel: string;
  placeholder: string;
  send: string;
  close: string;
  reset: string;
  counter: (n: number, max: number) => string;
  you: string;
  assistant: string;
  sources: string;
  states: {
    checking: string;
    ready: string;
    unconfigured: string;
    unconfiguredHelp: string;
    unreachable: string;
    loading: string;
    error: string;
    rateLimited: string;
    tooLong: string;
    retry: string;
  };
  section: { heading: string; text: string; open: string };
}

export const chat: Record<Lang, ChatContent> = {
  es: {
    launcher: 'Pregúntame',
    title: 'Pregunta sobre mi trabajo',
    intro:
      'Escribe una pregunta libre sobre mi trayectoria, mis proyectos, mi formación o mis publicaciones. Las respuestas se basan solo en el contenido de esta web y enlazan a las fuentes.',
    disclaimer: 'Las respuestas se construyen con fragmentos del contenido público de esta web. La conversación no se guarda.',
    suggestionsLabel: 'Para empezar',
    suggestions: [
      '¿Qué relación hay entre tu formación en ciencias del mar y tu trabajo con datos?',
      '¿Qué hiciste en el estudio del fletán negro?',
      '¿Qué proyectos tienes de ingeniería de datos?',
    ],
    inputLabel: 'Tu pregunta',
    placeholder: 'Escribe tu pregunta…',
    send: 'Enviar',
    close: 'Cerrar el chat',
    reset: 'Nueva conversación',
    counter: (n, max) => `${n} de ${max} caracteres`,
    you: 'Tú',
    assistant: 'Asistente',
    sources: 'Fuentes en esta web',
    states: {
      checking: 'Comprobando el servicio…',
      ready: 'Servicio disponible',
      unconfigured: 'El chat no está configurado en este entorno.',
      unconfiguredHelp:
        'El servicio del chat no está disponible ahora. Mientras tanto, puedes consultar los proyectos y la trayectoria.',
      unreachable: 'No se puede conectar con el servicio del chat. Inténtalo de nuevo en unos minutos.',
      loading: 'Buscando en el contenido de la web…',
      error: 'No se ha podido obtener una respuesta.',
      rateLimited: 'Has hecho muchas preguntas seguidas. Espera un momento antes de volver a preguntar.',
      tooLong: 'La pregunta es demasiado larga.',
      retry: 'Reintentar',
    },
    section: {
      heading: 'Pregúntame',
      text: 'En lugar de preguntas frecuentes, puedes escribir una pregunta libre y repreguntar. El asistente responde con el contenido de esta web y enlaza a las secciones que lo respaldan; si la información no basta, lo dice.',
      open: 'Abrir el chat',
    },
  },
  en: {
    launcher: 'Ask me',
    title: 'Ask about my work',
    intro:
      'Write any question about my background, projects, education or publications. Answers are based only on the content of this site and link to their sources.',
    disclaimer: 'Answers are built from passages of this site’s public content. The conversation is not stored.',
    suggestionsLabel: 'To get started',
    suggestions: [
      'How does your marine science background relate to your data work?',
      'What did you do in the Greenland halibut study?',
      'Which data engineering projects do you have?',
    ],
    inputLabel: 'Your question',
    placeholder: 'Type your question…',
    send: 'Send',
    close: 'Close the chat',
    reset: 'New conversation',
    counter: (n, max) => `${n} of ${max} characters`,
    you: 'You',
    assistant: 'Assistant',
    sources: 'Sources on this site',
    states: {
      checking: 'Checking the service…',
      ready: 'Service available',
      unconfigured: 'The chat is not configured in this environment.',
      unconfiguredHelp:
        'The chat service is not available right now. In the meantime, you can browse the projects and background.',
      unreachable: 'The chat service cannot be reached. Please try again in a few minutes.',
      loading: 'Searching the site content…',
      error: 'No answer could be obtained.',
      rateLimited: 'You have asked many questions in a row. Please wait a moment before asking again.',
      tooLong: 'The question is too long.',
      retry: 'Retry',
    },
    section: {
      heading: 'Ask me',
      text: 'Instead of a FAQ, you can write any question and ask follow-ups. The assistant answers from the content of this site and links to the sections that support it; if the information is not enough, it says so.',
      open: 'Open the chat',
    },
  },
};

/** Límite de caracteres por pregunta (el servidor aplica el mismo límite). */
export const CHAT_MAX_CHARS = 500;
