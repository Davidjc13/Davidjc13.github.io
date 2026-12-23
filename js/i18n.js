export const STORAGE_KEY = "portfolio_lang";
export const DEFAULT_LANG = "en";
export const SUPPORTED_LANGS = new Set(["en", "es"]);

export const TRANSLATIONS = {
  en: {
    meta: {
      title: "David Jiménez Castro — AI Engineer | LLMOps, Agentic Systems & AI QA",
      description:
        "AI Engineer specializing in LLMOps, Agentic Systems, AI QA, and production deployments on AWS, Azure, and Snowflake.",
      cvHref: "assets/CV-EN.pdf",
      cvDownload: "David_Jimenez_Castro_CV_EN.pdf",
    },
    skip: "Skip to main content",
    nav: {
      role: "AI Engineer · LLMOps",
      approach: "Approach",
      projects: "Projects",
      experience: "Experience",
      stack: "Tech Stack",
      education: "Education",
      contact: "Contact",
      menuAria: "Toggle navigation menu",
      langAria: "Language selector",
    },
    hero: {
      eyebrow: "AI ENGINEER · LLMOPS · AGENTIC SYSTEMS · AI QA",
      subtitle: "Production-ready Generative AI & Agentic Systems Engineering.",
      leadHtml:
        "I design, deploy, and validate generative AI and agentic systems in production on <strong>AWS, Azure, and Snowflake</strong>, combining Python engineering, automated CI/CD evaluation, security guardrails, and full observability.",
      ctaProjects: "View Projects",
      ctaCv: "Download CV",
      ctaContact: "Contact",
      meta1: "AWS, Azure & Snowflake",
      meta2: "LangGraph & Production RAG",
      meta3: "DeepEval, RAGAS & Langfuse",
    },
    approach: {
      kicker: "Engineering Approach",
      title: "How I Take AI to Production",
      desc: "From prototype to reliable system: an engineering lifecycle grounded in data rigor, measurable quality, and operability.",
      s1Title: "Data & Context",
      s1Body:
        "Reliable ingestion, modeling, and indexing on AWS S3, Azure Blob Storage & Snowflake (SQL, VARIANT, chunking, and hybrid retrieval) so models always work with traceable, up-to-date context.",
      s2Title: "Orchestration & Agents",
      s2Body:
        "Controlled multi-step workflows, RAG, and agentic pipelines in Python, LangGraph, and FastAPI with strict schemas, error handling, and structured outputs on AWS Bedrock & Azure AI Foundry.",
      s3Title: "Evaluation & Guardrails in CI/CD",
      s3Body:
        "Quality gated before every release using DeepEval, RAGAS, and Pytest in GitHub Actions/Jenkins, paired with AWS Guardrails & Azure Content Safety against hallucinations and security risks.",
      s4Title: "Observability & Operations",
      s4Body:
        "End-to-end monitoring of latency, token usage, cost, and agent traces with Langfuse, Kibana, CloudWatch, and Azure Monitor to iterate continuously on real production telemetry.",
    },
    projects: {
      kicker: "Selected Work",
      title: "Featured & Production Projects",
      desc: "Production AI systems, open-source systems engineering in Go, and applied research.",
      badgeProd: "Production",
      badgeCv: "Computer Vision & MLOps",
      badgeOpenSource: "Open Source · Go",
      badgeSystems: "Systems & Clean Architecture",
      badgeResearch: "MSc Thesis · Research",
      visitApp: "Visit app",
      viewGithub: "GitHub",
      eyesnroadDesc:
        "AI-powered application for automating road inventory management and pothole detection. Re-architected from a monolith to scalable cloud microservices while dramatically improving detection recall, precision, and inference throughput.",
      m1Label: "Pothole detection rate",
      m2Label: "Model precision",
      m3Label: "Inference per video min",
      oghDesc:
        "Lightweight, 100% pure-Go Windows desktop & fullscreen Console Mode meta-launcher unifying 9 game storefronts and cloud libraries. Built with Clean Architecture enforced by Go AST import tests, GPU-accelerated Gio (D3D11) UI, pure-Go SQLite, DPAPI-encrypted OAuth2/PKCE flows, direct Win32/COM adapters, and automated SHA-256 verified CI/CD releases.",
      oghM1Label: "Idle RAM footprint (pure Go)",
      oghM2Label: "Unified storefronts & cloud APIs",
      oghM3Value: "AST Tests",
      oghM3Label: "Clean Architecture enforced in CI",
      eyesdcarDesc:
        "Production computer vision system for automated vehicle damage assessment, built on containerized Python microservices with PyTorch, TensorFlow, FastAPI, PostgreSQL, and Kubernetes.",
      tfmTitle: "TFM-BMP-ID — Behavioral Biometrics Authentication",
      tfmDesc:
        "Master's Thesis developing a passive user authentication and identification system based on behavioral biometrics and smartphone interaction patterns using Deep Learning.",
    },
    experience: {
      kicker: "Career",
      title: "Professional Experience",
      desc: "Delivering production generative AI, agentic workflows, data pipelines, and scalable MLOps architectures.",
      ayesaPeriod: "July 2025 — Present",
      ayesaRole: "AI Engineer",
      ayesaB1Html:
        "Build and deploy production conversational <strong>RAG and agentic systems</strong> on <strong>AWS</strong> (Bedrock, S3, IAM, Guardrails) and <strong>Azure</strong> (AI Foundry, Blob Storage, Entra-ID, Content Safety).",
      ayesaB2Html:
        "Design <strong>data pipelines</strong> and analytical modeling/querying in <strong>Snowflake and SQL</strong> to power AI and enterprise workflows with traceable, clean data.",
      ayesaB3Html:
        "Established <strong>continuous AI QA &amp; evaluation</strong> using <strong>DeepEval and RAGAS</strong>, automating <strong>Pytest</strong> regression and guardrail suites inside <strong>CI/CD</strong> pipelines (GitHub Actions / Jenkins).",
      ayesaB4Html:
        "Implemented full production observability for token usage, cost, latency, and agent traces with <strong>Langfuse, Kibana, CloudWatch, and Azure Monitor</strong>.",
      ecaPeriod: "April 2024 — June 2025",
      ecaRole1: "AI Developer & MLOps",
      ecaRole1Dates: "Aug 2024 — Jun 2025",
      ecaRole2: "Intern AI Developer",
      ecaRole2Dates: "Apr 2024 — Sep 2024",
      ecaB1Html:
        "Led the migration from a monolithic architecture to <strong>scalable microservices</strong> on <strong>AWS and OVH</strong> using <strong>Docker and Kubernetes</strong>, improving scalability, maintainability, and deployment flexibility.",
      ecaB2Html:
        "Built end-to-end AI/ML pipelines covering data cleaning, correlation, and inference optimization for real-world production workloads.",
      ecaImpact1Html: "Detection: <strong>10% → 70%</strong>",
      ecaImpact2Html: "Precision: <strong>2% → 68%</strong>",
      ecaImpact3Html: "Inference: <strong>3 min → 66 s</strong> / video min",
    },
    stack: {
      kicker: "Capabilities",
      title: "Tech Stack",
      desc: "Organized across the four pillars required to build dependable production systems: generation, verification, cloud data infrastructure, and core software engineering.",
      c1Title: "Generative AI & Agents",
      c1Sub: "Orchestration, RAG & serving APIs",
      c2Title: "AI QA, Evaluation & Observability",
      c2Sub: "Automated evals, guardrails & telemetry",
      c3Title: "Cloud, Data & MLOps",
      c3Sub: "Data warehouses, containers & CI/CD",
      c4Title: "Software Engineering & Systems",
      c4Sub: "Backend services, native systems & APIs",
    },
    education: {
      kicker: "Background & Credentials",
      title: "Education & Certifications",
      desc: "Mathematical foundations paired with specialized graduate training in AI and ongoing cloud/LLMOps credentials.",
      viuDegree: "MSc in Artificial Intelligence",
      viuSchool: "Universidad Internacional de Valencia (VIU)",
      viuDates: "April 2025 — April 2026",
      viuDesc:
        "Specialized graduate training in Deep Learning, NLP, Computer Vision, and applied Machine Learning, focused on scalable, ethical, production-ready model deployment.",
      uexDegree: "BSc in Mathematics",
      uexSchool: "Universidad de Extremadura (UEx)",
      uexDates: "September 2018 — September 2024",
      uexDesc:
        "Rigorous training in algebra, mathematical analysis, statistics, operations research, and modeling — building a strong analytical mindset for complex engineering problems.",
      certsTitle: "Certifications",
      certsNote: "Verified credentials (click to view certificate)",
      certVerified: "Verify",
      certCompleted: "Completed",
      certDomCloud: "Cloud & AWS",
      certDomMlops: "MLOps",
      certDomSec: "LLM Security",
      certDomAgents: "Agentic AI",
      certDomRag: "Advanced RAG",
      certDomInfra: "Containers & Data",
      certDomDs: "Data Science",
      certDomAuto: "Cloud Automation",
    },
    closing: {
      aboutKicker: "Beyond the Terminal",
      aboutTitle: "About Me",
      aboutP1:
        "I am a mathematician turned AI Engineer who enjoys turning ambiguous, complex problems into clean, testable systems that hold up in production.",
      aboutP2:
        "Away from the laptop, I stay grounded through regular exercise, getting lost in a good book, learning out of pure curiosity without metrics, and listening to music that keeps work at a human pace.",
      int1: "Mathematics",
      int2: "Sport & Training",
      int3: "Reading",
      int4: "Music",
      contactKicker: "Get in Touch",
      contactTitle: "Contact",
      contactLead:
        "Open to discussing AI Engineering, LLMOps, agent evaluation, or interesting production challenges.",
      copyBtn: "Copy",
      sendEmail: "Send Email",
      downloadCv: "Download CV (PDF)",
      toastCopied: "Email copied to clipboard",
      toastPhoneCopied: "Phone number copied to clipboard",
      githubAria: "GitHub profile — Davidjc13",
      linkedinAria: "LinkedIn profile — David Jiménez Castro",
    },
    footer: {
      rights: "David Jiménez Castro",
      backToTop: "Back to top ↑",
    },
  },

  es: {
    meta: {
      title: "David Jiménez Castro — AI Engineer | LLMOps, Sistemas Agénticos y AI QA",
      description:
        "AI Engineer especializado en LLMOps, Sistemas Agénticos, AI QA y despliegues en producción sobre AWS, Azure y Snowflake.",
      cvHref: "assets/CV-ES.pdf",
      cvDownload: "David_Jimenez_Castro_CV_ES.pdf",
    },
    skip: "Saltar al contenido principal",
    nav: {
      role: "AI Engineer · LLMOps",
      approach: "Enfoque",
      projects: "Proyectos",
      experience: "Experiencia",
      stack: "Stack",
      education: "Formación",
      contact: "Contacto",
      menuAria: "Abrir o cerrar menú de navegación",
      langAria: "Selector de idioma",
    },
    hero: {
      eyebrow: "AI ENGINEER · LLMOPS · SISTEMAS AGÉNTICOS · AI QA",
      subtitle: "Ingeniería de IA Generativa y Sistemas Agénticos en producción.",
      leadHtml:
        "Diseño, despliego y valido soluciones de IA generativa y agentes en producción sobre <strong>AWS, Azure y Snowflake</strong>, uniendo ingeniería en Python, evaluación automatizada en CI/CD, guardrails de seguridad y observabilidad continua.",
      ctaProjects: "Ver proyectos",
      ctaCv: "Descargar CV",
      ctaContact: "Contactar",
      meta1: "AWS, Azure y Snowflake",
      meta2: "LangGraph y RAG en producción",
      meta3: "DeepEval, RAGAS y Langfuse",
    },
    approach: {
      kicker: "Enfoque de Ingeniería",
      title: "Cómo llevo la IA a producción",
      desc: "De prototipo a sistema confiable: un ciclo de ingeniería orientado a datos, calidad medible y operación.",
      s1Title: "Datos & Contexto",
      s1Body:
        "Ingesta, modelado e indexación fiable sobre AWS S3, Azure Blob Storage y Snowflake (SQL, VARIANT, chunking y recuperación híbrida) para que el modelo trabaje siempre con contexto trazable y actualizado.",
      s2Title: "Orquestación & Agentes",
      s2Body:
        "Flujos multi-paso, RAG y agentes controlados en Python, LangGraph y FastAPI con esquemas estrictos, gestión de errores y salidas estructuradas sobre AWS Bedrock y Azure AI Foundry.",
      s3Title: "Evaluación & Guardrails en CI/CD",
      s3Body:
        "Calidad validada antes de cada despliegue mediante DeepEval, RAGAS y Pytest en GitHub Actions/Jenkins, combinados con AWS Guardrails y Azure Content Safety contra alucinaciones y riesgos de seguridad.",
      s4Title: "Observabilidad & Operación",
      s4Body:
        "Monitorización continua de latencia, consumo de tokens, costes y trazas de agentes extremo a extremo con Langfuse, Kibana, CloudWatch y Azure Monitor para iterar con telemetría real en producción.",
    },
    projects: {
      kicker: "Trabajo Destacado",
      title: "Proyectos Destacados y Producción",
      desc: "Sistemas de IA en producción, ingeniería de software y sistemas open-source en Go e investigación aplicada.",
      badgeProd: "Producción",
      badgeCv: "Visión Artificial & MLOps",
      badgeOpenSource: "Open Source · Go",
      badgeSystems: "Sistemas & Clean Architecture",
      badgeResearch: "TFM · Investigación",
      visitApp: "Ver aplicación",
      viewGithub: "GitHub",
      eyesnroadDesc:
        "Aplicación impulsada por IA para automatizar la gestión de inventarios de carretera y la detección de baches. Migración de arquitectura monolítica a microservicios escalables en cloud, mejorando drásticamente detección, precisión y velocidad de inferencia.",
      m1Label: "Detección de baches",
      m2Label: "Precisión del modelo",
      m3Label: "Inferencia por min de vídeo",
      oghDesc:
        "Meta-launcher ligero para Windows escrito 100% en Go puro con modo escritorio y Console Mode a pantalla completa, unificando 9 tiendas y librerías en la nube. Diseñado con Clean Architecture validada automáticamente mediante tests AST de imports, UI acelerada por GPU con Gio (D3D11), SQLite en Go puro, tokens OAuth2/PKCE cifrados con DPAPI, adaptadores Win32/COM directos y releases verificadas con SHA-256.",
      oghM1Label: "Consumo RAM en reposo (Go puro)",
      oghM2Label: "Tiendas unificadas y APIs cloud",
      oghM3Value: "Tests AST",
      oghM3Label: "Clean Architecture validada en CI",
      eyesdcarDesc:
        "Sistema de visión artificial en producción para el peritaje automático de daños en vehículos, construido sobre microservicios en Python con PyTorch, TensorFlow, FastAPI, PostgreSQL y Kubernetes.",
      tfmTitle: "TFM-BMP-ID — Autenticación por Biometría Conductual",
      tfmDesc:
        "Trabajo de Fin de Máster centrado en un sistema de autenticación e identificación pasiva de usuarios mediante biometría conductual y patrones de interacción en smartphone con Deep Learning.",
    },
    experience: {
      kicker: "Trayectoria",
      title: "Experiencia Profesional",
      desc: "Construyendo soluciones de IA generativa, flujos agénticos, pipelines de datos y arquitecturas MLOps escalables.",
      ayesaPeriod: "Julio 2025 — Presente",
      ayesaRole: "AI Engineer / Desarrollador de IA",
      ayesaB1Html:
        "Desarrollo y despliegue en producción de sistemas conversacionales con <strong>RAG y arquitecturas agénticas</strong> sobre <strong>AWS</strong> (Bedrock, S3, IAM, Guardrails) y <strong>Azure</strong> (AI Foundry, Blob Storage, Entra-ID, Content Safety).",
      ayesaB2Html:
        "Diseño de <strong>pipelines de datos</strong> y modelado/explotación en <strong>Snowflake y SQL</strong> para alimentar soluciones de IA y negocio con integridad y trazabilidad.",
      ayesaB3Html:
        "Evaluación continua de calidad con <strong>DeepEval y RAGAS</strong>, integrando testing automatizado con <strong>Pytest</strong> en pipelines de <strong>CI/CD</strong> (GitHub Actions / Jenkins).",
      ayesaB4Html:
        "Monitorización integral de costes, consumo de tokens, latencia y trazas de agentes en producción mediante <strong>Langfuse, Kibana, CloudWatch y Azure Monitor</strong>.",
      ecaPeriod: "Abril 2024 — Junio 2025",
      ecaRole1: "AI Developer & MLOps",
      ecaRole1Dates: "Ago 2024 — Jun 2025",
      ecaRole2: "Intern AI Developer",
      ecaRole2Dates: "Abr 2024 — Sep 2024",
      ecaB1Html:
        "Lideré la migración de una arquitectura monolítica a <strong>microservicios escalables</strong> en <strong>AWS y OVH</strong> con <strong>Docker y Kubernetes</strong>, mejorando escalabilidad, mantenibilidad y velocidad de despliegue.",
      ecaB2Html:
        "Diseño de pipelines de IA/ML, limpieza y correlación de datos, y optimización de inferencia en entornos de producción reales.",
      ecaImpact1Html: "Detección: <strong>10% → 70%</strong>",
      ecaImpact2Html: "Precisión: <strong>2% → 68%</strong>",
      ecaImpact3Html: "Inferencia: <strong>3 min → 66 s</strong> / min de vídeo",
    },
    stack: {
      kicker: "Capacidades",
      title: "Stack Tecnológico",
      desc: "Organizado en los cuatro pilares necesarios para construir sistemas fiables en producción: generación, verificación, infraestructura cloud/datos e ingeniería de software.",
      c1Title: "IA Generativa & Agentes",
      c1Sub: "Orquestación, RAG y APIs de servicio",
      c2Title: "AI QA, Evaluación & Observabilidad",
      c2Sub: "Evaluación automatizada, guardrails y telemetría",
      c3Title: "Cloud, Datos & MLOps",
      c3Sub: "Data warehouses, contenedores y CI/CD",
      c4Title: "Ingeniería de Software & Sistemas",
      c4Sub: "Servicios backend, sistemas nativos y APIs",
    },
    education: {
      kicker: "Base Académica y Credenciales",
      title: "Formación y Certificaciones",
      desc: "Base matemática sólida combinada con especialización de posgrado en IA y certificaciones en cloud y LLMOps.",
      viuDegree: "Máster en Inteligencia Artificial",
      viuSchool: "Universidad Internacional de Valencia (VIU)",
      viuDates: "Abril 2025 — Abril 2026",
      viuDesc:
        "Formación especializada en Deep Learning, NLP, visión artificial y machine learning aplicado, con enfoque práctico en despliegue escalable y ético en producción.",
      uexDegree: "Grado en Matemáticas",
      uexSchool: "Universidad de Extremadura (UEx)",
      uexDates: "Septiembre 2018 — Septiembre 2024",
      uexDesc:
        "Formación rigurosa en álgebra, análisis matemático, estadística, investigación operativa y modelización, desarrollando pensamiento analítico para resolver problemas complejos.",
      certsTitle: "Certificaciones",
      certsNote: "Credenciales verificables (clic para abrir el certificado)",
      certVerified: "Verificar",
      certCompleted: "Completada",
      certDomCloud: "Cloud & AWS",
      certDomMlops: "MLOps",
      certDomSec: "Seguridad LLM",
      certDomAgents: "IA Agéntica",
      certDomRag: "Advanced RAG",
      certDomInfra: "Contenedores & Datos",
      certDomDs: "Data Science",
      certDomAuto: "Automatización Cloud",
    },
    closing: {
      aboutKicker: "Más allá del código",
      aboutTitle: "Sobre mí",
      aboutP1:
        "Soy matemático convertido en AI Engineer, y disfruto transformando problemas complejos en sistemas claros, evaluables y sólidos en producción.",
      aboutP2:
        "Cuando cierro el portátil me mantienen con los pies en la tierra el deporte, perderme en un buen libro, seguir aprendiendo por pura curiosidad sin métricas y disfrutar de la música que devuelve el día a un ritmo más humano.",
      int1: "Matemáticas",
      int2: "Deporte",
      int3: "Lectura",
      int4: "Música",
      contactKicker: "Hablemos",
      contactTitle: "Contacto",
      contactLead:
        "Abierto a conversar sobre AI Engineering, LLMOps, evaluación de agentes o retos técnicos en producción.",
      copyBtn: "Copiar",
      sendEmail: "Enviar correo",
      downloadCv: "Descargar CV (PDF)",
      toastCopied: "Correo copiado al portapapeles",
      toastPhoneCopied: "Teléfono copiado al portapapeles",
      githubAria: "Perfil de GitHub — Davidjc13",
      linkedinAria: "Perfil de LinkedIn — David Jiménez Castro",
    },
    footer: {
      rights: "David Jiménez Castro",
      backToTop: "Volver arriba ↑",
    },
  },
};

function getNestedValue(obj, path) {
  return path.split(".").reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export function resolveInitialLang() {
  const params = new URLSearchParams(window.location.search);
  const fromQuery = (params.get("lang") || "").toLowerCase();
  if (SUPPORTED_LANGS.has(fromQuery)) {
    try {
      localStorage.setItem(STORAGE_KEY, fromQuery);
    } catch {}
    return fromQuery;
  }

  try {
    const saved = (localStorage.getItem(STORAGE_KEY) || "").toLowerCase();
    if (SUPPORTED_LANGS.has(saved)) return saved;
  } catch {}

  return DEFAULT_LANG;
}

export function applyTranslations(lang) {
  const safeLang = SUPPORTED_LANGS.has(lang) ? lang : DEFAULT_LANG;
  const dict = TRANSLATIONS[safeLang];

  document.documentElement.lang = safeLang;
  document.title = dict.meta.title;

  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute("content", dict.meta.description);

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const val = getNestedValue(dict, el.dataset.i18n);
    if (typeof val === "string") el.textContent = val;
  });

  document.querySelectorAll("[data-i18n-html]").forEach((el) => {
    const val = getNestedValue(dict, el.dataset.i18nHtml);
    if (typeof val === "string") el.innerHTML = val;
  });

  document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    const val = getNestedValue(dict, el.dataset.i18nAria);
    if (typeof val === "string") el.setAttribute("aria-label", val);
  });

  document.querySelectorAll("[data-cv-link]").forEach((el) => {
    el.setAttribute("href", dict.meta.cvHref);
    if (dict.meta.cvDownload) {
      el.setAttribute("download", dict.meta.cvDownload);
    }
  });

  document.querySelectorAll("[data-lang-btn]").forEach((btn) => {
    const active = btn.dataset.langBtn === safeLang;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", String(active));
  });

  try {
    localStorage.setItem(STORAGE_KEY, safeLang);
  } catch {}

  return safeLang;
}
