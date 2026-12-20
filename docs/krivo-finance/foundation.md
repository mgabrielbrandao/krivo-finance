# Krivo Finance — fundamentos

## Objetivo
Um produto próprio de gestão financeira pessoal e profissional, usando a base técnica do Midday. Preservar autoria, licença e histórico upstream. O fork é público: não incluir valores reais, extratos, tokens, chaves ou credenciais no Git.

## Entrega desta branch
- Dashboard responsivo de planejamento em `/krivo-finance`, dentro do layout autenticado do dashboard.
- Visões Pessoal, Profissional e Consolidado sobre cenários em BRL.
- Módulos alternáveis: dívidas, fluxo, trabalho e metas. Ocultar não apaga o estado.
- Saldo, receitas, despesas, cotação de quitação, simulação de pagamento e arquivamento de dívidas de saldo zero.
- Estimativa de trabalho USD, comissão percentual e câmbio informado; resultado opcional no cenário profissional.
- Cenários distinguindo lançamentos confirmados de possíveis.

### Verificação
Execute a partir da raiz com Node 24:
```sh
node --test apps/dashboard/src/components/krivo-finance/model.test.mjs
```
Os testes unitários cobrem centavos, filtros de escopo, exclusão de transferências do consolidado, receitas possíveis, arquivo, módulos e cálculo USD/BRL. A interface ainda precisa de build completo do monorepo e verificação real no navegador.

### Limites
Esta entrega é um simulador de sessão, não um livro-razão nem um sistema de pagamentos. Não grava dados, não envia dados ao banco, não conecta contas bancárias e não calcula datas, parcelas, juros ou taxas automaticamente. Transferências internas não são registráveis no simulador. O consolidado será implementado com transferências pareadas, sem contagem dupla; os saldos individuais terão seus movimentos correspondentes. Pagamento simulado não representa pagamento bancário. O usuário fornece a cotação do credor. Não introduzir dados financeiros reais antes de autenticação e banco privados validados.

## Próximas entregas
1. **Infraestrutura independente**: mapear o monorepo Bun/Turbo, dashboard Next.js, API, workers, Supabase, cache e serviços externos; confirmar se Hostinger Web Apps suporta todos os processos ou se deve hospedar somente dashboard. Não usar endpoints, chaves, webhooks, analytics ou billing do serviço Midday original. Não executar scripts de cancelamento ou automações de produção upstream. Substituir a política de bloqueio de novos usuários do serviço original por um cadastro privado/autorizado, somente após validar segurança. 
2. **Dados com isolamento**: separar cada usuário/equipe; preferências de módulos por usuário e por visão; entidades de dívida, parcelas, cotações, pagamentos, recebíveis, contratos e sessões; eventos conciliados ao ledger, idempotência e trilha de auditoria; RLS e testes de isolamento.
3. **Planejamento de longo prazo**: projeções por data de vencimento e disponibilidade do dinheiro; antecipação sem dupla contagem de parcelas; cenários conservador e otimista; metas/reservas; histórico de dívida quitada; personalização persistente.
4. **Experiência própria**: identidade Krivo, navegação, PT-BR, mobile, acessibilidade, gráficos, preferências em conta, importação revisada.
5. **MCP**: ferramentas de leitura e escrita limitadas ao usuário e escopo, OAuth e revogação, confirmação de mutações relevantes, não efetuar transferências bancárias.
6. **Publicação**: validar build, login, RLS, backups e recuperação, variáveis de ambiente e implantação privada. Importar dados do usuário apenas depois de validar o isolamento.

## Licença
Manter licença e atribuições do upstream; avaliar separadamente os termos para eventual uso comercial antes de lançamento de SaaS.
