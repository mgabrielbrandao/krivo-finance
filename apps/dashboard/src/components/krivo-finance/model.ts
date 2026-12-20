// Financial planning uses integer cents, not floating point account balances.
export const scopes = ["personal", "business", "combined"] as const;
export type Scope = (typeof scopes)[number];
export type LedgerScope = Exclude<Scope, "combined">;
export const modules = [
  { id: "debts", label: "Dívidas e quitação" },
  { id: "cashflow", label: "Receitas e despesas" },
  { id: "goals", label: "Metas" },
  { id: "work", label: "Trabalhos e faturamento" },
] as const;
export type ModuleId = (typeof modules)[number]["id"];
export type Debt = { id: string; name: string; scope: LedgerScope; balance: number; payoffQuote: number; archived: boolean };
export type Entry = { id: string; scope: LedgerScope; kind: "income" | "expense" | "transfer"; status: "confirmed" | "possible"; cents: number; settlementDebtId?: string };
export type Scenario = { income: number; expenses: number; debtBalance: number; payoffTotal: number; estimatedDiscount: number; cashBeforePayoff: number; cashAfterPayoff: number };

export function parseCents(value: string) {
  // Accept decimal comma or dot, not ambiguous thousands separators.
  const normalized = value.trim().replace(",", ".");
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(normalized)) throw new Error("Informe um valor positivo com até duas casas decimais.");
  const [whole, fraction = ""] = normalized.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

export function formatBRL(cents: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);
}

export function matchesScope(scope: Scope, itemScope: LedgerScope) {
  return scope === "combined" || itemScope === scope;
}

function money(value: number) {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error("Valor financeiro inválido.");
  return value;
}

export function calculateScenario({
  scope, debts, entries, openingCash, includePossible = false,
}: {
  scope: Scope; debts: Debt[]; entries: Entry[]; openingCash: Record<LedgerScope, number>; includePossible?: boolean;
}): Scenario {
  const visible = debts.filter((d) => matchesScope(scope, d.scope) && !d.archived);
  const selected = entries.filter((e) => matchesScope(scope, e.scope) && e.kind !== "transfer" && (includePossible || e.status === "confirmed"));
  const sum = (values: number[]) => money(values.reduce((a, b) => a + money(b), 0));
  const income = sum(selected.filter((e) => e.kind === "income").map((e) => e.cents));
  const expenses = sum(selected.filter((e) => e.kind === "expense").map((e) => e.cents));
  const debtBalance = sum(visible.map((d) => d.balance));
  const payoffTotal = sum(visible.map((d) => d.payoffQuote));
  const start = scope === "combined" ? sum([openingCash.personal, openingCash.business]) : money(openingCash[scope]);
  const cashBeforePayoff = start + income - expenses;
  const cashAfterPayoff = cashBeforePayoff - payoffTotal;
  if (!Number.isSafeInteger(cashBeforePayoff) || !Number.isSafeInteger(cashAfterPayoff)) throw new Error("Saldo fora da precisão segura.");
  return { income, expenses, debtBalance, payoffTotal, estimatedDiscount: debtBalance - payoffTotal, cashBeforePayoff, cashAfterPayoff };
}

export function toggleModule(hidden: ModuleId[], module: ModuleId): ModuleId[] {
  return hidden.includes(module) ? hidden.filter((id) => id !== module) : [...hidden, module];
}

export function archiveDebt(debt: Debt): Debt {
  if (debt.balance !== 0) throw new Error("Somente dívidas com saldo zero podem ser arquivadas.");
  return { ...debt, archived: true };
}

export function estimateWork(minutes: number, hourlyUsdCents: number, feeBps: number, exchangeRate: number) {
  money(minutes); money(hourlyUsdCents); money(feeBps);
  if (feeBps > 10000 || !Number.isFinite(exchangeRate) || exchangeRate <= 0) throw new Error("Taxa inválida.");
  const gross = money(Math.round(minutes * hourlyUsdCents / 60));
  const net = gross - money(Math.round(gross * feeBps / 10000));
  return { grossUsdCents: gross, netUsdCents: net, estimatedBrlCents: money(Math.round(net * exchangeRate)) };
}
