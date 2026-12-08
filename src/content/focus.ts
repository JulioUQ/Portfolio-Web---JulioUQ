import type { Lang } from '../i18n/routes';
import type { Related } from './background';
import { links } from './links';

/**
 * Tres focos destacados de la portada, entre la cabecera y el catálogo completo.
 * Cada foco declara qué tipo de trabajo es (publicación científica, TFM o curso propio)
 * y solo afirma lo que recogen el artículo, el repositorio o la web del curso.
 * Fuentes: casos de esta web, README de los repositorios y figura pública del TFM.
 */

export interface FocusFact {
  label: string;
  value: string;
}

export interface FocusStage {
  step: string;
  title: string;
  course: string;
  learn: string;
  exercises: string;
  tools: string[];
  links: Related[];
}

export interface FocusModule {
  id: string;
  /** Etiqueta de categoría (el foco). */
  category: string;
  /** Tipo de trabajo, para distinguir publicación, TFM y curso propio. */
  type: string;
  title: string;
  summary: string;
  facts: FocusFact[];
  /** Resultado respaldado por la fuente citada, separado de la descripción. */
  result?: { heading: string; text: string; source: string };
  /** `source`: enlace de atribución que se muestra en el pie de la figura. */
  visual: { alt: string; caption: string; source?: { label: string; href: string } };
  sources: Related[];
  detail: Related & { hint?: string };
}

export interface FocusContent {
  heading: string;
  intro: string;
  sourcesLabel: string;
  halibut: FocusModule & { map: { regions: Record<'nwas' | 'eg' | 'ice' | 'neas', string>; populations: string; link: string } };
  survival: FocusModule;
  path: FocusModule & {
    stagesLabel: string;
    learnLabel: string;
    exercisesLabel: string;
    toolsLabel: string;
    stages: FocusStage[];
  };
}

export const focus: Record<Lang, FocusContent> = {
  es: {
    heading: 'Tres focos de trabajo',
    intro:
      'Una investigación publicada, el trabajo académico principal y una ruta de aprendizaje propia. Todos los proyectos siguen en el catálogo de más abajo.',
    sourcesLabel: 'Fuentes',
    halibut: {
      id: 'foco-investigacion',
      category: 'Investigación aplicada',
      type: 'Publicación científica · revisada por pares',
      title: 'Estructura poblacional del fletán negro en el Atlántico Norte',
      summary:
        'Modelos de espacio de estados (MARSS) sobre campañas científicas de cuatro regiones para comprobar si los límites de gestión coinciden con la estructura de las poblaciones.',
      facts: [
        { label: 'Autoría', value: 'Primer autor y autor de correspondencia (siete autores)' },
        { label: 'Artículo', value: 'Fisheries Management and Ecology, 2023' },
        { label: 'Método', value: 'MARSS · 4 regiones · 1996–2019' },
      ],
      result: {
        heading: 'Resultado del artículo',
        text: 'Los modelos mejor respaldados agrupan Islandia y el talud noruego en una misma población, lo que apoya una posible conexión entre ambas regiones. Groenlandia suroriental queda separada.',
        source: 'Úbeda et al. (2023)',
      },
      visual: {
        alt: 'Esquema del Atlántico Norte con cuatro regiones de campaña. Groenlandia occidental y Ártico canadiense, Groenlandia suroriental, e Islandia unida al talud noruego forman tres poblaciones.',
        caption: 'Hipótesis 3, la mejor respaldada en el artículo: cada color es una población estimada. Esquema sin escala.',
      },
      map: {
        regions: {
          nwas: 'Groenl. occ. y Ártico canadiense',
          eg: 'Groenlandia SE',
          ice: 'Islandia',
          neas: 'Talud noruego',
        },
        populations: 'Poblaciones estimadas',
        link: 'Abrir el caso del fletán negro',
      },
      sources: [
        { label: 'Artículo (DOI)', href: links.article2023 },
        { label: 'Repositorio', href: links.repoMarss },
        { label: 'Figura de las hipótesis', route: 'halibut', hash: 'metodo' },
      ],
      detail: { label: 'Ver el caso completo', route: 'halibut' },
    },
    survival: {
      id: 'foco-tfm',
      category: 'Proyecto académico principal',
      type: 'Trabajo de Fin de Máster (TFM) · Máster Universitario en Ciencia de Datos',
      title: 'Supervivencia en cáncer de mama y pulmón',
      summary:
        'Compara cuatro enfoques de análisis de supervivencia sobre cohortes públicas de cBioPortal y comprueba si un modelo entrenado en una cohorte funciona en otra.',
      facts: [
        { label: 'Cohortes', value: 'METABRIC y TCGA-BRCA (mama) · MSK-NSCLC 2022 (pulmón, caso de estudio)' },
        { label: 'Modelos', value: 'Kaplan-Meier · Cox-LASSO · Random Survival Forest · DeepSurv' },
        { label: 'Validación', value: 'Externa entre cohortes: entrenar en METABRIC y evaluar en TCGA-BRCA, y al revés' },
      ],
      result: {
        heading: 'Resultado documentado en el repositorio',
        text: 'Evaluación interna en METABRIC (cáncer de mama): con la partición de test reservada de esa cohorte (n = 397), Random Survival Forest obtiene un C‑index de 0,706 frente a 0,676 de Cox‑LASSO. El C‑index mide si el modelo ordena bien qué pacientes tienen antes el evento (0,5 equivale al azar; 1, a un orden perfecto). No es la validación externa de la figura.',
        source: 'README del repositorio',
      },
      visual: {
        alt: 'Curvas de Kaplan-Meier de dos grupos de riesgo, bajo y alto, con 547 pacientes cada uno. La curva de alto riesgo desciende antes y más que la de bajo riesgo a lo largo de unos 250 meses.',
        caption:
          'Validación externa: Random Survival Forest entrenado en METABRIC y aplicado a TCGA-BRCA, curvas de Kaplan-Meier por grupo de riesgo. Panel izquierdo de la figura original, sin modificar sus datos.',
        source: { label: 'Fuente: repositorio del TFM (km_risk_metabric_to_tcga_rsf.png)', href: links.figureSurvivalKm },
      },
      sources: [
        { label: 'Repositorio', href: links.repoSurvival },
        { label: 'Memoria del TFM (PDF)', href: links.memoriaSurvival },
        { label: 'Figura original', href: links.figureSurvivalKm },
      ],
      detail: { label: 'Ver el proyecto en GitHub', href: links.repoSurvival },
    },
    path: {
      id: 'foco-ruta',
      category: 'Ruta de aprendizaje en datos',
      type: 'Cursos de elaboración propia · material educativo, no titulaciones',
      title: 'De la estadística al deep learning',
      summary:
        'Tres libros web en español que he escrito y publicado. Cada uno continúa donde termina el anterior y combina teoría, prácticas en Python y un proyecto integrador.',
      facts: [],
      visual: {
        alt: 'Línea de progreso en tres etapas: fundamentos estadísticos, métodos de machine learning y deep learning.',
        caption: '',
      },
      sources: [],
      detail: { label: 'Ver el caso del primer curso', route: 'course' },
      stagesLabel: 'Etapas de la ruta',
      learnLabel: 'Qué se aprende',
      exercisesLabel: 'Ejercicios',
      toolsLabel: 'Herramientas',
      stages: [
        {
          step: '1',
          title: 'Fundamentos estadísticos',
          course: 'Curso de Estadística Básica',
          learn: 'Estadística descriptiva, probabilidad, distribuciones, inferencia, correlación y regresión, ANOVA y pruebas no paramétricas.',
          exercises: 'Teoría con autoevaluación y prácticas en Jupyter con soluciones; proyecto integrador con datos de sueño.',
          tools: ['Python', 'SciPy', 'statsmodels', 'Quarto'],
          links: [
            { label: 'Curso web', href: links.siteCourse },
            { label: 'Repositorio', href: links.repoCourse },
          ],
        },
        {
          step: '2',
          title: 'Métodos de machine learning',
          course: 'Aprendizaje automático con Python',
          learn: 'Preparación de datos, reducción de dimensionalidad, agrupamiento, modelos supervisados y combinación de modelos.',
          exercises: 'Prácticas sobre accidentes de tráfico sintéticos con reglas fijadas de antemano; proyecto integrador evaluado una sola vez con un lote nuevo.',
          tools: ['scikit-learn', 'imbalanced-learn', 'UMAP', 'pandas'],
          links: [
            { label: 'Curso web', href: links.siteMlCourse },
            { label: 'Repositorio', href: links.repoMlCourse },
          ],
        },
        {
          step: '3',
          title: 'Deep learning y redes neuronales',
          course: 'Deep Learning con Python',
          learn: 'Redes neuronales y su entrenamiento, redes convolucionales y recurrentes, transformadores y modelos generativos.',
          exercises: 'Prácticas sobre una planta industrial sintética (sensores, imágenes de inspección y partes de mantenimiento); proyecto integrador que combina las tres fuentes.',
          tools: ['PyTorch', 'scikit-learn', 'Jupyter', 'Quarto'],
          links: [
            { label: 'Curso web', href: links.siteDlCourse },
            { label: 'Repositorio', href: links.repoDlCourse },
          ],
        },
      ],
    },
  },
  en: {
    heading: 'Three areas of focus',
    intro:
      'A published study, my main academic project and a learning path of my own. Every project is still in the catalogue below.',
    sourcesLabel: 'Sources',
    halibut: {
      id: 'focus-research',
      category: 'Applied research',
      type: 'Scientific publication · peer reviewed',
      title: 'Population structure of Greenland halibut in the North Atlantic',
      summary:
        'State-space models (MARSS) fitted to scientific surveys from four regions to test whether management boundaries match the structure of the populations.',
      facts: [
        { label: 'Authorship', value: 'First and corresponding author (seven authors)' },
        { label: 'Article', value: 'Fisheries Management and Ecology, 2023' },
        { label: 'Method', value: 'MARSS · 4 regions · 1996–2019' },
      ],
      result: {
        heading: 'Result reported in the article',
        text: 'The best-supported models group Iceland and the Norwegian slope into one population, supporting a possible connection between the two regions. Southeast Greenland remains separate.',
        source: 'Úbeda et al. (2023)',
      },
      visual: {
        alt: 'Diagram of the North Atlantic with four survey regions. West Greenland and the Canadian Arctic, Southeast Greenland, and Iceland joined with the Norwegian slope form three populations.',
        caption: 'Hypothesis 3, the best supported in the article: each colour is an estimated population. Not to scale.',
      },
      map: {
        regions: {
          nwas: 'W Greenland & Canadian Arctic',
          eg: 'SE Greenland',
          ice: 'Iceland',
          neas: 'Norwegian slope',
        },
        populations: 'Estimated populations',
        link: 'Open the Greenland halibut case study',
      },
      sources: [
        { label: 'Article (DOI)', href: links.article2023 },
        { label: 'Repository', href: links.repoMarss },
        { label: 'Hypotheses figure', route: 'halibut', hash: 'method' },
      ],
      detail: { label: 'Read the full case study', route: 'halibut' },
    },
    survival: {
      id: 'focus-thesis',
      category: 'Main academic project',
      type: 'Master’s thesis (TFM) · MSc in Data Science',
      title: 'Survival analysis in breast and lung cancer',
      summary:
        'Compares four survival analysis approaches on public cBioPortal cohorts and checks whether a model trained on one cohort works on another.',
      facts: [
        { label: 'Cohorts', value: 'METABRIC and TCGA-BRCA (breast) · MSK-NSCLC 2022 (lung, case study)' },
        { label: 'Models', value: 'Kaplan-Meier · Cox-LASSO · Random Survival Forest · DeepSurv' },
        { label: 'Validation', value: 'External, across cohorts: train on METABRIC and evaluate on TCGA-BRCA, and the other way round' },
      ],
      result: {
        heading: 'Result documented in the repository',
        text: 'Internal evaluation on METABRIC (breast cancer): on that cohort’s held-out test split (n = 397), Random Survival Forest reaches a C‑index of 0.706 against 0.676 for Cox‑LASSO. The C‑index measures how well the model ranks which patients experience the event first (0.5 is chance; 1 is a perfect ranking). It is not the external validation shown in the figure.',
        source: 'Repository README',
      },
      visual: {
        alt: 'Kaplan-Meier curves for two risk groups, low and high, with 547 patients each. The high-risk curve falls earlier and further than the low-risk curve over about 250 months.',
        caption:
          'External validation: Random Survival Forest trained on METABRIC and applied to TCGA-BRCA, Kaplan-Meier curves by risk group. Left panel of the original figure, data unchanged (labels in Spanish).',
        source: { label: 'Source: thesis repository (km_risk_metabric_to_tcga_rsf.png)', href: links.figureSurvivalKm },
      },
      sources: [
        { label: 'Repository', href: links.repoSurvival },
        { label: 'Thesis report (PDF, Spanish)', href: links.memoriaSurvival },
        { label: 'Original figure', href: links.figureSurvivalKm },
      ],
      detail: { label: 'View the project on GitHub', href: links.repoSurvival },
    },
    path: {
      id: 'focus-path',
      category: 'Learning path in data',
      type: 'Courses I wrote · educational material, not qualifications',
      title: 'From statistics to deep learning',
      summary:
        'Three Spanish-language web books that I wrote and published. Each one picks up where the previous one ends and combines theory, Python practice and a capstone project.',
      facts: [],
      visual: {
        alt: 'Three-stage progress line: statistical foundations, machine learning methods and deep learning.',
        caption: '',
      },
      sources: [],
      detail: { label: 'Read the first course’s case study', route: 'course' },
      stagesLabel: 'Path stages',
      learnLabel: 'What you learn',
      exercisesLabel: 'Exercises',
      toolsLabel: 'Tools',
      stages: [
        {
          step: '1',
          title: 'Statistical foundations',
          course: 'Basic Statistics course',
          learn: 'Descriptive statistics, probability, distributions, inference, correlation and regression, ANOVA and non-parametric tests.',
          exercises: 'Theory with self-assessment and Jupyter practice with solutions; capstone project on sleep data.',
          tools: ['Python', 'SciPy', 'statsmodels', 'Quarto'],
          links: [
            { label: 'Web course', href: links.siteCourse },
            { label: 'Repository', href: links.repoCourse },
          ],
        },
        {
          step: '2',
          title: 'Machine learning methods',
          course: 'Machine learning with Python',
          learn: 'Data preparation, dimensionality reduction, clustering, supervised models and model ensembles.',
          exercises: 'Practice on synthetic traffic accidents with rules fixed in advance; capstone project evaluated once on a fresh batch.',
          tools: ['scikit-learn', 'imbalanced-learn', 'UMAP', 'pandas'],
          links: [
            { label: 'Web course', href: links.siteMlCourse },
            { label: 'Repository', href: links.repoMlCourse },
          ],
        },
        {
          step: '3',
          title: 'Deep learning and neural networks',
          course: 'Deep Learning with Python',
          learn: 'Neural networks and how to train them, convolutional and recurrent networks, transformers and generative models.',
          exercises: 'Practice on a synthetic industrial plant (sensors, inspection images and maintenance reports); capstone project combining all three sources.',
          tools: ['PyTorch', 'scikit-learn', 'Jupyter', 'Quarto'],
          links: [
            { label: 'Web course', href: links.siteDlCourse },
            { label: 'Repository', href: links.repoDlCourse },
          ],
        },
      ],
    },
  },
};
