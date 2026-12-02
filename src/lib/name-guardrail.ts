import type { NameValidationResult } from "@/types/quiz";
import {
  BRAZILIAN_FIRST_NAMES,
  BRAZILIAN_SURNAMES,
  NAME_CONNECTORS,
} from "./brazilian-names-db";

// Hoisted RegExp & Sets for O(1) lookups (js-hoist-regexp, js-set-map-lookups)
const DIACRITICS_REGEX = /[\u0300-\u036f]/g;
const ALLOWED_CHARS_REGEX = /^[A-Za-zÀ-ÖØ-öø-ÿ\s'-]+$/;
const REPEATED_CHARS_REGEX = /(.)\1{2,}/i;
const MULTI_SPACE_REGEX = /\s+/g;

// Profanity tokens (normalized, without accents)
const PROFANITY_TOKENS: ReadonlySet<string> = new Set([
  "porra", "caralho", "karalho", "krl", "puta", "puto", "putaria", "merda",
  "foda", "foder", "fodase", "fudido", "fudida", "buceta", "boceta", "bct",
  "cu", "cuzao", "cuzinho", "viado", "veado", "bicha", "arrombado", "arrombada",
  "desgraca", "desgracado", "piroca", "piroka", "rola", "pau", "pica", "pika",
  "bosta", "corno", "corna", "vagabundo", "vagabunda", "xota", "xoxota", "chota",
  "boquete", "punheta", "cacete", "kacete", "fdp", "vsf", "pqp", "tnc", "vtnc",
  "otario", "otaria", "idiota", "imbecil", "retardado", "babaca", "trouxa",
  "bunda", "bundao", "rabo", "tesao", "gozar", "gozo", "sexo", "safado",
  "safada", "piranha", "vadia", "maconha", "cocaina", "crack", "nazi",
  "hitler", "stalin", "bolsonaro", "lula", "bct", "cuceta", "cuzin",
]);

// Classic Brazilian prank names, double-entendres, jokes, and non-name nicknames
// Checked BOTH as individual tokens and as space-stripped concatenated strings!
const PRANK_AND_CACOPHONY_PHRASES: readonly string[] = [
  "kukabeludo", "cucabeludo", "kukabeluda", "cucabeluda",
  "thomasturbando", "tomasturbando", "tomasturbano", "thomasturbano",
  "paulatejano", "paulatejando", "pauladentro", "paulanobre",
  "jacintopinto", "jacintoleite", "jacintofuro", "jacintopau",
  "oscaralho", "oscaralio",
  "simasturbo", "simasturbando",
  "deidecosta", "daydecosta",
  "beijaminarrola", "benjaminarrola", "benjaminarola",
  "sujirokimimame", "sugirokimimame",
  "jalinrabei", "jalinrabey",
  "evagina",
  "alanbida", "alambida",
  "giuseppecadura", "giusepecadura",
  "powerguido",
  "elmamaria",
  "tilambuco",
  "takanavara", "takamassa",
  "paulotejano", "paulotejando",
  "armandonascimento",
  "amandapinto",
  "lindaodaporra", "lindodaporra", "gostosodaporra",
  "genteboa", "caralegal", "vidaloka", "vidalouca",
  "zeninguem", "ninguem", "anonimo", "desconhecido",
  "semnome", "qualquercoisa", "qualquerum",
];

// Slang, adjectives, titles, and jokey words that are NOT real Brazilian names
const NON_NAME_SLANG: ReadonlySet<string> = new Set([
  "lindao", "lindona", "lindo", "linda", "gostoso", "gostosa", "gatao", "gatona",
  "feio", "feia", "gente", "boa", "bom", "mito", "lenda", "brabo", "braba",
  "cria", "malandro", "chefe", "patrao", "coringa", "joker", "sigma", "alpha",
  "beta", "skibidi", "noob", "pro", "hacker", "haker", "admin", "adm", "mod",
  "teste", "test", "usuario", "user", "jogador", "player", "visitante", "aluno",
  "aluna", "professor", "professora", "escola", "ceti", "kahoot", "bot",
  "fulano", "ciclano", "beltrano", "ninguem", "anonimo", "desconhecido",
  "kuka", "cuca", "beludo", "beluda", "cabeludo", "cabeluda", "pelado", "pelada",
  "careca", "gordo", "gorda", "magro", "magra", "baixinho", "altao", "nerdao",
  "nerd", "gamer", "otaku", "bobo", "boba", "doido", "doida", "louco", "louca",
  "maluco", "maluca", "rei", "rainha", "principe", "princesa", "deus", "deusa",
  "diabo", "capeta", "satan", "satanas", "demônio", "demonio", "zumbi",
  "batman", "superman", "naruto", "goku", "luffy", "messi", "neymar", "cr7",
  "pelé", "pele", "flamengo", "corinthians", "palmeiras", "vasco", "tricolor",
  "top", "show", "massa", "maneiro", "legal", "fera", "monstro", "monstra",
  "tubarao", "leaozinho", "gatinho", "gatinha", "cachorro", "cachorra",
  "pinto", // Blocked if used as first name or standalone; allowed ONLY as surname after valid non-prank first name
]);

function stripAccents(input: string): string {
  return input.normalize("NFD").replace(DIACRITICS_REGEX, "");
}

function normalizeLeet(input: string): string {
  return input
    .toLowerCase()
    .replace(/0/g, "o")
    .replace(/1/g, "i")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/5/g, "s")
    .replace(/7/g, "t")
    .replace(/@/g, "a")
    .replace(/\$/g, "s");
}

function titleCaseBrazilianName(raw: string): string {
  return raw
    .trim()
    .replace(MULTI_SPACE_REGEX, " ")
    .split(" ")
    .map((word, index) => {
      const lower = word.toLowerCase();
      if (index > 0 && NAME_CONNECTORS.has(lower)) {
        return lower;
      }
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

// Simple LRU-like cache for IBGE API lookups (server-cache-lru)
const ibgeCache = new Map<string, { found: boolean; frequency: number; ts: number }>();
const IBGE_CACHE_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours
const IBGE_CACHE_MAX_SIZE = 500;

async function lookupIbgeFirstName(
  normalizedFirstName: string
): Promise<{ ok: boolean; found: boolean; frequency: number }> {
  const cached = ibgeCache.get(normalizedFirstName);
  if (cached && Date.now() - cached.ts < IBGE_CACHE_TTL_MS) {
    return { ok: true, found: cached.found, frequency: cached.frequency };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(
      `https://servicodados.ibge.gov.br/api/v2/censos/nomes/${encodeURIComponent(
        normalizedFirstName
      )}`,
      {
        signal: controller.signal,
        headers: { Accept: "application/json" },
        cache: "no-store",
      }
    );
    clearTimeout(timer);

    if (!res.ok) {
      return { ok: false, found: false, frequency: 0 };
    }

    const data = (await res.json()) as Array<{
      nome?: string;
      res?: Array<{ frequencia?: number }>;
    }>;

    if (!Array.isArray(data) || data.length === 0) {
      if (ibgeCache.size >= IBGE_CACHE_MAX_SIZE) {
        const firstKey = ibgeCache.keys().next().value;
        if (firstKey) ibgeCache.delete(firstKey);
      }
      ibgeCache.set(normalizedFirstName, { found: false, frequency: 0, ts: Date.now() });
      return { ok: true, found: false, frequency: 0 };
    }

    const totalFrequency = (data[0]?.res ?? []).reduce(
      (sum, item) => sum + (item.frequencia ?? 0),
      0
    );

    // Require at least 50 occurrences in the Brazilian IBGE Census to filter rare typos/jokes
    const found = totalFrequency >= 50;
    if (ibgeCache.size >= IBGE_CACHE_MAX_SIZE) {
      const firstKey = ibgeCache.keys().next().value;
      if (firstKey) ibgeCache.delete(firstKey);
    }
    ibgeCache.set(normalizedFirstName, {
      found,
      frequency: totalFrequency,
      ts: Date.now(),
    });

    return { ok: true, found, frequency: totalFrequency };
  } catch {
    return { ok: false, found: false, frequency: 0 };
  }
}

export async function validateBrazilianName(
  rawInput: string,
  options?: { useIbgeApi?: boolean }
): Promise<NameValidationResult> {
  const useIbgeApi = options?.useIbgeApi ?? true;
  const trimmed = rawInput.trim().replace(MULTI_SPACE_REGEX, " ");

  if (!trimmed) {
    return {
      valid: false,
      normalizedName: "",
      code: "EMPTY",
      reason: "Digite seu nome real para participar do quiz.",
    };
  }

  // Check leet-normalized concatenated string first so numbers like "l1nd4o" or "kuk4belud0" are caught
  const leetStripped = stripAccents(normalizeLeet(trimmed)).replace(/[^a-z]/g, "");
  for (const phrase of PRANK_AND_CACOPHONY_PHRASES) {
    if (leetStripped.includes(phrase)) {
      return {
        valid: false,
        normalizedName: "",
        code: "PRANK_OR_SLANG",
        reason:
          "Ops! Apelidos, piadas ou trocadilhos não são permitidos. Use seu nome real.",
      };
    }
  }

  // Must contain only valid Portuguese name characters (no numbers or emojis)
  if (!ALLOWED_CHARS_REGEX.test(trimmed)) {
    return {
      valid: false,
      normalizedName: "",
      code: "INVALID_FORMAT",
      reason:
        "Use apenas letras do seu nome real (sem números, símbolos ou emojis).",
    };
  }

  const words = trimmed.split(" ");
  if (words.length > 3) {
    return {
      valid: false,
      normalizedName: "",
      code: "INVALID_FORMAT",
      reason:
        "Informe apenas seu primeiro nome ou Nome e Sobrenome (máximo 3 palavras).",
    };
  }

  const normalizedWords = words.map((w) =>
    stripAccents(w).toLowerCase().replace(/[^a-z]/g, "")
  );

  // Check every word for profanity, length, repeated letters, or slang
  for (let i = 0; i < normalizedWords.length; i++) {
    const w = normalizedWords[i];
    if (i > 0 && NAME_CONNECTORS.has(w)) {
      continue;
    }
    if (w.length < 2 || w.length > 20) {
      return {
        valid: false,
        normalizedName: "",
        code: "INVALID_FORMAT",
        reason: "Cada parte do nome deve ter entre 2 e 20 letras.",
      };
    }
    if (REPEATED_CHARS_REGEX.test(w)) {
      return {
        valid: false,
        normalizedName: "",
        code: "INVALID_FORMAT",
        reason: "Nome inválido. Evite letras repetidas em sequência.",
      };
    }
    if (PROFANITY_TOKENS.has(w)) {
      return {
        valid: false,
        normalizedName: "",
        code: "PROFANITY",
        reason:
          "Linguagem imprópria detectada. Este ambiente é escolar — use seu nome real.",
      };
    }
    // Check substring profanity for compound words like "porra" inside a word
    for (const bad of PROFANITY_TOKENS) {
      if (bad.length >= 4 && w.includes(bad)) {
        return {
          valid: false,
          normalizedName: "",
          code: "PROFANITY",
          reason:
            "Linguagem imprópria detectada. Este ambiente é escolar — use seu nome real.",
        };
      }
    }
    // Block slang/non-names (except valid surname "pinto" when NOT the first word)
    if (NON_NAME_SLANG.has(w) && !(i > 0 && w === "pinto")) {
      return {
        valid: false,
        normalizedName: "",
        code: "PRANK_OR_SLANG",
        reason:
          "Apelidos, gírias ou expressões como essa não são aceitos. Use seu nome real.",
      };
    }
  }

  // Last word cannot be a dangling connector like "João da"
  const lastWord = normalizedWords[normalizedWords.length - 1];
  if (NAME_CONNECTORS.has(lastWord)) {
    return {
      valid: false,
      normalizedName: "",
      code: "INVALID_FORMAT",
      reason: "Complete seu sobrenome ou informe apenas seu primeiro nome.",
    };
  }

  const firstName = normalizedWords[0];
  let firstNameValid = false;
  let source: "ibge" | "local_db" = "local_db";
  let ibgeFrequency: number | undefined;

  // Validate first name against IBGE API (with local dictionary fallback)
  if (useIbgeApi) {
    const ibge = await lookupIbgeFirstName(firstName);
    if (ibge.ok) {
      if (ibge.found) {
        firstNameValid = true;
        source = "ibge";
        ibgeFrequency = ibge.frequency;
      } else if (BRAZILIAN_FIRST_NAMES.has(firstName)) {
        // Known curated Brazilian name (e.g. accented/compound variant)
        firstNameValid = true;
        source = "local_db";
      }
    } else if (BRAZILIAN_FIRST_NAMES.has(firstName)) {
      // Offline / IBGE timeout fallback
      firstNameValid = true;
      source = "local_db";
    }
  } else if (BRAZILIAN_FIRST_NAMES.has(firstName)) {
    firstNameValid = true;
    source = "local_db";
  }

  if (!firstNameValid) {
    return {
      valid: false,
      normalizedName: "",
      code: "NOT_REAL_NAME",
      reason: `"${words[0]}" não foi encontrado na base de nomes brasileiros do IBGE. Digite seu primeiro nome real.`,
    };
  }

  // If user provided a second/third word (compound first name or surname), validate it too!
  for (let i = 1; i < normalizedWords.length; i++) {
    const part = normalizedWords[i];
    if (NAME_CONNECTORS.has(part)) continue;

    const isKnownSurnameOrName =
      BRAZILIAN_SURNAMES.has(part) || BRAZILIAN_FIRST_NAMES.has(part);

    if (!isKnownSurnameOrName) {
      // Optionally check IBGE in case it's a less common second given name (e.g. "Maria Clara" / "João Vitor")
      let validSecond = false;
      if (useIbgeApi) {
        const ibgeSecond = await lookupIbgeFirstName(part);
        if (ibgeSecond.ok && ibgeSecond.found && ibgeSecond.frequency >= 200) {
          validSecond = true;
        }
      }
      if (!validSecond) {
        return {
          valid: false,
          normalizedName: "",
          code: "NOT_REAL_NAME",
          reason: `"${words[i]}" não foi reconhecido como nome ou sobrenome brasileiro válido. Tente usar apenas seu primeiro nome ou um sobrenome comum.`,
        };
      }
    }
  }

  return {
    valid: true,
    normalizedName: titleCaseBrazilianName(trimmed),
    source,
    ibgeFrequency,
    code: "OK",
  };
}
