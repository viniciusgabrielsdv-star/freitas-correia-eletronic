# Freitas Correia Eletronic — Administração interna

App interno da Freitas Correia Eletronic (Leandro de Freitas, Anápolis-GO). Compra de TVs com defeito, conserto na oficina e revenda. Não é conserto para cliente e não tem vitrine.

## O que o app faz

- Painel com investido (compra + peças), vendas, lucro, TVs em estoque e TVs cadastradas
- Cadastro de TV comprada (marca, modelo, tamanho, defeito, preço e data da compra)
- Busca por marca ou modelo
- Gastos e peças por TV, com categoria (peça, mão de obra, outro)
- Registro de venda por TV, com preço, data, comprador e pagamento
- Lucro automático por TV: preço de venda − preço de compra − gastos
- Status da TV: comprada → em conserto → pronta → vendida

## Arquitetura

- Front-end: Next.js 14 (App Router) + React, em `app/`
- Cliente do banco: `lib/supabase.js`
- Banco: Postgres no Supabase (plano gratuito), schema versionado em `supabase/schema.sql`
- Hospedagem: Vercel (plano gratuito)

## Banco de dados (relacional)

- `tvs` — uma TV comprada (marca, modelo, tamanho, defeito, preço de compra, data, status)
- `expenses` — gastos e peças; cada gasto pertence a uma TV (`tv_id` → `tvs.id`, on delete cascade)
- `sales` — venda; no máximo uma venda por TV (`tv_id` único → `tvs.id`, on delete cascade)
- `vw_tv_finance` — visão com gastos totais, preço de venda e lucro por TV
- RLS ativado nas três tabelas, com política de acesso interno (`acesso_interno`)

O schema já foi aplicado no projeto Supabase `freitas-correia-eletronic`. Para reaplicar, rode `supabase/schema.sql` no SQL Editor do Supabase.

## Variáveis de ambiente (Vercel)

- `NEXT_PUBLIC_SUPABASE_URL` — URL do projeto Supabase
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — chave publicável (anon) do projeto Supabase

Nunca commite chaves secretas. A chave `service_role` não é usada pelo app.

## Rodar localmente

```bash
npm install
npm run dev
```

Crie um arquivo `.env.local` com as duas variáveis acima.

## Segurança

O acesso atual é por link interno, sem login, e a política RLS é permissiva para a chave publicável. Próximo passo recomendado: ativar o Supabase Auth e restringir as políticas a usuários autenticados.
