// Testes de ponta a ponta (e2e): o Paletrês de verdade, no Chromium.
// v2.0.0: seções Escolha, Ajuste, Compare, Exporte e Aprenda (RF-37 a RF-43).
import { test, expect } from '@playwright/test';

const hexInputs = (page) => page.locator('#ajuste input.input--hex');
// Paleta conhecida para os testes (a da Prazo Certo): vem por link, então o site já abre com paleta.
const BRAND = '/?p=230023-f2f2f2-42ffff';
/** Abre uma das 5 abas da seção Escolha. */
const openTab = (page, name) => page.locator(`#tab-${name}`).click();

test.describe('Seções e começo (RF-37, RF-38)', () => {
  test('abre com as 5 seções visíveis, o aviso no lugar das ferramentas, "?" e nada na URL', async ({ page }) => {
    await page.goto('/');
    for (const id of ['escolha', 'ajuste', 'compare', 'exporte', 'aprenda']) await expect(page.locator(`#${id}`)).toBeVisible();
    for (const id of ['ajuste', 'compare', 'exporte']) {
      await expect(page.locator(`#${id} [data-lock="notice"]`)).toContainText('Escolha uma paleta primeiro');
      await expect(page.locator(`#${id} [data-lock="content"]`)).toBeHidden();
    }
    await expect(page.locator('.hero-dot--empty')).toHaveCount(3);
    await expect(page).not.toHaveURL(/\?p=/);
  });

  test('as seções vêm na ordem Escolha, Ajuste, Compare, Exporte e Aprenda, e o menu segue a mesma ordem', async ({ page }) => {
    await page.goto('/');
    const ids = await page.locator('main > section[id]').evaluateAll((els) => els.map((el) => el.id));
    expect(ids.filter((id) => ['escolha', 'ajuste', 'compare', 'exporte', 'aprenda'].includes(id))).toEqual(['escolha', 'ajuste', 'compare', 'exporte', 'aprenda']);
    await expect(page.locator('.site-nav li:not(.site-nav__extra) a')).toHaveText(['Escolha', 'Ajuste', 'Compare', 'Exporte', 'Aprenda', 'Sobre']);
  });

  test('"Escolher minha paleta" leva à Escolha; o aviso de uma seção leva de volta a ela', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Escolher minha paleta' }).click();
    await expect(page.locator('#escolha')).toBeInViewport();
    await page.locator('#compare [data-lock="notice"] a').click();
    await expect(page.locator('#escolha-title')).toBeInViewport();
  });

  test('um exemplo vira a primeira paleta: libera as seções, grava a URL e avisa o próximo passo', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Usar a paleta Café na floresta/ }).click();
    await expect(page.locator('#ajuste [data-lock="content"]')).toBeVisible();
    await expect(page.locator('.cmp')).toHaveCount(3);
    await expect(page).toHaveURL(/\?p=09251c-f8eadc-a55704/);
    await expect(page.locator('.toast')).toContainText('Café na floresta');
    await expect(page.locator('.choose__ready')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Ver minha paleta' })).toBeVisible();
  });

  test('"Sortear um exemplo" escolhe uma das 15 paletas prontas', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Sortear um exemplo' }).click();
    await expect(page).toHaveURL(/\?p=[0-9a-f]{6}-[0-9a-f]{6}-[0-9a-f]{6}/);
    await expect(page.locator('.cmp')).toHaveCount(3);
  });

  test('com paleta, "Pular para a ferramenta" leva o foco ao título do Ajuste (a11y-web M2)', async ({ page }) => {
    await page.goto(BRAND);
    await page.locator('#inicio').click({ position: { x: 5, y: 5 } });
    await page.locator('[data-component="skip-link"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#ajuste-title')).toBeFocused();
  });

  test('"Começar do zero" volta os avisos, limpa o endereço e leva à Escolha; dá para recuperar', async ({ page }) => {
    await page.goto(BRAND);
    await page.getByRole('button', { name: 'Começar do zero' }).click();
    await expect(page.locator('.hero-dot--empty')).toHaveCount(3);
    await expect(page.locator('#ajuste [data-lock="notice"]')).toBeVisible();
    await expect(page.locator('#escolha-title')).toBeFocused();
    await expect(page).not.toHaveURL(/\?p=/);
    await expect(page.locator('.toast')).toContainText('Tudo limpo');
    // Apagou sem querer? Dá para recuperar (auditoria UX A1).
    await page.getByRole('button', { name: 'Recuperar minha paleta' }).click();
    await expect(page.locator('#ajuste [data-lock="content"]')).toBeVisible();
    await expect(page.locator('#ajuste-title')).toBeFocused(); // o botão some; o foco não se perde (a11y-web A1)
    await expect(hexInputs(page).nth(0)).toHaveValue('#230023');
    await expect(page).toHaveURL(/\?p=230023-f2f2f2-42ffff/);
    await page.getByRole('button', { name: 'Começar do zero' }).click();
    // Recarregar continua no zero; escolher de novo funciona.
    await page.reload();
    await expect(page.locator('.hero-dot--empty')).toHaveCount(3);
    await page.getByRole('button', { name: 'Sortear um exemplo' }).click();
    await expect(page.locator('.cmp')).toHaveCount(3);
  });
});

test.describe('"Começar do zero" na Escolha (RF-44)', () => {
  test('fica na seção Escolha (não no Ajuste) e só aparece com paleta', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Começar do zero' })).toBeHidden();
    await page.goto(BRAND);
    const reset = page.getByRole('button', { name: 'Começar do zero' });
    await expect(reset).toBeVisible();
    expect(await reset.evaluate((el) => el.closest('section').id)).toBe('escolha');
    await expect(page.locator('#ajuste').getByRole('button', { name: 'Começar do zero' })).toHaveCount(0);
  });

  test('"Sua paleta" volta em branco e a Pantone volta para 2027', async ({ page }) => {
    await page.goto(BRAND);
    await openTab(page, 'sua-paleta');
    const hex = page.locator('#painel-sua-paleta');
    await hex.getByLabel('Cor A').fill('264653');
    await hex.getByLabel('Cor B').fill('zzz');
    await openTab(page, 'pantone');
    await page.locator('#painel-pantone').getByLabel('Escolha o ano da Cor do Ano Pantone').selectOption('2025');
    await page.getByRole('button', { name: 'Começar do zero' }).click();
    await expect(page.locator('#painel-pantone').getByLabel('Escolha o ano da Cor do Ano Pantone')).toHaveValue('2027');
    await expect(page.locator('#painel-pantone .pantone-card')).toContainText('Aqua Splash');
    await openTab(page, 'sua-paleta');
    for (const label of ['Cor A', 'Cor B', 'Cor C']) await expect(hex.getByLabel(label)).toHaveValue('');
  });
});

test.describe('Escolha: as 5 abas (RF-38)', () => {
  test('5 abas; setas do teclado andam entre elas e mostram o painel certo', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('tab')).toHaveText([/Exemplos/, /Sua paleta/, /Imagem/, /Harmonias/, /Pantone/]);
    await page.getByRole('tab', { name: /Exemplos/ }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: /Sua paleta/ })).toBeFocused();
    await expect(page.locator('#painel-sua-paleta')).toBeVisible();
    await expect(page.locator('#painel-exemplos')).toBeHidden();
    await page.keyboard.press('End');
    await expect(page.locator('#painel-pantone')).toBeVisible();
  });

  test('Sua paleta: códigos com e sem #, e com 3 dígitos (RF-39)', async ({ page }) => {
    await page.goto('/');
    await openTab(page, 'sua-paleta');
    const panel = page.locator('#painel-sua-paleta');
    await panel.getByLabel('Cor A').fill('264653');
    await panel.getByLabel('Cor B').fill('#e9c46a');
    await panel.getByLabel('Cor C').fill('fff');
    await panel.getByRole('button', { name: 'Usar esta paleta' }).click();
    await expect(page).toHaveURL(/\?p=264653-e9c46a-ffffff/);
    await expect(hexInputs(page).nth(0)).toHaveValue('#264653');
  });

  test('Sua paleta: código inválido mostra erro em texto e não muda nada', async ({ page }) => {
    await page.goto('/');
    await openTab(page, 'sua-paleta');
    const panel = page.locator('#painel-sua-paleta');
    await panel.getByLabel('Cor A').fill('zzz');
    await panel.getByRole('button', { name: 'Usar esta paleta' }).click();
    await expect(panel).toContainText('não é um código HEX válido');
    await expect(panel.getByLabel('Cor A')).toBeFocused();
    await expect(page).not.toHaveURL(/\?p=/);
  });
});

test.describe('Escolha → Pantone (RF-40)', () => {
  test('o card recriado, sem logotipo, com o aviso de marca e o artigo de como a cor é escolhida', async ({ page }) => {
    await page.goto('/');
    await openTab(page, 'pantone');
    const panel = page.locator('#painel-pantone');
    await expect(panel.locator('.pantone-card')).toContainText('PANTONE 14-4812 TCX');
    await expect(panel.locator('.pantone-card img')).toHaveCount(0);
    await expect(panel).toContainText('PANTONE® é marca registrada da Pantone LLC');
    await expect(panel.getByRole('link', { name: /Como a Pantone escolhe a Cor do Ano/ })).toHaveAttribute('href', /como-a-pantone-seleciona-a-pantone-cor-do-ano/);
  });

  test('escolher 2025 e usar a sugestão: Mocha Mousse vira a cor A, com contraste AAA', async ({ page }) => {
    await page.goto('/');
    await openTab(page, 'pantone');
    const panel = page.locator('#painel-pantone');
    await panel.getByLabel('Escolha o ano da Cor do Ano Pantone').selectOption('2025');
    await expect(panel.locator('.pantone-card')).toContainText('Mocha Mousse');
    await expect(panel.locator('.pantone__suggestion')).toContainText('Contraste AAA');
    await panel.getByRole('button', { name: 'Usar esta paleta' }).click();
    await expect(page).toHaveURL(/\?p=a47764-/);
    await expect(page.locator('.toast')).toContainText('Cor do Ano 2025');
  });

  test('"Ver outras harmonias" mostra as 11 harmonias, e cada uma pode ser usada', async ({ page }) => {
    await page.goto('/');
    await openTab(page, 'pantone');
    const panel = page.locator('#painel-pantone');
    await panel.getByText('Ver outras harmonias com esta cor').click();
    await expect(panel.locator('.pantone-option')).toHaveCount(11);
    await panel.getByRole('button', { name: /harmonia Tríade/ }).click();
    await expect(page).toHaveURL(/\?p=85ced1-/);
  });
});

test.describe('Fluxo principal', () => {
  test('mostra 3 comparações (uma por par), cada uma com 2 prévias e 1 valor, só com WCAG (RF-03)', async ({ page }) => {
    await page.goto(BRAND);
    await expect(page.locator('.cmp')).toHaveCount(3);
    await expect(page.locator('.cmp').first()).toContainText('17,11:1');
    await expect(page.locator('.cmp').first()).toContainText('Excelente');
    await expect(page.locator('.cmp').first().locator('.cmp__preview')).toHaveCount(2);
    await expect(page.locator('.cmp').first().locator('.cmp__ratio')).toHaveCount(1);
    await expect(page.locator('#contraste')).not.toContainText('APCA');
  });

  test('digitar um HEX atualiza cards e URL (RF-01, RF-11)', async ({ page }) => {
    await page.goto(BRAND);
    await hexInputs(page).nth(1).fill('#000000');
    await expect(page.locator('.cmp').first()).toContainText('Cores A e B');
    await expect(page).toHaveURL(/\?p=230023-000000-42ffff/);
  });

  test('link compartilhado abre a mesma paleta (RF-11)', async ({ page }) => {
    await page.goto('/?p=000000-ffffff-ff0000');
    await expect(hexInputs(page).nth(0)).toHaveValue('#000000');
    await expect(hexInputs(page).nth(2)).toHaveValue('#FF0000');
    await expect(page.locator('.cmp').first()).toContainText('21,00:1');
  });

  test('"Consertar contraste" e "Desfazer" (RF-20, RF-21)', async ({ page }) => {
    await page.goto('/?p=3366cc-6699ff-99bbff');
    await page.getByRole('button', { name: 'Consertar contraste (AA)' }).click();
    await expect(page.locator('#contraste .callout')).toContainText('Pronto');
    await page.getByRole('button', { name: 'Desfazer' }).click();
    await expect(hexInputs(page).nth(2)).toHaveValue('#99BBFF');
  });

  test('15 paletas prontas do Color Hunt, sem as cores da marca (RF-19)', async ({ page }) => {
    await page.goto(BRAND);
    await expect(page.locator('[data-preset]')).toHaveCount(15);
    await expect(page.locator('.presets')).not.toContainText('Prazo Certo');
    await page.getByRole('button', { name: /Usar a paleta Café na floresta/ }).click();
    await expect(hexInputs(page).nth(0)).toHaveValue('#09251C');
    await expect(page.locator('#painel-exemplos a[href="https://colorhunt.co"]')).toBeVisible();
  });

  test('copiar o HEX mostra o aviso (RF-10)', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(BRAND);
    await page.getByRole('button', { name: 'Copiar HEX da cor A' }).click();
    await expect(page.locator('.toast')).toHaveText('#230023 copiado.');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('#230023');
  });
});

test.describe('Escolha → Harmonias, em rascunho (RF-05, RF-06, RF-26)', () => {
  test('gerar Fibonacci com AAA não mexe na paleta até "Usar esta paleta"', async ({ page }) => {
    await page.goto(BRAND);
    await openTab(page, 'harmonias');
    await page.locator('#painel-harmonias label.chip', { hasText: 'Fibonacci' }).click();
    await page.locator('#painel-harmonias label.chip', { hasText: 'Garantir AAA' }).click();
    await page.getByRole('button', { name: 'Gerar paleta nova' }).click();
    await expect(page.locator('#painel-harmonias .callout').first()).toContainText('Termos');
    // A paleta atual continua a mesma.
    await expect(hexInputs(page).nth(0)).toHaveValue('#230023');
    await page.locator('#painel-harmonias').getByRole('button', { name: 'Usar esta paleta' }).click();
    await expect(hexInputs(page).nth(0)).not.toHaveValue('#230023');
    const firstTwo = page.locator('.cmp').filter({ hasText: /Cores A e [BC]/ });
    await expect(firstTwo.filter({ hasText: 'Texto normal: AAA' }).first()).toBeVisible();
  });

  test('as 3 etapas aparecem numeradas', async ({ page }) => {
    await page.goto(BRAND);
    await openTab(page, 'harmonias');
    await expect(page.locator('#painel-harmonias .form-step__title')).toHaveText([/^Etapa 1 de 3/, /^Etapa 2 de 3/, /^Etapa 3 de 3/]);
  });

  test('roda cromática funciona pelo teclado e mexe só no rascunho', async ({ page }) => {
    await page.goto(BRAND);
    await openTab(page, 'harmonias');
    const wheel = page.getByRole('slider', { name: 'Tom base (cor A) da paleta nova, na roda cromática' });
    await wheel.focus();
    await page.keyboard.press('Shift+ArrowRight');
    await expect(wheel).toHaveAttribute('aria-valuenow', '315');
    await expect(hexInputs(page).nth(0)).toHaveValue('#230023');
  });
});

test.describe('Link e âncoras (auditoria E05 e E06)', () => {
  test('clicar no menu não apaga a paleta do link', async ({ page }) => {
    await page.goto('/?p=000000-ffffff-ff0000');
    await page.locator('.site-nav a[href="#compare"]').click();
    await expect(page).toHaveURL(/\?p=000000-ffffff-ff0000#compare/);
    await page.reload();
    await expect(hexInputs(page).nth(2)).toHaveValue('#FF0000');
  });

  test('link antigo com a paleta no # continua funcionando', async ({ page }) => {
    await page.goto('/#000000-ffffff-ff0000');
    await expect(hexInputs(page).nth(2)).toHaveValue('#FF0000');
  });

  test('link com paleta quebrada avisa e abre sem paleta', async ({ page }) => {
    await page.goto('/?p=000000-ffffff');
    await expect(page.locator('.toast')).toContainText('Escolha uma paleta');
    await expect(page.locator('#ajuste [data-lock="notice"]')).toBeVisible();
  });
});

test.describe('Compare (RF-37)', () => {
  test('mockups só com 60-30-10 e legenda com os 3 papéis (RF-17, RF-24)', async ({ page }) => {
    await page.goto(BRAND);
    await expect(page.locator('.msite')).toBeVisible();
    await expect(page.locator('.mapp')).toBeVisible();
    await expect(page.locator('.mock-legend li')).toHaveCount(3);
    await expect(page.locator('#pratica')).toContainText('Sugestão do Paletrês');
    await expect(page.locator('#pratica')).not.toContainText('Proporção áurea');
  });

  test('color grading: imagem de exemplo, legenda das 3 cores e modo zonas (RF-18)', async ({ page }) => {
    await page.goto(BRAND);
    await expect(page.locator('.grade-legend__list li')).toHaveCount(3);
    await page.locator('[data-component="grading"]').getByRole('button', { name: 'Usar imagem de exemplo' }).click();
    await expect(page.locator('.stage')).toBeVisible();
    await expect(page.locator('[data-action="download-graded"]')).toHaveAttribute('aria-disabled', 'false');
    await page.locator('#compare label.chip', { hasText: 'Onde entra cada cor' }).click();
    await expect(page.locator('.stage')).toHaveAttribute('aria-label', /mapa das 3 zonas/);
  });

  test('no modo zonas, o slider de intensidade fica desativado e explica por quê (a11y-web M1)', async ({ page }) => {
    await page.goto(BRAND);
    const slider = page.getByLabel('Intensidade das cores da paleta');
    await expect(slider).toBeEnabled();
    await page.locator('#compare label.chip', { hasText: 'Onde entra cada cor' }).click();
    await expect(slider).toBeDisabled();
    await expect(page.locator('#compare')).toContainText('as 3 cores entram sempre a 100%');
  });

  test('arquivo de formato errado mostra erro em texto (RF-18)', async ({ page }) => {
    await page.goto(BRAND);
    await page.locator('[data-component="grading"] input[type="file"]').setInputFiles({ name: 'nota.txt', mimeType: 'text/plain', buffer: Buffer.from('oi') });
    await expect(page.locator('[data-component="grading"] [role="alert"]')).toContainText('Formato não aceito');
  });
});

/**
 * Desenha no navegador uma imagem PNG com faixas verticais das cores pedidas e devolve os bytes.
 * Assim o teste envia uma imagem de verdade, sem guardar arquivos de imagem no repositório.
 */
async function stripesPng(page, hexes) {
  const dataUrl = await page.evaluate((list) => {
    const c = document.createElement('canvas');
    c.width = 300;
    c.height = 200;
    const ctx = c.getContext('2d');
    list.forEach((hex, i) => {
      ctx.fillStyle = hex;
      ctx.fillRect(Math.floor((i * 300) / list.length), 0, Math.ceil(300 / list.length), 200);
    });
    return c.toDataURL('image/png');
  }, hexes);
  return Buffer.from(dataUrl.split(',')[1], 'base64');
}

test.describe('Paleta a partir de uma imagem (RF-35)', () => {
  const panel = (page) => page.locator('[data-component="image-palette"]');
  const upload = async (page, hexes) => {
    await openTab(page, 'imagem');
    const buffer = await stripesPng(page, hexes);
    await panel(page).locator('input[type="file"]').setInputFiles({ name: 'faixas.png', mimeType: 'image/png', buffer });
  };
  const SIX = ['#E63946', '#2A9D8F', '#F4A261', '#264653', '#8E44AD', '#F1C40F'];

  test('6 cores → grade 2 × 3; "Usar esta paleta" troca a paleta, o link e dá para desfazer', async ({ page }) => {
    await page.goto(BRAND);
    await upload(page, SIX);
    const tiles = panel(page).locator('.mosaic__tile');
    await expect(tiles).toHaveCount(6);
    const tops = await tiles.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
    expect(new Set(tops).size).toBe(2); // 2 linhas
    expect(tops.filter((t) => t === tops[0])).toHaveLength(3); // 3 na primeira
    await panel(page).getByRole('button', { name: 'Usar esta paleta' }).click();
    await expect(page).not.toHaveURL(/230023-f2f2f2-42ffff/);
    await expect(page.locator('.toast')).toContainText('Desfazer');
  });

  test('5 cores → pirâmide: 2 peças em cima, centralizadas sobre as 3 de baixo', async ({ page }) => {
    await page.goto(BRAND);
    await upload(page, SIX.slice(0, 5));
    const rows = panel(page).locator('.mosaic__row');
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0).locator('.mosaic__tile')).toHaveCount(2);
    await expect(rows.nth(1).locator('.mosaic__tile')).toHaveCount(3);
    const top = await rows.nth(0).locator('.mosaic__tile').first().boundingBox();
    const bottom = await rows.nth(1).locator('.mosaic__tile').first().boundingBox();
    expect(top.x).toBeGreaterThan(bottom.x + 10);
  });

  test('1 cor → oferece outra imagem ou a paleta monocromática', async ({ page }) => {
    await page.goto(BRAND);
    await upload(page, ['#2A9D8F']);
    await expect(panel(page).getByRole('button', { name: 'Carregar outra imagem' })).toBeVisible();
    await panel(page).getByRole('button', { name: 'Gerar paleta monocromática' }).click();
    await expect(panel(page).locator('.image-suggestion__swatch')).toHaveCount(3);
    await expect(panel(page).locator('.image-suggestion')).toContainText('monocromática');
  });

  test('escolha manual: 3 cliques no mosaico montam a paleta; o teclado também funciona', async ({ page }) => {
    await page.goto(BRAND);
    await upload(page, SIX);
    const tiles = panel(page).locator('.mosaic__tile');
    await tiles.nth(0).click();
    await tiles.nth(1).click();
    await tiles.nth(2).focus();
    await page.keyboard.press('Enter');
    await expect(panel(page).locator('.mosaic__tile[aria-pressed="true"]')).toHaveCount(3);
    await expect(panel(page).locator('.image-suggestion')).toContainText('que você escolheu');
    await expect(tiles.nth(2)).toBeFocused();
  });

  test('imagem de exemplo: acha as cores e sugere uma paleta', async ({ page }) => {
    await page.goto(BRAND);
    await openTab(page, 'imagem');
    await panel(page).getByRole('button', { name: 'Usar imagem de exemplo' }).click();
    await expect(panel(page).locator('.mosaic__tile')).toHaveCount(6);
    await expect(panel(page).locator('.image-suggestion')).toContainText('Contraste AA');
  });

  test('arquivo de formato errado mostra erro em texto', async ({ page }) => {
    await page.goto(BRAND);
    await openTab(page, 'imagem');
    await panel(page).locator('input[type="file"]').setInputFiles({ name: 'nota.txt', mimeType: 'text/plain', buffer: Buffer.from('oi') });
    await expect(panel(page).locator('[role="alert"]')).toContainText('Formato não aceito');
  });

  test('no celular, o mosaico cabe na tela sem rolagem lateral', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(BRAND);
    await upload(page, SIX);
    await expect(panel(page).locator('.mosaic__tile')).toHaveCount(6);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBe(0);
  });
});

test.describe('Conteúdo, marca, tema e menu', () => {
  test('botão Prazo Certo abre em nova aba com segurança (RF-15)', async ({ page }) => {
    await page.goto('/');
    const link = page.locator('.site-nav a[href="https://prazocerto.me"]');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
    await expect(link).toContainText('abre em nova aba');
  });

  test('crédito no rodapé dito pelo Clawd num balão (RF-16)', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.clawd__bubble')).toHaveText('Projeto idealizado por Mário Lúcio em cocriação com Claude Code, por meio do modelo Opus 5.5 no esforço Alto.');
    await expect(page.locator('.clawd__art g')).toHaveAttribute('fill', '#D77757');
  });

  test('CTA da Prazo Certo antes do rodapé (RF-28)', async ({ page }) => {
    await page.goto('/');
    const cta = page.locator('.cta');
    await expect(cta).toContainText('Se você gostou dessa página e quer entender mais sobre letramento em IA generativa, acesse prazocerto.me agora mesmo!');
    await expect(cta.locator('a')).toHaveAttribute('href', 'https://prazocerto.me');
    await expect(cta.locator('a')).toHaveAttribute('target', '_blank');
  });

  test('card de cores em imagens com IA generativa, com link de Psicologia das Cores (RF-31)', async ({ page }) => {
    await page.goto('/');
    const card = page.locator('#aprenda .learn__item', { hasText: 'Cores em imagens com IA generativa' });
    await expect(card).toBeVisible();
    await expect(card.getByRole('link', { name: /Psicologia das Cores/ })).toHaveAttribute('href', /annualreviews\.org/);
  });

  test('o Clawd fica ao lado dos contatos no computador (RF-16)', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto('/');
    const contacts = await page.locator('footer nav').boundingBox();
    const clawd = await page.locator('.clawd').boundingBox();
    expect(clawd.x).toBeGreaterThan(contacts.x + contacts.width - 1);
    expect(clawd.y).toBeLessThan(contacts.y + contacts.height);
  });

  test('"Sobre" está no menu e explica a ideia (RF-27)', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.site-nav a[href="#sobre"]')).toHaveText('Sobre');
    await expect(page.locator('#sobre')).toContainText('Megazord');
  });

  test('explicações têm fontes oficiais e nenhum link da Wikipédia (RF-29)', async ({ page }) => {
    await page.goto('/');
    expect(await page.locator('a[href*="wikipedia.org"]').count()).toBe(0);
    const cards = page.locator('#aprenda .learn__item');
    const count = await cards.count();
    for (let i = 0; i < count; i++) await expect(cards.nth(i).locator('.sources a').first()).toBeAttached();
    await expect(page.locator('#aprenda')).toContainText('Color grading no cinema');
  });

  test('abre sempre no tema claro, mesmo com o sistema no modo escuro (RF-13)', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test('tema escuro é lembrado (RF-13)', async ({ page }) => {
    await page.goto('/');
    await page.locator('.theme-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('parallax: as 3 bolas do início se movem na rolagem e o menu não tem desenhos (RF-14)', async ({ page }) => {
    await page.goto(BRAND);
    // As antigas camadas de desenho (.parallax / [data-parallax]) não existem mais. Os ícones do menu continuam.
    await expect(page.locator('.site-header .parallax, .site-header [data-parallax]')).toHaveCount(0);
    await page.mouse.wheel(0, 300);
    await expect.poll(() => page.locator('.hero__art').evaluate((el) => Number(el.style.getPropertyValue('--parallax-y')))).toBeGreaterThan(0);
    const t1 = await page.locator('.hero-dot').nth(0).evaluate((el) => getComputedStyle(el).translate);
    const t3 = await page.locator('.hero-dot').nth(2).evaluate((el) => getComputedStyle(el).translate);
    expect(t1).not.toBe(t3);
  });

  test('com movimento reduzido, o parallax fica parado (RNF-07)', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto(BRAND);
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(200);
    expect(await page.locator('.hero__art').evaluate((el) => el.style.getPropertyValue('--parallax-y'))).toBe('0');
    await context.close();
  });

  test('menu do celular abre, fecha com Esc e devolve o foco', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Seções' });
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#menu-secoes a').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
  });
});

// Busca do Google (Search Console): verificação, robots.txt, sitemap e link canônico.
test.describe('Mecanismos de busca', () => {
  test('arquivo de verificação do Google Search Console responde na raiz', async ({ request }) => {
    const resposta = await request.get('/googlef4c73ca80a5f6c76.html');
    expect(resposta.status()).toBe(200);
    expect((await resposta.text()).trim()).toBe('google-site-verification: googlef4c73ca80a5f6c76.html');
  });

  test('robots.txt libera o site e aponta o sitemap', async ({ request }) => {
    const texto = await (await request.get('/robots.txt')).text();
    expect(texto).toContain('Allow: /');
    expect(texto).toContain('Sitemap: https://paletres.prazocerto.me/sitemap.xml');
  });

  test('sitemap.xml lista o endereço oficial', async ({ request }) => {
    const texto = await (await request.get('/sitemap.xml')).text();
    expect(texto).toContain('<loc>https://paletres.prazocerto.me/</loc>');
  });

  test('a página declara o endereço canônico (links ?p= contam como a mesma página)', async ({ page }) => {
    await page.goto('/?p=000000-ffffff-ff0000');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://paletres.prazocerto.me/');
  });
});

// CTA "Dar uma estrela no GitHub" ao lado do Sobre (pedido do Mário).
test.describe('Estrela no GitHub', () => {
  test('o Sobre tem o convite para dar uma estrela, abrindo o repositório em nova aba', async ({ page }) => {
    await page.goto('/');
    const card = page.locator('#sobre .star-cta');
    await expect(card).toContainText('estrela');
    const link = card.getByRole('link', { name: /Dar uma estrela no GitHub/ });
    await expect(link).toHaveAttribute('href', 'https://github.com/marioluciofjr/paletres');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
    await expect(link).toContainText('abre em nova aba');
  });

  test('no computador o card fica ao lado do texto; no celular, embaixo', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto('/');
    const texto = await page.locator('#sobre .sobre__text').boundingBox();
    const card = await page.locator('#sobre .star-cta').boundingBox();
    expect(card.x).toBeGreaterThan(texto.x + texto.width - 1);
    await page.setViewportSize({ width: 390, height: 800 });
    const texto2 = await page.locator('#sobre .sobre__text').boundingBox();
    const card2 = await page.locator('#sobre .star-cta').boundingBox();
    expect(card2.y).toBeGreaterThan(texto2.y + texto2.height - 1);
  });
});

test.describe('Tons claros e escuros (RF-08)', () => {
  test('o nome da seção e do card do Aprenda está em português', async ({ page }) => {
    await page.goto(BRAND);
    await expect(page.locator('#tons-title')).toHaveText('Tons claros e escuros');
    await expect(page.locator('#aprenda h3', { hasText: 'Tons claros e escuros' })).toBeVisible();
    await expect(page.locator('#tons')).not.toContainText('Tints e shades');
    await expect(page.locator('.tint-cell').first()).toHaveAttribute('aria-label', /^Claro 90% da cor A/);
  });
});

test.describe('Miniatura da imagem e botão "Voltar para Escolha" (RF-35, RF-36, RF-43)', () => {
  test('a imagem escolhida aparece em miniatura, com o nome do arquivo', async ({ page }) => {
    await page.goto(BRAND);
    await openTab(page, 'imagem');
    const panel = page.locator('[data-component="image-palette"]');
    await expect(panel.locator('.image-palette__thumb')).toBeHidden();
    const buffer = await stripesPng(page, ['#E63946', '#2A9D8F', '#F4A261']);
    await panel.locator('input[type="file"]').setInputFiles({ name: 'pantanal.png', mimeType: 'image/png', buffer });
    const thumb = panel.locator('.image-palette__thumb');
    await expect(thumb).toBeVisible();
    await expect(thumb.getByRole('img', { name: 'Imagem escolhida: pantanal.png' })).toBeVisible();
    const box = await thumb.locator('canvas').boundingBox();
    expect(box.width).toBeGreaterThan(50);
    expect(box.width).toBeLessThanOrEqual(170);
  });

  test('o botão aparece depois da Escolha e leva de volta a ela, sem mudar o link', async ({ page }) => {
    await page.goto(BRAND);
    const back = page.locator('[data-component="to-step1"]');
    await expect(back).toBeHidden();
    await page.locator('#pratica').scrollIntoViewIfNeeded();
    await expect(back).toBeVisible();
    const box = await back.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
    const url = page.url();
    await back.click();
    await expect(page.locator('#escolha-title')).toBeFocused();
    await expect(page.locator('#escolha-title')).toBeInViewport();
    expect(page.url()).toBe(url);
    await expect(back).toBeHidden();
  });

  test('com Tab, o elemento focado nunca fica escondido atrás do botão (WCAG 2.4.11)', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 700 });
    await page.goto(BRAND);
    const cell = page.locator('.tint-cell').nth(9);
    await page.locator('#pratica').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-component="to-step1"]')).toBeVisible();
    await cell.focus();
    const c = await cell.boundingBox();
    const b = await page.locator('[data-component="to-step1"]').boundingBox();
    const hidden = c.x >= b.x && c.y >= b.y && c.x + c.width <= b.x + b.width && c.y + c.height <= b.y + b.height;
    expect(hidden).toBe(false);
    expect(c.y + c.height).toBeLessThanOrEqual(b.y);
  });

  test('no tema claro, o botão tem um halo cinza (o foco aparece até sobre cards roxos)', async ({ page }) => {
    await page.goto(BRAND);
    await page.locator('#pratica').scrollIntoViewIfNeeded();
    const shadow = await page.locator('[data-component="to-step1"]').evaluate((el) => getComputedStyle(el).boxShadow);
    expect(shadow).toContain('rgb(242, 242, 242)');
  });

  test('sem paleta, o botão também aparece depois da Escolha (é quando ele mais ajuda)', async ({ page }) => {
    await page.goto('/');
    await page.locator('.site-footer').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-component="to-step1"]')).toBeVisible();
    await expect(page.locator('[data-component="to-step1"]')).toContainText('Voltar para Escolha');
  });

  test('no celular, o botão cabe na tela e não cria rolagem lateral', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(BRAND);
    await page.locator('#pratica').scrollIntoViewIfNeeded();
    const back = page.locator('[data-component="to-step1"]');
    await expect(back).toBeVisible();
    const box = await back.boundingBox();
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBe(0);
  });
});

test.describe('Compare → 60-30-10 com fundo claro ou escuro (RF-42)', () => {
  test('fundo claro põe a cor mais clara no fundo; fundo escuro, a mais escura; os seletores manuais continuam', async ({ page }) => {
    await page.goto(BRAND);
    const mock = page.locator('#pratica');
    await mock.locator('label.chip', { hasText: 'Fundo claro' }).click();
    await expect(mock.locator('.share-bar')).toHaveAttribute('aria-label', /cor B 60%/);
    await mock.locator('label.chip', { hasText: 'Fundo escuro' }).click();
    await expect(mock.locator('.share-bar')).toHaveAttribute('aria-label', /cor A 60%/);
    await expect(mock.locator('select')).toHaveCount(3);
    await mock.getByLabel('Dominante (fundo)').selectOption('2');
    await expect(mock.locator('.share-bar')).toHaveAttribute('aria-label', /cor C 60%/);
    await expect(mock).toContainText('Você escolheu os papéis à mão');
  });
});

test.describe('Aprenda → Pantone (RF-41)', () => {
  test('explica quem é a Pantone e como ela escolhe a Cor do Ano, com o artigo oficial', async ({ page }) => {
    await page.goto('/');
    const who = page.locator('#aprenda .learn__item', { hasText: 'Quem é a Pantone' });
    await expect(who).toContainText('1963');
    const how = page.locator('#aprenda .learn__item', { hasText: 'Como a Pantone escolhe a Cor do Ano' });
    await expect(how).toContainText('Cerulean');
    await expect(how.getByRole('link', { name: /Leia o artigo da Pantone/ })).toHaveAttribute('href', 'https://www.pantone.com.br/artigos/cor-do-ano/como-a-pantone-seleciona-a-pantone-cor-do-ano/');
  });

  test('"Escolha → Pantone" no Aprenda abre a aba Pantone (a11y-web B6)', async ({ page }) => {
    await page.goto('/');
    await page.locator('#aprenda a[href="#painel-pantone"]').click();
    await expect(page.locator('#painel-pantone')).toBeVisible();
    await expect(page.locator('#tab-pantone')).toBeFocused();
  });
});
