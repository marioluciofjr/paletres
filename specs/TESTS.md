# TESTS — Paletrês

> Como o projeto é validado. A regra é **TDD**: o teste nasce antes do código.

## 1. Ciclo TDD

1. **Vermelho:** escreva um teste que descreve o comportamento e veja-o falhar.
2. **Verde:** escreva o mínimo de código para o teste passar.
3. **Refatorar:** melhore o código com todos os testes verdes.

Nenhuma classe de `src/` entra no repositório sem pelo menos um teste que a exercite.

## 2. Tipos de teste

| Pasta | Ferramenta | O que valida | Exemplo |
| :--- | :--- | :--- | :--- |
| `tests/unit` | Vitest (node) | Uma classe isolada, sem DOM. | `Color.fromHex('#abc')` vira `#AABBCC`. |
| `tests/integration` | Vitest + jsdom | Várias classes juntas, inclusive componentes de UI num DOM simulado. | Digitar no `ColorSlots` atualiza o `ComparisonGrid`. |
| `tests/contract` | Vitest (node) | Formatos e valores de referência que não podem mudar. | Preto/branco = 21:1; formato do link `?p=rrggbb-rrggbb-rrggbb`; chaves do JSON exportado. |
| `tests/e2e` | Playwright + axe-core | O site real no Chromium. | Gerar Fibonacci com "Garantir AAA" e conferir os selos; varredura axe nos dois temas. |
| `tests/regression` | Vitest (node) | Resultados congelados com semente fixa. | As 11 harmonias com a semente 42 geram sempre os mesmos HEX. |

## 3. Comandos

```bash
npm test                  # unit + integration + contract + regression
npm run test:unit
npm run test:integration
npm run test:contract
npm run test:regression
npm run test:e2e          # sobe o Vite sozinho e roda o Playwright
npm run lint
```

## 4. Valores de referência (contrato)

| Par | WCAG 2.2 esperado | Fonte |
| :--- | :--- | :--- |
| `#000000` / `#FFFFFF` | 21,00:1 | Definição WCAG |
| `#FFFFFF` / `#FFFFFF` | 1,00:1 | Definição WCAG |
| `#230023` / `#F2F2F2` | 17,1:1 (± 0,05) | DESIGN.md Prazo Certo |
| `#230023` / `#42FFFF` | 15,5:1 (± 0,05) | DESIGN.md Prazo Certo |
| `#777777` / `#FFFFFF` | 4,48:1 (reprova AA normal) | Caso clássico |

Os valores de contrato do APCA saíram na v1.1.0, junto com o APCA (ADR-10).

## 5. Critérios para entregar (Definition of Done)

- [ ] `npm test` verde.
- [ ] `npm run test:e2e` verde, sem violações axe de impacto `serious` ou `critical`.
- [ ] `npm run lint` sem erros.
- [ ] `npm run build` gera `dist/` sem erros.
- [ ] Relatório do subagente `a11y-web` sem achados críticos ou altos em aberto.
- [ ] `TRACEABILITY.md` liga o requisito ao teste.

## 6. Dublês de teste

- `RandomSource.seeded(42)`: gerador pseudoaleatório (mulberry32) com semente, para as harmonias serem previsíveis.
- `ClipboardService` falso: guarda o texto copiado numa variável.
- `UrlStateCodec` recebe um objeto `location` injetável.
- Nos testes e2e, a paleta conhecida entra por link (`/?p=230023-f2f2f2-42ffff`), que abre o site já liberado (RF-25). O estado "antes de gerar" é testado em `/`.

## 7. Cobertura da v1.1.0

| Mudança | Testes |
| :--- | :--- |
| 15 paletas do Color Hunt, sem a marca | `unit/presets.test.js` (5 testes) |
| Sem APCA | `unit/contrast.test.js`, `integration/ui.test.js`, `e2e/site.spec.js` |
| Só 60-30-10 | `unit/proportion.test.js`, `e2e/site.spec.js` |
| Modo zonas e legenda do color grading | `unit/grading.test.js`, `integration/ui.test.js`, `e2e/site.spec.js` |
| Início sem paleta | `integration/store.test.js`, `integration/ui.test.js`, `e2e/site.spec.js` e axe "antes de gerar" nos 2 temas |
| Rascunho das harmonias | `integration/store.test.js` (8 testes), `integration/ui.test.js`, `e2e/site.spec.js` |
| 3 comparações (uma por par, 2 prévias, 1 valor) | `unit/contrast.test.js`, `unit/verdict.test.js`, `integration/ui.test.js`, `e2e/site.spec.js` |
| Sobre, CTA, Clawd ao lado dos contatos, card de IA, fontes oficiais e ordem dos passos | `e2e/site.spec.js` |

## 8. Cobertura da v1.2.0

| Mudança | Testes |
| :--- | :--- |
| OKLab, cores dominantes (1 a 8 cores, ruído, transparência, manchas, fundo branco e preto, vaga de destaque), formato do mosaico e sugestão do trio (AAA, queda para AA, 2 cores, monocromática, escolha manual) | `unit/image.test.js` (37 testes, com imagens sintéticas de `tests/helpers/syntheticImage.js`) |
| Painel da imagem: mosaico por quantidade, opções com 1 e 2 cores, escolha manual, aplicar com Desfazer, avisos e "Começar do zero" | `integration/image-panel.test.js` (21 testes, com um carregador falso) |
| Correções da auditoria a11y-web: foco ao redesenhar, anúncios da escolha, instrução ligada ao mosaico, campo de arquivo ligado à dica e ao erro, foco visível nas peças (tema escuro e peça escolhida) e "Escolhida" a 320px | `integration/image-panel.test.js` (5 testes) e `e2e/a11y.spec.js` (3 testes) |
| O site real: PNG gerado no navegador com faixas de cor, pirâmide, monocromática, teclado, imagem de exemplo, celular sem rolagem lateral e axe no painel nos 2 temas | `e2e/site.spec.js` e `e2e/a11y.spec.js` |
| "Tons claros e escuros" | `unit/tints.test.js` (rótulos) e `e2e/site.spec.js` |
| Miniatura da imagem escolhida (nome acessível pela legenda; a de exemplo descrita) | `integration/image-panel.test.js` (5 testes) e `e2e/site.spec.js` |
| Botão "Voltar ao Passo 1" (RF-36) | `integration/back-to-step.test.js` (6 testes, com a posição da seção simulada; não some com o foco dentro) e `e2e/site.spec.js` (6 testes: aparece, volta com foco e sem mudar o link, some antes de gerar, cabe a 320px, não esconde o elemento focado — WCAG 2.4.11 — e tem halo para o foco aparecer sobre o roxo) |

## 9. Cobertura da v2.0.0

| Mudança | Testes |
| :--- | :--- |
| Catálogo da Pantone (28 anos, links, duplas, artigo) | `contract/pantone.contract.test.js` |
| Cor travada e paletas da Pantone (os 28 anos chegam ao AAA com a cor do ano intacta) | `unit/pantone.test.js` |
| Porta única `usePalette`, sorteio de exemplo, fundo claro/escuro, rascunho que já nasce pronto | `integration/store.test.js` |
| Avisos das seções, abas, Sua paleta, exemplos, Pantone, 60-30-10 e harmonias antes da 1ª paleta | `integration/escolha.test.js` |
| O site real com as 5 seções, as 5 maneiras de começar, a Pantone e o Aprenda | `e2e/site.spec.js` |
| Axe nas abas Sua paleta, Harmonias e Pantone, nos 2 temas | `e2e/a11y.spec.js` |
| "Começar do zero" na Escolha: o botão, "Sua paleta" em branco e a Pantone em 2027 | `integration/escolha.test.js` (3 testes) e `e2e/site.spec.js` (2 testes) |
| Correções das auditorias (foco em "Recuperar", anúncios sem sobreposição, descrição das abas, link que abre a aba Pantone, anúncio do ano com pausa, ordem da sugestão Pantone) | `integration/escolha.test.js` (6 testes) e `e2e/site.spec.js` |

Testes da 1.x que mudaram de propósito na 2.0: a 1ª paleta não tem "antes" para desfazer (ADR-23); o aviso de "paleta aplicada" é único (evento `palette:chosen`); os testes do antigo `PaletteGate` viraram testes do `SectionLock` e do `HeroArt`.
