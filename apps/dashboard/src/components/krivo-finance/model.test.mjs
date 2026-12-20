import { test } from "node:test";
import assert from "node:assert/strict";
import { archiveDebt, calculateScenario, parseCents, toggleModule } from "./model.ts";
const debt = { id: "d", name: "Exemplo", scope: "personal", balance: 100000, payoffQuote: 90000, archived: false };
const scenario = { scope: "combined", debts: [debt], entries: [
  { id: "i", scope: "business", kind: "income", status: "confirmed", cents: 200000 },
  { id: "e", scope: "personal", kind: "expense", status: "confirmed", cents: 40000 },
  { id: "p", scope: "business", kind: "income", status: "possible", cents: 50000 },
  { id: "t", scope: "personal", kind: "transfer", status: "confirmed", cents: 30000 },
], openingCash: { personal: 10000, business: 20000 } };
test("centavos com vírgula e arredondamento exato", () => {
  assert.equal(parseCents("1991,07"), 199107);
  assert.equal(parseCents("0.01"), 1);
  assert.throws(() => parseCents("1.234,56"));
  assert.throws(() => parseCents("-2"));
});
test("consolidado exclui transferências e receita incerta", () => {
  const r = calculateScenario(scenario);
  assert.equal(r.cashBeforePayoff, 190000);
  assert.equal(r.cashAfterPayoff, 100000);
  assert.equal(r.estimatedDiscount, 10000);
});
test("pessoal não inclui receita profissional", () => {
  assert.equal(calculateScenario({ ...scenario, scope: "personal" }).cashAfterPayoff, -120000);
});
test("possíveis entram apenas quando habilitadas", () => {
  assert.equal(calculateScenario({ ...scenario, includePossible: true }).cashAfterPayoff, 150000);
});
test("arquivar dívida não altera histórico e exige saldo zero", () => {
  assert.throws(() => archiveDebt(debt));
  const paid = archiveDebt({ ...debt, balance: 0, payoffQuote: 0 });
  assert.equal(paid.archived, true);
  assert.equal(calculateScenario({ ...scenario, debts: [paid] }).debtBalance, 0);
});
test("ocultar módulo preserva os dados e permite restaurar", () => {
  const hidden = toggleModule([], "debts");
  assert.deepEqual(hidden, ["debts"]);
  assert.deepEqual(toggleModule(hidden, "debts"), []);
  assert.equal(calculateScenario(scenario).debtBalance, 100000);
});
test("receita estimada separa a taxa antes da conversão", async () => {
  const { estimateWork } = await import("./model.ts");
  assert.deepEqual(estimateWork(900, 1000, 1000, 5.5), { grossUsdCents: 15000, netUsdCents: 13500, estimatedBrlCents: 74250 });
});
