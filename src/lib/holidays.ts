// Feriados que o sistema reconhece sozinho: nacionais, do Rio Grande do Sul e de Porto Alegre.
// Só regras de data (sem banco de dados), para ficar fácil de testar.
//
// Fontes:
// - Nacionais: Lei 662/1949 e Lei 10.607/2002, mais a Consciência Negra (Lei 14.759/2023).
// - Estadual: 20 de setembro, "Data Magna" (Constituição do Estado do RS, art. 1º).
// - Municipal: Lei 3.033/1967 de Porto Alegre. Fixos: 2 de fevereiro e 2 de novembro.
//   Móveis: Sexta-feira da Paixão e Corpus Christi.
//
// NÃO entram (são pontos facultativos, não feriados): Carnaval, Quarta-feira de Cinzas,
// véspera de Natal e Ano Novo, Dia do Servidor Público. O aniversário de Porto Alegre
// (26 de março) também não é feriado. Se a loja fechar nesses dias, ou se sair um feriado
// decretado, lance um abono "Feriado ou folga" no relatório.
import { addDays } from "./time";

export type HolidayScope = "NATIONAL" | "STATE" | "MUNICIPAL";

export type Holiday = { date: string; name: string; scope: HolidayScope };

export const HOLIDAY_SCOPE_LABEL: Record<HolidayScope, string> = {
  NATIONAL: "Feriado nacional",
  STATE: "Feriado estadual (RS)",
  MUNICIPAL: "Feriado municipal (Porto Alegre)",
};

type FixedHoliday = {
  month: number;
  day: number;
  name: string;
  scope: HolidayScope;
  /** Primeiro ano em que vale (a Consciência Negra só virou nacional em 2024). */
  fromYear?: number;
};

const FIXED: FixedHoliday[] = [
  { month: 1, day: 1, name: "Confraternização Universal", scope: "NATIONAL" },
  { month: 2, day: 2, name: "Nossa Senhora dos Navegantes e Iemanjá", scope: "MUNICIPAL" },
  { month: 4, day: 21, name: "Tiradentes", scope: "NATIONAL" },
  { month: 5, day: 1, name: "Dia do Trabalho", scope: "NATIONAL" },
  { month: 9, day: 7, name: "Independência do Brasil", scope: "NATIONAL" },
  { month: 9, day: 20, name: "Data Magna do RS (Revolução Farroupilha)", scope: "STATE" },
  { month: 10, day: 12, name: "Nossa Senhora Aparecida", scope: "NATIONAL" },
  { month: 11, day: 2, name: "Finados", scope: "NATIONAL" },
  { month: 11, day: 15, name: "Proclamação da República", scope: "NATIONAL" },
  { month: 11, day: 20, name: "Consciência Negra", scope: "NATIONAL", fromYear: 2024 },
  { month: 12, day: 25, name: "Natal", scope: "NATIONAL" },
];

const pad = (n: number) => String(n).padStart(2, "0");

/** Domingo de Páscoa ("YYYY-MM-DD"), pelo algoritmo gregoriano de Meeus/Jones/Butcher. */
export function easterSunday(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${year}-${pad(month)}-${pad(day)}`;
}

const cache = new Map<number, Map<string, Holiday>>();

function holidayMap(year: number): Map<string, Holiday> {
  const cached = cache.get(year);
  if (cached) return cached;

  const all: Holiday[] = FIXED.filter((h) => !h.fromYear || year >= h.fromYear).map((h) => ({
    date: `${year}-${pad(h.month)}-${pad(h.day)}`,
    name: h.name,
    scope: h.scope,
  }));

  const easter = easterSunday(year);
  all.push(
    { date: addDays(easter, -2), name: "Sexta-feira Santa (Paixão de Cristo)", scope: "NATIONAL" },
    { date: addDays(easter, 60), name: "Corpus Christi", scope: "MUNICIPAL" },
  );

  // Se duas datas coincidirem, vale a primeira: a lista acima vai do mais geral para o mais local.
  const map = new Map<string, Holiday>();
  for (const h of all) if (!map.has(h.date)) map.set(h.date, h);
  cache.set(year, map);
  return map;
}

/** O feriado que cai na data ("YYYY-MM-DD"), ou null. */
export function holidayOn(date: string): Holiday | null {
  return holidayMap(Number(date.slice(0, 4))).get(date) ?? null;
}

/** Todos os feriados do ano, em ordem de data. */
export function holidaysInYear(year: number): Holiday[] {
  return [...holidayMap(year).values()].sort((a, b) => a.date.localeCompare(b.date));
}
