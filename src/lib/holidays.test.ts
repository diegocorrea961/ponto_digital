// Rode com:  npm test
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { easterSunday, holidayOn, holidaysInYear } from "./holidays";
import { evaluateDay } from "./schedule";

describe("Páscoa", () => {
  it("bate com o calendário oficial", () => {
    const known: Record<number, string> = {
      2024: "2024-03-31",
      2025: "2025-04-20",
      2026: "2026-04-05",
      2027: "2027-03-28",
      2028: "2028-04-16",
      2030: "2030-04-21",
    };
    for (const [year, date] of Object.entries(known)) {
      assert.equal(easterSunday(Number(year)), date, `Páscoa de ${year}`);
    }
  });
});

describe("feriados de 2026", () => {
  const expected: [string, string, string][] = [
    ["2026-01-01", "Confraternização Universal", "NATIONAL"],
    ["2026-02-02", "Nossa Senhora dos Navegantes e Iemanjá", "MUNICIPAL"],
    ["2026-04-03", "Sexta-feira Santa (Paixão de Cristo)", "NATIONAL"],
    ["2026-04-21", "Tiradentes", "NATIONAL"],
    ["2026-05-01", "Dia do Trabalho", "NATIONAL"],
    ["2026-06-04", "Corpus Christi", "MUNICIPAL"],
    ["2026-09-07", "Independência do Brasil", "NATIONAL"],
    ["2026-09-20", "Data Magna do RS (Revolução Farroupilha)", "STATE"],
    ["2026-10-12", "Nossa Senhora Aparecida", "NATIONAL"],
    ["2026-11-02", "Finados", "NATIONAL"],
    ["2026-11-15", "Proclamação da República", "NATIONAL"],
    ["2026-11-20", "Consciência Negra", "NATIONAL"],
    ["2026-12-25", "Natal", "NATIONAL"],
  ];

  it("tem exatamente estes 13", () => {
    const list = holidaysInYear(2026).map((h) => [h.date, h.name, h.scope]);
    assert.deepEqual(list, expected);
  });

  it("o Natal de 2026 (sexta-feira) é reconhecido", () => {
    assert.equal(holidayOn("2026-12-25")?.name, "Natal");
  });

  it("pontos facultativos e datas comuns NÃO são feriado", () => {
    for (const date of [
      "2026-02-16", // Carnaval (segunda)
      "2026-02-17", // Carnaval (terça)
      "2026-02-18", // Quarta-feira de Cinzas
      "2026-03-26", // aniversário de Porto Alegre
      "2026-10-28", // Dia do Servidor Público
      "2026-12-24", // véspera de Natal
      "2026-12-31",
      "2026-12-26",
    ]) {
      assert.equal(holidayOn(date), null, date);
    }
  });
});

describe("outros anos", () => {
  it("a Consciência Negra só é nacional a partir de 2024", () => {
    assert.equal(holidayOn("2023-11-20"), null);
    assert.equal(holidayOn("2024-11-20")?.name, "Consciência Negra");
  });

  it("Sexta-feira Santa e Corpus Christi acompanham a Páscoa", () => {
    assert.equal(holidayOn("2027-03-26")?.name, "Sexta-feira Santa (Paixão de Cristo)");
    assert.equal(holidayOn("2027-05-27")?.name, "Corpus Christi");
    assert.equal(holidayOn("2025-04-18")?.name, "Sexta-feira Santa (Paixão de Cristo)");
    assert.equal(holidayOn("2025-06-19")?.name, "Corpus Christi");
  });
});

// A regra que o relatório usa: feriado vira o abono "HOLIDAY", que zera o previsto do dia.
describe("feriado no banco de horas", () => {
  const scheduled = {
    minutes: 480,
    start: null,
    end: null,
    lunchStart: null,
    lunchEnd: null,
    lunch: null,
    open: null,
    close: null,
  };
  const base = {
    date: "2026-12-25",
    today: "2026-12-26",
    tracked: true,
    scheduled,
    worked: 0,
    hasPunches: false,
    complete: false,
    entryAt: undefined,
    lunchInAt: undefined,
    exitAt: undefined,
  };

  it("sem feriado, dia de trabalho sem batida é falta (o que acontecia)", () => {
    const r = evaluateDay({ ...base, dayOff: undefined });
    assert.equal(r.absent, true);
    assert.equal(r.balance, -480);
  });

  it("com feriado, não é falta e não gera débito", () => {
    const r = evaluateDay({ ...base, dayOff: "HOLIDAY" });
    assert.equal(r.absent, false);
    assert.equal(r.expected, 0);
    assert.equal(r.balance, 0);
  });
});
