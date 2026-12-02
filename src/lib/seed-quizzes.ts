import type { Quiz } from "@/types/quiz";

export const SEED_QUIZZES: Quiz[] = [
  {
    id: "ceti-boas-vindas",
    title: "Conheça o CETI Helvídio Nunes!",
    description:
      "Descubra como funciona o Ensino Médio em Tempo Integral, os projetos, a estrutura e os diferenciais da nossa escola.",
    category: "Institucional",
    difficulty: "Fácil",
    accentColor: "#7C3AED",
    icon: "🎓",
    plays: 148,
    createdBy: "Equipe CETI Helvídio Nunes",
    createdAt: "2026-02-01T10:00:00.000Z",
    questions: [
      {
        id: "q1-1",
        text: "O que significa a sigla CETI no nome da nossa escola?",
        type: "multiple_choice",
        options: [
          "Centro Estadual de Tempo Integral",
          "Colégio Especial de Tecnologia Industrial",
          "Centro Educacional de Treinamento Intensivo",
          "Comunidade Escolar de Ensino Técnico",
        ],
        correctIndex: 0,
        timeLimit: 20,
        pointsMultiplier: 1,
        explanation:
          "CETI significa Centro Estadual de Tempo Integral — um modelo focado na formação completa do estudante, unindo base acadêmica, projetos e formação para o futuro!",
      },
      {
        id: "q1-2",
        text: "Além das disciplinas tradicionais, qual é um dos grandes pilares do Ensino em Tempo Integral no CETI?",
        type: "multiple_choice",
        options: [
          "Apenas provas escritas todos os dias",
          "Projeto de Vida, Eletivas e Protagonismo Juvenil",
          "Ficar o dia inteiro copiando quadros",
          "Aulas apenas no período noturno",
        ],
        correctIndex: 1,
        timeLimit: 20,
        pointsMultiplier: 1,
        explanation:
          "No CETI Helvídio Nunes, o estudante é protagonista: desenvolve seu Projeto de Vida, participa de eletivas, clubes e atividades práticas!",
      },
      {
        id: "q1-3",
        text: "No CETI Helvídio Nunes, os estudantes podem integrar o Ensino Médio com formação técnica e tecnológica.",
        type: "true_false",
        options: ["Verdadeiro", "Falso"],
        correctIndex: 0,
        timeLimit: 15,
        pointsMultiplier: 1,
        explanation:
          "Verdadeiro! A integração entre Ensino Médio e educação profissional/tecnológica prepara os jovens tanto para a universidade quanto para o mercado de trabalho.",
      },
      {
        id: "q1-4",
        text: "Qual destes benefícios faz parte da rotina de quem estuda em uma escola de Tempo Integral?",
        type: "multiple_choice",
        options: [
          "Acompanhamento pedagógico mais próximo e orientação de estudos",
          "Alimentação escolar balanceada ao longo do dia",
          "Mais tempo para laboratórios, esportes, cultura e projetos",
          "Todas as alternativas anteriores!",
        ],
        correctIndex: 3,
        timeLimit: 20,
        pointsMultiplier: 2,
        explanation:
          "Todas! O Tempo Integral oferece estrutura acolhedora, refeições, orientação de estudos e espaços para desenvolver talentos em ciência, arte e esporte.",
      },
      {
        id: "q1-5",
        text: "Qual é o principal objetivo da visita de hoje ao CETI Helvídio Nunes?",
        type: "multiple_choice",
        options: [
          "Aplicar uma prova surpresa valendo nota",
          "Apresentar nossa escola de forma interativa e dar as boas-vindas aos futuros alunos!",
          "Fazer apenas uma palestra longa sem interação",
          "Escolher a cor do muro da escola",
        ],
        correctIndex: 1,
        timeLimit: 15,
        pointsMultiplier: 1,
        explanation:
          "Seja muito bem-vindo(a)! Queremos que você conheça de perto a energia, os projetos e as oportunidades do CETI Helvídio Nunes.",
      },
    ],
  },
  {
    id: "ceti-tech-futuro",
    title: "Tecnologia, IA & Futuro Profissional",
    description:
      "Teste seus conhecimentos sobre programação, Inteligência Artificial, segurança digital e profissões do futuro!",
    category: "Tecnologia",
    difficulty: "Médio",
    accentColor: "#06B6D4",
    icon: "🚀",
    plays: 96,
    createdBy: "Laboratório de Inovação CETI",
    createdAt: "2026-02-05T10:00:00.000Z",
    questions: [
      {
        id: "q2-1",
        text: "Qual tecnologia permite que computadores aprendam padrões a partir de dados para gerar textos, imagens e previsões?",
        type: "multiple_choice",
        options: [
          "Bluetooth 2.0",
          "Inteligência Artificial (IA)",
          "Cabo HDMI",
          "Impressora matricial",
        ],
        correctIndex: 1,
        timeLimit: 20,
        pointsMultiplier: 1,
        explanation:
          "A Inteligência Artificial aprende com grandes volumes de dados e hoje está presente em saúde, educação, games, ciência e desenvolvimento de software.",
      },
      {
        id: "q2-2",
        text: "O que é 'Phishing' na internet?",
        type: "multiple_choice",
        options: [
          "Um jogo famoso de pescaria em 3D",
          "Um golpe que tenta enganar pessoas para roubar senhas ou dados",
          "Um aplicativo para editar fotos",
          "Uma velocidade de internet fibra ótica",
        ],
        correctIndex: 1,
        timeLimit: 20,
        pointsMultiplier: 1,
        explanation:
          "Phishing é uma tentativa de golpe via links ou mensagens falsas. Sempre desconfie de links estranhos e nunca compartilhe senhas!",
      },
      {
        id: "q2-3",
        text: "HTML, CSS e JavaScript são as três tecnologias fundamentais usadas para construir páginas da Web.",
        type: "true_false",
        options: ["Verdadeiro", "Falso"],
        correctIndex: 0,
        timeLimit: 15,
        pointsMultiplier: 1,
        explanation:
          "Verdadeiro! HTML estrutura o conteúdo, CSS cria o visual e as animações, e JavaScript dá interatividade — exatamente como esta plataforma!",
      },
      {
        id: "q2-4",
        text: "O que faz um algoritmo em programação?",
        type: "multiple_choice",
        options: [
          "É uma sequência lógica de passos para resolver um problema",
          "É uma peça física dentro do monitor",
          "É apenas o nome de uma rede social",
          "É um tipo de bateria recarregável",
        ],
        correctIndex: 0,
        timeLimit: 20,
        pointsMultiplier: 2,
        explanation:
          "Um algoritmo é como uma receita passo a passo: define exatamente o que o computador deve fazer para resolver uma tarefa.",
      },
    ],
  },
  {
    id: "ceti-enem-cultura",
    title: "Desafio ENEM & Cultura Geral",
    description:
      "Perguntas rápidas de Ciências, Geografia, História e curiosidades do Piauí e do Brasil para esquentar a mente!",
    category: "ENEM & Cultura",
    difficulty: "Desafiador",
    accentColor: "#F59E0B",
    icon: "⚡",
    plays: 112,
    createdBy: "Coordenação Pedagógica CETI",
    createdAt: "2026-02-10T10:00:00.000Z",
    questions: [
      {
        id: "q3-1",
        text: "Qual Parque Nacional no Piauí é Patrimônio Mundial da UNESCO e guarda um dos maiores acervos de pinturas rupestres do mundo?",
        type: "multiple_choice",
        options: [
          "Parque Nacional da Serra da Capivara",
          "Parque Nacional da Tijuca",
          "Parque Nacional dos Lençóis Maranhenses",
          "Parque Nacional do Iguaçu",
        ],
        correctIndex: 0,
        timeLimit: 20,
        pointsMultiplier: 1,
        explanation:
          "A Serra da Capivara, no Piauí, é um tesouro arqueológico mundial com vestígios milenares da presença humana nas Américas!",
      },
      {
        id: "q3-2",
        text: "Na Biologia, qual organela celular é conhecida como a 'usina de energia' da célula?",
        type: "multiple_choice",
        options: [
          "Ribossomo",
          "Mitocôndria",
          "Complexo de Golgi",
          "Lisossomo",
        ],
        correctIndex: 1,
        timeLimit: 20,
        pointsMultiplier: 1,
        explanation:
          "As mitocôndrias realizam a respiração celular e produzem ATP, a principal molécula de energia usada pelas células.",
      },
      {
        id: "q3-3",
        text: "A redação do ENEM exige um texto dissertativo-argumentativo com proposta de intervenção que respeite os direitos humanos.",
        type: "true_false",
        options: ["Verdadeiro", "Falso"],
        correctIndex: 0,
        timeLimit: 15,
        pointsMultiplier: 1,
        explanation:
          "Verdadeiro! No CETI Helvídio Nunes, trabalhamos oficinas de redação e simulados para preparar nossos alunos rumo à nota 1000.",
      },
      {
        id: "q3-4",
        text: "Qual planeta do Sistema Solar é conhecido como o 'Planeta Vermelho' por causa do óxido de ferro em seu solo?",
        type: "multiple_choice",
        options: ["Vênus", "Saturno", "Marte", "Mercúrio"],
        correctIndex: 2,
        timeLimit: 15,
        pointsMultiplier: 2,
        explanation:
          "Marte! A poeira rica em óxido de ferro (ferrugem) dá ao planeta sua coloração avermelhada característica.",
      },
    ],
  },
  {
    id: "ceti-mitos-verdades",
    title: "Vida no Tempo Integral: Mito ou Verdade?",
    description:
      "Tire todas as dúvidas sobre estudar em tempo integral com um quiz super dinâmico de Verdadeiro ou Falso!",
    category: "Vida Escolar",
    difficulty: "Fácil",
    accentColor: "#10B981",
    icon: "🌟",
    plays: 84,
    createdBy: "Grêmio & Protagonismo Juvenil",
    createdAt: "2026-02-12T10:00:00.000Z",
    questions: [
      {
        id: "q4-1",
        text: "Estudar em Tempo Integral significa apenas assistir aulas teóricas sem intervalo.",
        type: "true_false",
        options: ["Verdadeiro", "Falso"],
        correctIndex: 1,
        timeLimit: 15,
        pointsMultiplier: 1,
        explanation:
          "Falso! A rotina inclui momentos de descanso, refeições, oficinas práticas, clubes de interesse, esportes e convivência com os colegas.",
      },
      {
        id: "q4-2",
        text: "Nas disciplinas Eletivas, os estudantes podem escolher temas que combinam com seus interesses e talentos.",
        type: "true_false",
        options: ["Verdadeiro", "Falso"],
        correctIndex: 0,
        timeLimit: 15,
        pointsMultiplier: 1,
        explanation:
          "Verdadeiro! As eletivas permitem explorar robótica, comunicação, artes, empreendedorismo, esportes e muito mais.",
      },
      {
        id: "q4-3",
        text: "O 'Projeto de Vida' ajuda cada estudante a planejar seus sonhos pessoais, acadêmicos e profissionais.",
        type: "true_false",
        options: ["Verdadeiro", "Falso"],
        correctIndex: 0,
        timeLimit: 15,
        pointsMultiplier: 2,
        explanation:
          "Verdadeiro! No CETI Helvídio Nunes, cada jovem recebe apoio para transformar seus sonhos em metas concretas.",
      },
    ],
  },
];
