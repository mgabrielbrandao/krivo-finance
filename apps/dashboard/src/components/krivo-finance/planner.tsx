"use client";
import { useState, type FormEvent } from "react";
import { archiveDebt, calculateScenario, estimateWork, formatBRL, matchesScope, modules, parseCents, toggleModule, type Debt, type Entry, type LedgerScope, type ModuleId, type Scope } from "./model";

const panel = "border border-border p-4 sm:p-6 space-y-4";
const input = "w-full min-w-0 border border-border bg-background px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const button = "border border-border px-3 py-2 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const primary = button + " bg-primary text-primary-foreground hover:opacity-80";
const scopeLabel = { personal: "Pessoal", business: "Profissional", combined: "Consolidado" };
const zero = { personal: 0, business: 0 };
const dollars = (cents: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "USD" }).format(cents / 100);

function MoneyField({ label, name, initial = "", required = true }: { label: string; name: string; initial?: string; required?: boolean }) {
  return <label className="block space-y-1 text-sm">{label}<input className={input} name={name} defaultValue={initial} placeholder="0,00" inputMode="decimal" required={required} /></label>;
}
function ScopeField({ value }: { value: LedgerScope }) {
  return <label className="block space-y-1 text-sm">Ambiente<select name="scope" className={input} defaultValue={value}><option value="personal">Pessoal</option><option value="business">Profissional</option></select></label>;
}
function getScope(form: FormData): LedgerScope { return form.get("scope") === "business" ? "business" : "personal"; }
function Section({ name, children }: { name: string; children: React.ReactNode }) {
  return <section className={panel}><h2 className="text-lg font-medium">{name}</h2>{children}</section>;
}

export function KrivoPlanner() {
  const [scope, setScope] = useState<Scope>("combined");
  const [hidden, setHidden] = useState<ModuleId[]>([]);
  const [personalize, setPersonalize] = useState(false);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [openingCash, setOpeningCash] = useState(zero);
  const [includePossible, setIncludePossible] = useState(false);
  const [error, setError] = useState("");
  const [goal, setGoal] = useState(0);
  const [work, setWork] = useState<ReturnType<typeof estimateWork> | null>(null);
  const selected = scope === "business" ? "business" : "personal";
  const scenario = calculateScenario({ scope, debts, entries, openingCash, includePossible });
  const visible = (id: ModuleId) => !hidden.includes(id);
  const submit = (event: FormEvent<HTMLFormElement>, action: (form: FormData) => void) => {
    event.preventDefault();
    const form = event.currentTarget;
    try { action(new FormData(form)); setError(""); form.reset(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível calcular."); }
  };
  return <main className="mx-auto max-w-6xl space-y-6 pb-10 pt-6">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="text-3xl font-medium tracking-tight">Krivo Finance</h1><p className="mt-2 text-sm text-muted-foreground">Planejamento pessoal e profissional</p></div>
      <button className={button} type="button" aria-expanded={personalize} onClick={() => setPersonalize(!personalize)}>Personalizar painel</button>
    </header>
    <p className="border-l-2 border-border pl-3 text-sm text-muted-foreground">Simulador de desenvolvimento: os dados ficam apenas nesta sessão e não são gravados. Todos os valores são estimativas.</p>
    <div role="group" aria-label="Ambiente financeiro" className="flex flex-wrap gap-2">
      {(["personal", "business", "combined"] as const).map((item) => <button key={item} type="button" aria-pressed={scope === item} onClick={() => setScope(item)} className={scope === item ? primary : button}>{scopeLabel[item]}</button>)}
    </div>
    {personalize && <Section name="Módulos do painel"><div className="grid gap-3 sm:grid-cols-2">
      {modules.map((module) => <label className="flex items-center gap-2 text-sm" key={module.id}><input type="checkbox" checked={visible(module.id)} onChange={() => setHidden((previous) => toggleModule(previous, module.id))} />{module.label}</label>)}
    </div><p className="text-sm text-muted-foreground">Ocultar um módulo não exclui seus registros desta sessão.</p></Section>}
    {error && <p role="alert" className="border border-destructive p-3 text-sm text-destructive">{error}</p>}
    <section aria-label="Resumo do cenário" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {[["Receitas", scenario.income], ["Despesas", scenario.expenses], ["Dívida em aberto", scenario.debtBalance], ["Saldo após quitar tudo", scenario.cashAfterPayoff]].map(([label, amount]) => <div key={label} className="border border-border p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-3 break-words text-2xl font-medium tabular-nums">{formatBRL(Number(amount))}</p></div>)}
    </section>
    <div className="grid gap-4 xl:grid-cols-2">
      {visible("cashflow") && <Section name="Receitas e despesas">
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => submit(e, (f) => { const cents = parseCents(String(f.get("amount"))); const target = getScope(f); setOpeningCash((previous) => ({ ...previous, [target]: cents })); })}>
          <ScopeField key={selected} value={selected} /><MoneyField label="Saldo inicial (R$)" name="amount" /><button className={button} type="submit">Definir saldo inicial</button>
        </form>
        <p className="text-sm text-muted-foreground">Pessoal: {formatBRL(openingCash.personal)} · Profissional: {formatBRL(openingCash.business)}</p>
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => submit(e, (f) => {
          const cents = parseCents(String(f.get("amount"))); const kind = f.get("kind") === "expense" ? "expense" : "income";
          const entry: Entry = { id: crypto.randomUUID(), scope: getScope(f), kind, cents, status: f.get("status") === "possible" ? "possible" : "confirmed" };
          setEntries((previous) => [...previous, entry]);
        })}>
          <ScopeField key={selected} value={selected} />
          <label className="block space-y-1 text-sm">Tipo<select className={input} name="kind"><option value="income">Receita</option><option value="expense">Despesa</option></select></label>
          <MoneyField label="Valor (R$)" name="amount" />
          <label className="block space-y-1 text-sm">Cenário<select className={input} name="status"><option value="confirmed">Confirmado</option><option value="possible">Possível</option></select></label>
          <button className={primary} type="submit">Adicionar lançamento</button>
        </form>
        <label className="flex gap-2 text-sm"><input type="checkbox" checked={includePossible} onChange={(e) => setIncludePossible(e.target.checked)} />Incluir valores possíveis</label>
        <ul className="divide-y divide-border">{entries.filter((entry) => matchesScope(scope, entry.scope)).map((entry) => <li className="flex flex-wrap justify-between gap-2 py-2 text-sm" key={entry.id}><span>{scopeLabel[entry.scope]} · {entry.kind === "income" ? "Receita" : "Despesa"} · {entry.status === "confirmed" ? "Confirmado" : "Possível"}{entry.settlementDebtId ? " · Quitação simulada" : ""}</span><span className="flex items-center gap-2">{formatBRL(entry.cents)} {!entry.settlementDebtId && <button className={button} type="button" aria-label="Retirar lançamento da simulação" onClick={() => setEntries((previous) => previous.filter((item) => item.id !== entry.id))}>Retirar</button>}</span></li>)}</ul>
      </Section>}
      {visible("debts") && <Section name="Dívidas e quitação">
        <p className="text-sm">Cotação total: {formatBRL(scenario.payoffTotal)} · Diferença em relação ao saldo: {formatBRL(scenario.estimatedDiscount)}</p>
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => submit(e, (f) => {
          const balance = parseCents(String(f.get("balance"))); const quote = String(f.get("quote")).trim(); const payoffQuote = quote ? parseCents(quote) : balance;
          const name = String(f.get("name")).trim(); if (!name) throw new Error("Informe o nome da dívida.");
          if (balance === 0 && payoffQuote !== 0) throw new Error("Dívida quitada precisa ter cotação zero.");
          const debt: Debt = { id: crypto.randomUUID(), name, balance, payoffQuote, scope: getScope(f), archived: false };
          setDebts((previous) => [...previous, debt]);
        })}>
          <ScopeField key={selected} value={selected} />
          <label className="block space-y-1 text-sm">Credor<input className={input} name="name" maxLength={80} required /></label>
          <MoneyField label="Saldo devedor (R$)" name="balance" /><MoneyField label="Cotação de quitação (R$, opcional)" name="quote" required={false} />
          <button className={primary} type="submit">Adicionar dívida</button>
        </form>
        {debts.filter((d) => matchesScope(scope, d.scope)).length === 0 && <p className="text-sm text-muted-foreground">Nenhuma dívida neste ambiente.</p>}
        <ul className="divide-y divide-border">{debts.filter((d) => matchesScope(scope, d.scope)).map((d) => <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><div><p className="font-medium break-all">{d.name}</p><p className="text-muted-foreground">{scopeLabel[d.scope]} · {d.archived ? "Arquivada" : formatBRL(d.balance)}</p></div><div className="flex flex-wrap gap-2">{d.archived ? <button type="button" className={button} onClick={() => setDebts((previous) => previous.map((item) => item.id === d.id ? { ...item, archived: false } : item))}>Restaurar</button> : d.balance === 0 ? <button type="button" className={button} onClick={() => setDebts((previous) => previous.map((item) => item.id === d.id ? archiveDebt(item) : item))}>Arquivar</button> : <><span>Quitar: {formatBRL(d.payoffQuote)}</span><button type="button" className={button} onClick={() => { const entry: Entry = { id: crypto.randomUUID(), scope: d.scope, kind: "expense", status: "confirmed", cents: d.payoffQuote, settlementDebtId: d.id }; setEntries((previous) => [...previous, entry]); setDebts((previous) => previous.map((item) => item.id === d.id ? { ...item, balance: 0, payoffQuote: 0 } : item)); }}>Simular quitação</button></>}{!entries.some((entry) => entry.settlementDebtId === d.id) && <button type="button" className={button} aria-label={`Retirar ${d.name} da simulação`} onClick={() => setDebts((previous) => previous.filter((item) => item.id !== d.id))}>Retirar</button>}</div></li>)}</ul>
      </Section>}
      {visible("work") && <Section name="Trabalhos e faturamento">
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => submit(e, (f) => {
          const hours = parseCents(String(f.get("hours"))) / 100; const exchange = parseCents(String(f.get("fx"))) / 100;
          setWork(estimateWork(Math.round(hours * 60), parseCents(String(f.get("rate"))), parseCents(String(f.get("fee"))), exchange));
        })}>
          <MoneyField label="Horas previstas" name="hours" initial="15" /><MoneyField label="Valor/hora (USD)" name="rate" initial="10" />
          <MoneyField label="Comissão (%)" name="fee" initial="10" /><MoneyField label="Câmbio (R$/USD)" name="fx" initial="" />
          <button type="submit" className={primary}>Calcular faturamento</button>
        </form>
        {work && <div className="space-y-2 text-sm"><p>Bruto: {dollars(work.grossUsdCents)} · Líquido: {dollars(work.netUsdCents)}</p><p className="text-xl tabular-nums">{formatBRL(work.estimatedBrlCents)}</p><button className={button} type="button" onClick={() => {const entry: Entry = { id: crypto.randomUUID(), scope: "business", kind: "income", cents: work.estimatedBrlCents, status: "possible" }; setEntries((previous) => [...previous, entry]);setWork(null);}}>Incluir como receita possível</button></div>}
      </Section>}
      {visible("goals") && <Section name="Meta financeira">
        <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => submit(e, (f) => setGoal(parseCents(String(f.get("goal")))))}><MoneyField label="Valor desejado (R$)" name="goal" /><button className={primary} type="submit">Definir meta</button></form>
        {goal > 0 ? <div className="space-y-2"><p className="text-sm">Faltam {formatBRL(Math.max(0, goal - Math.max(0, scenario.cashAfterPayoff)))} para a meta de {formatBRL(goal)}.</p><progress className="w-full accent-primary" value={Math.min(goal, Math.max(0, scenario.cashAfterPayoff))} max={goal} aria-label="Progresso projetado após quitação" /></div> : <p className="text-sm text-muted-foreground">Defina uma meta para acompanhar o saldo projetado após a quitação.</p>}
      </Section>}
    </div>
  </main>;
}
