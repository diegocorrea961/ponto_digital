// Rode com:  npm test
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { evaluateDay } from "./schedule";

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
  date: "2026-12-22",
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

describe("folga com banco de horas (COMPENSATED)", () => {
  it("não é falta, mas desconta a jornada inteira do saldo", () => {
    const r = evaluateDay({ ...base, dayOff: "COMPENSATED" });
    assert.equal(r.absent, false);
    assert.equal(r.expected, 480);
    assert.equal(r.balance, -480);
  });

  it("dia normal sem batida segue sendo falta, com o mesmo desconto", () => {
    const r = evaluateDay({ ...base, dayOff: undefined });
    assert.equal(r.absent, true);
    assert.equal(r.balance, -480);
  });

  it("em dia sem jornada (ex.: domingo) não desconta nada", () => {
    const r = evaluateDay({ ...base, scheduled: undefined, dayOff: "COMPENSATED" });
    assert.equal(r.absent, false);
    assert.equal(r.balance, 0);
  });

  it("dia futuro ainda não mexe no saldo", () => {
    const r = evaluateDay({ ...base, date: "2026-12-30", dayOff: "COMPENSATED" });
    assert.equal(r.balance, null);
    assert.equal(r.absent, false);
  });

  it("não muda o comportamento de feriado e atestado", () => {
    assert.equal(evaluateDay({ ...base, dayOff: "HOLIDAY" }).balance, 0);
    assert.equal(evaluateDay({ ...base, dayOff: "EXCUSED" }).balance, 0);
  });
});
