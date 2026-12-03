// Quiz inicial: descobre a área de tecnologia mais afinada com o aluno (9º ano).
// Linguagem leve, sem termos técnicos.

export type AreaKey = "front" | "back" | "data" | "sec" | "support" | "design";
export type DeviceTag = "mobile" | "web";

export interface CareerOption {
  text: string;
  emoji: string;
  area: AreaKey;
  tag?: DeviceTag;
}

export interface CareerQuestion {
  prompt: string;
  options: CareerOption[]; // 4 opções
}

export interface AreaProfile {
  key: AreaKey;
  /** Usado em "Olá, {greeting}!" */
  greeting: string;
  /** Nome curto da área */
  name: string;
  emoji: string;
  color: string; // hex
  tagline: string;
  description: string;
  does: string[];
  next: string;
}

export const CAREER_QUESTIONS: CareerQuestion[] = [
  {
    prompt: "O que você mais gosta de fazer no celular ou no computador?",
    options: [
      { emoji: "🎨", text: "Deixar tudo bonito e colorido", area: "design" },
      { emoji: "🧩", text: "Montar a tela de um app ou site", area: "front" },
      { emoji: "🔍", text: "Descobrir como as coisas funcionam por dentro", area: "back" },
      { emoji: "🛠️", text: "Ajudar alguém que está com problema", area: "support" },
    ],
  },
  {
    prompt: "Saiu um jogo novo! O que chama sua atenção primeiro?",
    options: [
      { emoji: "🌈", text: "Os desenhos, as cores e o estilo", area: "design" },
      { emoji: "👆", text: "Como os botões respondem ao toque", area: "front" },
      { emoji: "📊", text: "O placar, o ranking e as estatísticas", area: "data" },
      { emoji: "🕵️", text: "Se alguém consegue trapacear nele", area: "sec" },
    ],
  },
  {
    prompt: "Sua turma vai fazer um projeto. Qual vai ser o seu papel?",
    options: [
      { emoji: "✏️", text: "Desenhar como tudo vai ficar", area: "design" },
      { emoji: "⚙️", text: "Fazer a parte que ninguém vê, mas faz tudo funcionar", area: "back" },
      { emoji: "🔢", text: "Juntar números e descobrir padrões", area: "data" },
      { emoji: "🤝", text: "Ajudar quem travar e manter tudo funcionando", area: "support" },
    ],
  },
  {
    prompt: "Qual superpoder você escolheria?",
    options: [
      { emoji: "✨", text: "Criar qualquer coisa que as pessoas toquem na tela", area: "front" },
      { emoji: "🔮", text: "Ver padrões e prever o que vai acontecer", area: "data" },
      { emoji: "🦸", text: "Proteger as pessoas de perigos invisíveis", area: "sec" },
      { emoji: "🔧", text: "Consertar qualquer coisa quebrada", area: "support" },
    ],
  },
  {
    prompt: "Seu amigo não consegue entrar na própria conta. E agora?",
    options: [
      { emoji: "💬", text: "Explico passo a passo, com paciência", area: "support" },
      { emoji: "🛡️", text: "Confiro se alguém invadiu a conta dele", area: "sec" },
      { emoji: "🧠", text: "Penso em como o login funciona por trás", area: "back" },
      { emoji: "😊", text: "Penso em como a tela de entrar poderia ficar mais fácil", area: "design" },
    ],
  },
  {
    prompt: "Qual desses desafios parece mais divertido?",
    options: [
      { emoji: "🤖", text: "Ensinar um robô a reconhecer fotos de gatos", area: "data" },
      { emoji: "🔐", text: "Criar um cofre com senha impossível de adivinhar", area: "sec" },
      { emoji: "📱", text: "Fazer um site que se mexe quando você toca", area: "front" },
      { emoji: "🗄️", text: "Criar o “cérebro” que guarda os dados de um app", area: "back" },
    ],
  },
  {
    prompt: "Onde você mais gosta de usar tecnologia?",
    options: [
      { emoji: "📱", text: "No celular, em aplicativos", area: "front", tag: "mobile" },
      { emoji: "💻", text: "Em sites, no computador", area: "front", tag: "web" },
      { emoji: "🎮", text: "Em jogos e vídeos", area: "design" },
      { emoji: "🧪", text: "Em robôs e inteligência artificial", area: "data" },
    ],
  },
  {
    prompt: "Você achou um cadeado trancado na rua. O que faz?",
    options: [
      { emoji: "🔩", text: "Tento entender como ele funciona por dentro", area: "back" },
      { emoji: "💪", text: "Penso em como deixar ele ainda mais forte", area: "sec" },
      { emoji: "🖌️", text: "Imagino como deixá-lo mais bonito", area: "design" },
      { emoji: "🔎", text: "Procuro o dono para ajudar a abrir", area: "support" },
    ],
  },
];

export const AREA_PROFILES: Record<AreaKey, AreaProfile> = {
  front: {
    key: "front",
    greeting: "Desenvolvedor Front-end",
    name: "Front-end",
    emoji: "🧩",
    color: "#1368CE",
    tagline: "Você dá vida ao que as pessoas veem e tocam.",
    description:
      "O front-end cria as telas de sites e aplicativos: botões, menus, animações. É a parte que o usuário vê e usa.",
    does: ["Cria sites e apps", "Faz botões e telas funcionarem", "Pode ser Web ou Mobile (celular)"],
    next: "Que tal começar a criar uma página simples com HTML e CSS?",
  },
  back: {
    key: "back",
    greeting: "Desenvolvedor Back-end",
    name: "Back-end",
    emoji: "⚙️",
    color: "#46178F",
    tagline: "Você é o motor escondido que faz tudo funcionar.",
    description:
      "O back-end é a parte que ninguém vê: guarda informações, confere senhas e responde aos pedidos do app.",
    does: ["Guarda e organiza informações", "Cuida de logins e pagamentos", "Faz o app conversar com o resto do mundo"],
    next: "Que tal aprender lógica de programação, com Python ou JavaScript?",
  },
  data: {
    key: "data",
    greeting: "Cientista de Dados e IA",
    name: "Dados e IA",
    emoji: "🤖",
    color: "#26890C",
    tagline: "Você enxerga histórias escondidas nos números.",
    description:
      "Essa área analisa informações para descobrir padrões e ensina computadores a aprender, como em assistentes e recomendações de vídeos.",
    does: ["Descobre padrões em números", "Ensina máquinas a aprender", "Ajuda empresas a decidir melhor"],
    next: "Que tal explorar planilhas e gráficos para contar uma história com dados?",
  },
  sec: {
    key: "sec",
    greeting: "Guardião(ã) da Segurança Digital",
    name: "Segurança",
    emoji: "🛡️",
    color: "#E21B3C",
    tagline: "Você protege as pessoas no mundo digital.",
    description:
      "Quem trabalha com segurança evita golpes, protege senhas e descobre falhas antes que alguém mal-intencionado descubra.",
    does: ["Protege contas e dados", "Evita golpes e invasões", "Testa se os sistemas são fortes"],
    next: "Que tal aprender a criar senhas fortes e reconhecer golpes na internet?",
  },
  support: {
    key: "support",
    greeting: "Herói(ína) do Suporte",
    name: "Suporte",
    emoji: "🛠️",
    color: "#D89E00",
    tagline: "Você resolve problemas e deixa as pessoas mais tranquilas.",
    description:
      "O suporte ajuda pessoas e empresas a usarem a tecnologia: arruma computadores, redes e explica com paciência.",
    does: ["Conserta computadores e redes", "Ajuda quem está com dúvida", "Mantém tudo funcionando"],
    next: "Que tal montar e desmontar um computador com a ajuda do professor?",
  },
  design: {
    key: "design",
    greeting: "Designer UX/UI",
    name: "Design / UX",
    emoji: "🎨",
    color: "#D6338A",
    tagline: "Você faz a tecnologia ser bonita e fácil de usar.",
    description:
      "O designer pensa em como as pessoas se sentem ao usar um app: cores, desenhos e caminhos fáceis de seguir.",
    does: ["Desenha telas e logotipos", "Estuda o que as pessoas precisam", "Deixa tudo simples e agradável"],
    next: "Que tal desenhar a tela de um app que você gostaria de usar?",
  },
};

export const AREA_ORDER: AreaKey[] = ["front", "back", "data", "sec", "support", "design"];

export interface CareerResult {
  area: AreaKey;
  /** Saudação completa, ex.: "Desenvolvedor Front-end Mobile" */
  greeting: string;
  device?: DeviceTag;
  scores: Record<AreaKey, number>;
}

export function computeCareerResult(answers: CareerOption[]): CareerResult {
  const scores: Record<AreaKey, number> = {
    front: 0, back: 0, data: 0, sec: 0, support: 0, design: 0,
  };
  const lastHit: Record<AreaKey, number> = {
    front: 0, back: 0, data: 0, sec: 0, support: 0, design: 0,
  };
  answers.forEach((a, i) => {
    scores[a.area] += 1;
    lastHit[a.area] = i;
  });
  // Empate: vence quem atingiu a pontuação primeiro (último ponto mais cedo).
  const area = [...AREA_ORDER].sort(
    (a, b) => scores[b] - scores[a] || lastHit[a] - lastHit[b]
  )[0];
  const device =
    area === "front" ? answers.find((a) => a.tag)?.tag : undefined;
  const base = AREA_PROFILES[area].greeting;
  const greeting =
    area === "front" && device
      ? `${base} ${device === "mobile" ? "Mobile" : "Web"}`
      : base;
  return { area, greeting, device, scores };
}

export const CAREER_STORAGE_KEY = "ceti-career-area";

export interface StoredCareer {
  area: AreaKey;
  greeting: string;
}
