# CLAUDE.md — Gestão da Sorveteria Sartori

Leia antes de qualquer tarefa.

## Produto
Programa de gestão da **Sorveteria Sartori** (pequena sorveteria). Projeto independente (não tem relação com o software da Engebon).

## Regras de negócio
- Não há distinção entre dono e funcionário: quem cobre o dono no dia é o **responsável do caixa** e tem acesso a tudo. O nome dele é informado ao abrir o caixa.
- Só é possível vender com o **caixa aberto**.
- Formas de pagamento: dinheiro (com troco), Pix, cartão de crédito, cartão de débito.
- Produtos podem ser: unidade, por peso (kg), com escolha de sabores ou **com complementos (até N)**.
- **Cardápio de açaí** (do dono): Açaí 300 ml R$ 25,00 e Açaí 400 ml R$ 30,00 (até 3 complementos); Barca R$ 60,00 e Roleta R$ 60,00 (4 adicionais). 20 complementos disponíveis, sem custo extra até o limite; escolher menos que o limite é permitido.
- Pendências do cardápio: (1) valor do complemento além do limite — **por ora não é permitido**, o dono decide depois; (2) como funcionam Barca e Roleta — **a definir**; (3) demais produtos (casquinha, picolé, milkshake, outros) — o dono vai trazer uma lista.
- Valores guardados em **centavos** (inteiros) para evitar erro de arredondamento.

## Roadmap
1. **PDV** (atual): venda, caixa (abertura/fechamento), cardápio, vendas do dia.
2. Estoque de insumos com alerta de baixa.
3. Receitas e custo por sabor/porção.
4. Relatórios (mais vendidos, faturamento por período).

## Stack
- App web estático (HTML/CSS/JS puro, sem build), instalável como PWA, funciona offline.
- Dados no `localStorage` do aparelho (protótipo). Ao precisar de vários aparelhos, migrar para backend + banco.

## Convenções
- Interface em português (Brasil); moeda `R$ 1.234,56`; decimal com vírgula.
- Identidade visual: logo em `logo.png`; cores amarelo `#ffd60a` (fundo do cabeçalho), azul `#1b75bc` (ações/destaques) e branco. Variáveis em `src/style.css`. Refinar com o dono conforme feedback.
- Commits pequenos e descritivos. Decisões novas de negócio entram neste arquivo.
