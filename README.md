# Gerenciador Financeiro — Demonstração pública

Demo de portfólio do **Gerenciador Financeiro**, um app para duas pessoas
que compartilham a mesma renda controlarem os gastos de todos os cartões
sem se perder: total do mês bem grande, total por cartão, lançamento em
poucos toques, compras parceladas mês a mês e um dashboard com gráficos.

> **Todos os dados são 100% fictícios.** Pessoas ("Lucas (demo)" e
> "Mãe (demo)"), cartões e valores foram inventados para a demonstração.
> Nenhum dado real da família aparece aqui.

## O que dá para testar

- Abrir e já ver 3 meses de lançamentos fictícios (mês atual e os dois
  anteriores), com renda configurada e parcelas futuras comprometidas.
- Lançar gasto à vista ou parcelado (2 a 60 parcelas, com prévia dos
  valores e a última parcela absorvendo os centavos).
- Corrigir e apagar lançamentos; corrigir uma compra parcelada refaz
  todas as parcelas; apagar uma parcela apaga a compra inteira.
- Navegar mês a mês e ver total geral, quanto resta da renda e o total
  de cada cartão.
- Dashboard: barras por cartão, rosca por pessoa, maiores gastos do mês,
  parcelas já comprometidas nos próximos meses e comparativo com o mês
  anterior.
- Cadastrar, editar e apagar cartões.
- **Restaurar dados da demo**: volta ao seed fictício original a
  qualquer momento.

## Como os dados ficam guardados

Só no `localStorage` do seu navegador, numa chave própria da demo
(`financeiro-demo-v1`). Não há servidor, conta, sincronização nem
planilha nesta versão: fechar e reabrir mantém suas alterações neste
navegador; limpar os dados do site ou restaurar a demo volta ao começo.

## Rodar localmente

Pré-requisito: Node 22.

```bash
npm install
npm start        # http://localhost:4200
npm test         # testes unitários (Vitest)
npm run build    # build de produção em dist/financeiro-demo/browser
```

## Publicar na Vercel

O projeto já traz `vercel.json` (build Angular, saída
`dist/financeiro-demo/browser`, rewrite para SPA). Para publicar:

1. Suba esta pasta para um repositório no GitHub.
2. Na Vercel, **Add New → Project** e importe o repositório.
3. Confira: Framework **Angular**, Build Command `npm run build`,
   Output Directory `dist/financeiro-demo/browser`.
4. **Deploy**. Nenhuma variável de ambiente é necessária.

## Tecnologias

Angular 21 (standalone, signals, rotas com lazy loading do dashboard),
TypeScript, SCSS, PWA com service worker manual (só o app shell em
cache; dados nunca entram em cache). Sem biblioteca de gráficos: barras
e rosca são CSS/SVG desenhados à mão.

## Limites honestos desta demo

- É uma **demonstração**, não o app de uso real: sem sincronização entre
  aparelhos, sem login e sem back-end.
- Os dados vivem só no navegador de quem visita; cada visitante vê a
  própria cópia fictícia.
- Valores, pessoas e cartões são inventados e não representam ninguém.
