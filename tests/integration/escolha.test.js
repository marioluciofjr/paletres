// @vitest-environment jsdom
// Integração da v2.0.0: seções com aviso (RF-37), as 5 maneiras de começar (RF-38 a RF-40) e o 60-30-10 claro/escuro (RF-42).
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { EventBus } from '../../src/app/EventBus.js';
import { PaletteStore } from '../../src/app/PaletteStore.js';
import { HarmonyWorkbench } from '../../src/app/HarmonyWorkbench.js';
import { RandomSource } from '../../src/infra/RandomSource.js';
import { Palette } from '../../src/domain/palette/Palette.js';
import { PantoneCatalog } from '../../src/domain/pantone/PantoneCatalog.js';
import { SectionLock } from '../../src/ui/SectionLock.js';
import { ChooseTabs } from '../../src/ui/ChooseTabs.js';
import { HexEntryForm } from '../../src/ui/HexEntryForm.js';
import { PresetBar } from '../../src/ui/PresetBar.js';
import { PantonePanel } from '../../src/ui/PantonePanel.js';
import { UsageMockupPanel } from '../../src/ui/UsageMockupPanel.js';
import { HarmonyPanel } from '../../src/ui/HarmonyPanel.js';
import { ComparisonGrid } from '../../src/ui/ComparisonGrid.js';

const fakeToast = () => ({ messages: [], show(t) { this.messages.push(t); } });
const type = (input, value) => {
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
};

let bus;
let store;
let toast;

beforeEach(() => {
  document.body.innerHTML = '';
  bus = new EventBus();
  store = PaletteStore.create({ bus, rng: RandomSource.seeded(11) });
  toast = fakeToast();
  Element.prototype.scrollIntoView = () => {};
  window.matchMedia = () => ({ matches: true, addEventListener() {} });
});

describe('SectionLock: seções visíveis, com aviso enquanto não há paleta (RF-37)', () => {
  const page = () => {
    document.body.innerHTML = `
      <a data-component="skip-link" href="#escolha-title">Pular</a>
      <a data-gate="locked" href="#escolha">Escolher minha paleta</a>
      <a data-gate="started" href="#ajuste" hidden>Ver minha paleta</a>
      <section id="escolha"><h2 id="escolha-title" tabindex="-1">Escolha</h2>
        <p data-component="restore" hidden><button data-action="restore">Recuperar</button></p>
        <p data-lock="content" hidden>Sua paleta está pronta.</p></section>
      <section id="ajuste"><h2 id="ajuste-title" tabindex="-1">Ajuste</h2>
        <div data-lock="notice">Escolha uma paleta primeiro</div>
        <div data-lock="content" hidden>ferramentas</div></section>`;
    new SectionLock({ doc: document, win: window, store, bus, toast }).mount();
  };
  const notice = () => document.querySelector('#ajuste [data-lock="notice"]');
  const content = () => document.querySelector('#ajuste [data-lock="content"]');

  it('sem paleta: as seções aparecem, com o aviso no lugar das ferramentas', () => {
    page();
    expect(notice().hidden).toBe(false);
    expect(content().hidden).toBe(true);
    expect(document.querySelector('[data-gate="locked"]').hidden).toBe(false);
  });

  it('com a primeira paleta: o aviso some, as ferramentas aparecem e o toast diz o próximo passo', () => {
    page();
    store.usePalette(Palette.fromHexes(['#264653', '#E9C46A', '#F4F1DE']));
    expect(notice().hidden).toBe(true);
    expect(content().hidden).toBe(false);
    expect(document.querySelector('[data-gate="started"]').hidden).toBe(false);
    expect(toast.messages.at(-1)).toMatch(/Ajuste/);
    expect(document.querySelector('[data-component="skip-link"]').getAttribute('href')).toBe('#ajuste-title');
  });

  it('"Começar do zero" volta o aviso, leva o foco ao título da Escolha e oferece "Recuperar"', () => {
    page();
    store.usePalette(Palette.fromHexes(['#264653', '#E9C46A', '#F4F1DE']));
    store.reset();
    expect(notice().hidden).toBe(false);
    expect(document.activeElement.id).toBe('escolha-title');
    const restore = document.querySelector('[data-component="restore"]');
    expect(restore.hidden).toBe(false);
    restore.querySelector('button').click();
    expect(store.state.started).toBe(true);
  });
});

describe('ChooseTabs: as 5 maneiras de começar em abas (RF-38)', () => {
  const page = () => {
    document.body.innerHTML = `<div data-component="choose">
      <div role="tablist" aria-label="Maneiras de começar">
        ${['exemplos', 'sua-paleta', 'imagem', 'harmonias', 'pantone'].map((id, i) => `<button role="tab" id="tab-${id}" aria-controls="painel-${id}" aria-selected="${i === 0}">${id}</button>`).join('')}
      </div>
      ${['exemplos', 'sua-paleta', 'imagem', 'harmonias', 'pantone'].map((id, i) => `<div role="tabpanel" id="painel-${id}" aria-labelledby="tab-${id}" ${i ? 'hidden' : ''}>${id}</div>`).join('')}
    </div>`;
    const tabs = new ChooseTabs({ root: document.querySelector('[data-component="choose"]') });
    tabs.mount();
    return tabs;
  };
  const tab = (id) => document.getElementById(`tab-${id}`);
  const panel = (id) => document.getElementById(`painel-${id}`);
  const key = (k) => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));

  it('só a aba ativa entra no Tab; o painel dela aparece e os outros ficam escondidos', () => {
    page();
    expect(tab('exemplos').tabIndex).toBe(0);
    expect(tab('imagem').tabIndex).toBe(-1);
    expect(panel('exemplos').hidden).toBe(false);
    expect(panel('pantone').hidden).toBe(true);
  });

  it('clicar numa aba mostra o painel dela', () => {
    page();
    tab('pantone').click();
    expect(tab('pantone').getAttribute('aria-selected')).toBe('true');
    expect(panel('pantone').hidden).toBe(false);
    expect(panel('exemplos').hidden).toBe(true);
  });

  it('setas, Home e End andam entre as abas (padrão de abas do WAI-ARIA)', () => {
    page();
    tab('exemplos').focus();
    key('ArrowRight');
    expect(document.activeElement).toBe(tab('sua-paleta'));
    expect(panel('sua-paleta').hidden).toBe(false);
    key('End');
    expect(document.activeElement).toBe(tab('pantone'));
    key('ArrowRight');
    expect(document.activeElement).toBe(tab('exemplos'));
    key('ArrowLeft');
    expect(document.activeElement).toBe(tab('pantone'));
    key('Home');
    expect(document.activeElement).toBe(tab('exemplos'));
  });

  it('select() abre uma aba pelo código (ex.: um link "Usar a Pantone")', () => {
    const tabs = page();
    tabs.select('harmonias');
    expect(panel('harmonias').hidden).toBe(false);
  });
});

describe('HexEntryForm: "Sua paleta" (RF-39)', () => {
  let root;
  const field = (i) => root.querySelectorAll('input')[i];
  const submit = () => root.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

  beforeEach(() => {
    root = document.createElement('div');
    document.body.append(root);
    new HexEntryForm({ root, store }).mount();
  });

  it('aceita o código com ou sem # (e com 3 dígitos) e vira a primeira paleta', () => {
    type(field(0), '264653');
    type(field(1), '#E9C46A');
    type(field(2), 'fff');
    submit();
    expect(store.state.started).toBe(true);
    expect(store.state.palette.hexes).toEqual(['#264653', '#E9C46A', '#FFFFFF']);
  });

  it('cada campo mostra a cor assim que o código fica válido', () => {
    type(field(0), '2646');
    expect(root.querySelectorAll('.hex-entry__swatch')[0].style.background).toBe('');
    type(field(0), '264653');
    expect(root.querySelectorAll('.hex-entry__swatch')[0].style.background).not.toBe('');
  });

  it('campo vazio ou inválido: erro em texto, aria-invalid e foco no primeiro problema; nada muda', () => {
    type(field(0), 'zzz');
    type(field(1), '#E9C46A');
    submit();
    expect(store.state.started).toBe(false);
    expect(field(0).getAttribute('aria-invalid')).toBe('true');
    expect(root.textContent).toContain('não é um código HEX válido');
    expect(root.textContent).toContain('Digite o código da cor C');
    expect(document.activeElement).toBe(field(0));
  });

  it('corrigir o campo tira o erro', () => {
    type(field(0), 'zzz');
    submit();
    type(field(0), '264653');
    expect(field(0).hasAttribute('aria-invalid')).toBe(false);
  });
});

describe('PresetBar na aba Exemplos (RF-38)', () => {
  it('um exemplo vira a primeira paleta; "Sortear um exemplo" escolhe um ao acaso', () => {
    const root = document.createElement('div');
    document.body.append(root);
    new PresetBar({ root, store }).mount();
    root.querySelector('[data-action="random-preset"]').click();
    expect(store.state.started).toBe(true);
    const hexes = store.state.palette.hexes.join();
    expect(store.presets.list().some((p) => p.hexes.join() === hexes)).toBe(true);
  });
});

describe('PantonePanel: a Cor do Ano como cor A (RF-40)', () => {
  let root;
  const mount = () => {
    root = document.createElement('div');
    document.body.append(root);
    new PantonePanel({ root, store, toast }).mount();
  };
  const select = () => root.querySelector('select');
  const card = () => root.querySelector('.pantone-card');

  it('abre no ano mais recente, com o card recriado (sem logotipo) e o aviso de marca', () => {
    mount();
    expect(select().value).toBe('2027');
    expect(card().textContent).toContain('PANTONE 14-4812 TCX');
    expect(card().textContent).toContain('Aqua Splash');
    expect(card().querySelector('img')).toBeNull();
    expect(root.textContent).toContain('marca registrada da Pantone LLC');
  });

  it('o seletor tem os 28 anos, de 2027 a 2000', () => {
    mount();
    const years = [...select().options].map((o) => Number(o.value));
    expect(years).toHaveLength(28);
    expect(years[0]).toBe(2027);
    expect(years.at(-1)).toBe(2000);
  });

  it('trocar o ano troca o card, a sugestão e os links oficiais', () => {
    mount();
    select().value = '2025';
    select().dispatchEvent(new Event('change', { bubbles: true }));
    expect(card().textContent).toContain('Mocha Mousse');
    const links = [...root.querySelectorAll('.pantone-card a')].map((a) => a.href);
    expect(links.some((h) => h.includes('mocha-mousse'))).toBe(true);
  });

  it('"Usar esta paleta" aplica a sugestão com a Cor do Ano como cor A', () => {
    mount();
    root.querySelector('[data-action="use-pantone"]').click();
    expect(store.state.started).toBe(true);
    expect(store.state.palette.at(0).hex).toBe('#85CED1');
  });

  it('"Ver outras harmonias" lista as 11 harmonias; cada uma pode ser usada', () => {
    mount();
    const rows = root.querySelectorAll('.pantone-option');
    expect(rows).toHaveLength(11);
    rows[3].querySelector('button').click();
    expect(store.state.palette.at(0).hex).toBe('#85CED1');
  });

  it('em 2016 e 2021, o card avisa que a Pantone escolheu uma dupla de cores', () => {
    mount();
    select().value = String(new PantoneCatalog().get(2021).year);
    select().dispatchEvent(new Event('change', { bubbles: true }));
    expect(card().textContent).toContain('Ultimate Gray');
  });

  it('traz o link do artigo de como a Pantone escolhe a Cor do Ano', () => {
    mount();
    expect([...root.querySelectorAll('a')].some((a) => a.href === PantoneCatalog.SELECTION_ARTICLE)).toBe(true);
  });
});

describe('UsageMockupPanel: fundo claro, escuro ou sugestão (RF-42)', () => {
  it('as 3 opções mudam o fundo; os seletores manuais continuam', () => {
    store.usePalette(Palette.fromHexes(['#7A5C8C', '#F4EEE0', '#1D2B53']));
    const root = document.createElement('div');
    document.body.append(root);
    new UsageMockupPanel({ root, store, bus }).mount();
    const option = (value) => root.querySelector(`input[name][value="${value}"]`);
    option('light').click();
    expect(store.state.roles.dominant).toBe(1);
    option('dark').click();
    expect(store.state.roles.dominant).toBe(2);
    expect(root.querySelectorAll('select')).toHaveLength(3);
    const dominant = root.querySelector('select');
    dominant.value = '0';
    dominant.dispatchEvent(new Event('change', { bubbles: true }));
    expect(store.state.rolesMode).toBe('manual');
    expect([...root.querySelectorAll('input[type="radio"]')].every((r) => !r.checked)).toBe(true);
    option('auto').click();
    expect(store.state.rolesMode).toBe('auto');
  });
});

describe('HarmonyPanel antes da primeira paleta (RF-38)', () => {
  it('não mostra as cores escondidas da marca como "sua paleta atual"; mostra que ainda não há paleta', () => {
    const root = document.createElement('div');
    document.body.append(root);
    const bench = HarmonyWorkbench.create({ store, bus });
    new HarmonyPanel({ root, store, bench, bus }).mount();
    expect(root.textContent).toContain('Ainda não há paleta');
    expect(root.innerHTML).not.toContain('#230023');
    root.querySelector('[data-action="apply-draft"]').click();
    expect(store.state.started).toBe(true);
  });
});

describe('Correções das auditorias da v2.0.0', () => {
  it('a11y A1: "Recuperar minha paleta" leva o foco ao título do Ajuste (o botão some, o foco não pode se perder)', () => {
    document.body.innerHTML = `
      <section id="escolha"><h2 id="escolha-title" tabindex="-1">Escolha</h2>
        <p data-component="restore" hidden><button data-action="restore">Recuperar</button></p></section>
      <section id="ajuste"><h2 id="ajuste-title" tabindex="-1">Ajuste</h2></section>`;
    new SectionLock({ doc: document, win: window, store, bus, toast }).mount();
    store.usePalette(Palette.fromHexes(['#264653', '#E9C46A', '#F4F1DE']));
    store.reset();
    const button = document.querySelector('[data-action="restore"]');
    button.focus();
    button.click();
    expect(document.activeElement.id).toBe('ajuste-title');
  });

  it('a11y M1: trocar de paleta não faz o resumo das comparações falar junto com o aviso', () => {
    vi.useFakeTimers();
    try {
      store.usePalette(Palette.fromHexes(['#264653', '#E9C46A', '#F4F1DE']));
      const root = document.createElement('div');
      document.body.append(root);
      new ComparisonGrid({ root, store, bus }).mount();
      store.usePalette(Palette.fromHexes(['#000000', '#FFFFFF', '#FF0000']));
      vi.advanceTimersByTime(1000);
      expect(root.querySelector('[aria-live]').textContent).toBe('');
    } finally {
      vi.useRealTimers();
    }
  });

  const tabsPage = () => {
    document.body.innerHTML = `<div data-component="choose">
      <div role="tablist" aria-label="Maneiras de começar">
        <button role="tab" id="tab-exemplos" aria-controls="painel-exemplos" aria-selected="true">Exemplos <span class="choose__desc">15 prontas</span></button>
        <button role="tab" id="tab-pantone" aria-controls="painel-pantone" aria-selected="false">Pantone <span class="choose__desc">Cor do Ano</span></button>
      </div>
      <div role="tabpanel" id="painel-exemplos" aria-labelledby="tab-exemplos">a</div>
      <div role="tabpanel" id="painel-pantone" aria-labelledby="tab-pantone" hidden>b</div>
    </div>`;
    new ChooseTabs({ root: document.querySelector('[data-component="choose"]'), win: window }).mount();
  };

  it('a11y B1: a descrição da aba vira descrição (não nome) e os painéis não criam parada de Tab vazia', () => {
    tabsPage();
    const tab = document.getElementById('tab-pantone');
    const desc = document.getElementById(tab.getAttribute('aria-describedby'));
    expect(desc.textContent).toBe('Cor do Ano');
    expect(desc.getAttribute('aria-hidden')).toBe('true');
    expect(document.getElementById('painel-pantone').hasAttribute('tabindex')).toBe(false);
  });

  it('a11y B6: um link para #painel-pantone abre a aba Pantone e leva o foco a ela', () => {
    tabsPage();
    window.location.hash = '#painel-pantone';
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(document.getElementById('painel-pantone').hidden).toBe(false);
    expect(document.activeElement.id).toBe('tab-pantone');
    window.location.hash = '';
  });

  it('a11y B4: trocar o ano da Pantone é anunciado, com uma pausa (as setas no seletor não falam a cada ano)', () => {
    vi.useFakeTimers();
    try {
      const root = document.createElement('div');
      document.body.append(root);
      new PantonePanel({ root, store }).mount();
      const select = root.querySelector('select');
      const live = root.querySelector('[role="status"]');
      select.value = '2024';
      select.dispatchEvent(new Event('change'));
      select.value = '2025';
      select.dispatchEvent(new Event('change'));
      expect(live.textContent).toBe('');
      vi.advanceTimersByTime(700);
      expect(live.textContent).toMatch(/2025, Mocha Mousse/);
      expect(live.textContent).toMatch(/AAA/);
    } finally {
      vi.useRealTimers();
    }
  });

  it('UX 4: na Pantone, "Usar esta paleta" vem logo depois das cores, antes do texto técnico', () => {
    const root = document.createElement('div');
    document.body.append(root);
    new PantonePanel({ root, store }).mount();
    const box = root.querySelector('.pantone__suggestion');
    const order = [...box.children].map((el) => el.className || el.tagName);
    expect(order.indexOf('image-suggestion__list')).toBeLessThan(order.findIndex((c) => String(c).includes('btn')));
    expect(order.findIndex((c) => String(c).includes('btn'))).toBeLessThan(order.indexOf('image-suggestion__message'));
  });
});

describe('"Começar do zero" na seção Escolha (RF-44)', () => {
  const page = () => {
    document.body.innerHTML = `
      <section id="escolha"><h2 id="escolha-title" tabindex="-1">Escolha</h2>
        <div data-lock="content" hidden><button data-action="reset">Começar do zero</button></div>
        <p data-component="restore" hidden><button data-action="restore">Recuperar</button></p></section>
      <section id="ajuste"><h2 id="ajuste-title" tabindex="-1">Ajuste</h2></section>`;
    new SectionLock({ doc: document, win: window, store, bus, toast }).mount();
  };
  const reset = () => document.querySelector('[data-action="reset"]');

  it('o botão fica na Escolha, só aparece com paleta e apaga a paleta ao clicar', () => {
    page();
    expect(reset().closest('[data-lock]').hidden).toBe(true);
    store.usePalette(Palette.fromHexes(['#264653', '#E9C46A', '#F4F1DE']));
    expect(reset().closest('[data-lock]').hidden).toBe(false);
    reset().click();
    expect(store.state.started).toBe(false);
    expect(document.activeElement.id).toBe('escolha-title');
  });

  it('"Sua paleta" volta em branco: campos, amostras e erros', () => {
    const root = document.createElement('div');
    document.body.append(root);
    new HexEntryForm({ root, store, bus }).mount();
    const inputs = root.querySelectorAll('input');
    type(inputs[0], '264653');
    type(inputs[1], 'zzz');
    root.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    store.usePalette(Palette.fromHexes(['#264653', '#E9C46A', '#F4F1DE']));
    store.reset();
    expect([...inputs].map((i) => i.value)).toEqual(['', '', '']);
    expect([...root.querySelectorAll('.hex-entry__swatch')].every((sw) => sw.style.background === '')).toBe(true);
    expect(root.querySelectorAll('[aria-invalid]')).toHaveLength(0);
    expect([...root.querySelectorAll('.field__error')].every((e) => e.textContent === '')).toBe(true);
  });

  it('a Pantone volta para 2027 (Aqua Splash)', () => {
    const root = document.createElement('div');
    document.body.append(root);
    new PantonePanel({ root, store, bus }).mount();
    const select = root.querySelector('select');
    select.value = '2025';
    select.dispatchEvent(new Event('change'));
    store.usePalette(Palette.fromHexes(['#264653', '#E9C46A', '#F4F1DE']));
    store.reset();
    expect(select.value).toBe('2027');
    expect(root.querySelector('.pantone-card').textContent).toContain('Aqua Splash');
    expect(root.querySelector('.pantone__more').open).toBe(false);
  });
});
