/**
 * PantonePanel — Escolha → Pantone: começar pela Cor do Ano (RF-40, v2.0.0).
 *
 * A pessoa escolhe o ano (2000 a 2027) e vê:
 *  - o card da cor, recriado em código (PantoneCard), com os links oficiais do ano;
 *  - a SUGESTÃO AUTOMÁTICA: a Cor do Ano como cor A (travada) + 2 cores para o contraste;
 *  - "Ver outras harmonias": a mesma ideia com cada uma das 11 harmonias.
 * O cálculo fica no PantonePaletteBuilder; este painel só desenha e chama a porta única
 * (PaletteStore.usePalette). O resultado de cada ano é guardado, para não recalcular.
 */
import { PantoneCatalog } from '../domain/pantone/PantoneCatalog.js';
import { Palette } from '../domain/palette/Palette.js';
import { PantonePaletteBuilder } from '../app/PantonePaletteBuilder.js';
import { StoreEvent } from '../app/PaletteStore.js';
import { Dom } from './Dom.js';
import { Icons } from './Icons.js';
import { PantoneCard } from './PantoneCard.js';

export class PantonePanel {
  #root;
  #store;
  #bus;
  #catalog;
  #builder;
  #cache = new Map();
  #select;
  #cardSlot;
  #suggestion;
  #options;
  #live;
  #liveTimer = null;

  constructor({ root, store, bus = null, catalog = new PantoneCatalog(), builder = new PantonePaletteBuilder() }) {
    this.#root = root;
    this.#store = store;
    this.#bus = bus;
    this.#catalog = catalog;
    this.#builder = builder;
  }

  mount() {
    const selectId = Dom.uid('ano-pantone');
    this.#select = Dom.el('select', { id: selectId, class: 'select', on: { change: () => this.#onYearChange() } },
      this.#catalog.list().map((e) => Dom.el('option', { value: String(e.year), text: `${e.year}: ${e.name}` })));
    this.#cardSlot = Dom.el('div', { class: 'pantone__card' });
    this.#suggestion = Dom.el('div', { class: 'image-suggestion pantone__suggestion' });
    this.#options = Dom.el('ul', { class: 'pantone-options' });
    this.#live = Dom.el('p', { class: 'visually-hidden', role: 'status' });

    Dom.replace(this.#root, [
      Dom.el('div', { class: 'field pantone__year' }, [
        Dom.el('label', { class: 'field__label', for: selectId, text: 'Escolha o ano da Cor do Ano Pantone' }),
        this.#select,
      ]),
      this.#live,
      Dom.el('div', { class: 'pantone__layout' }, [
        this.#cardSlot,
        Dom.el('div', { class: 'pantone__result' }, [
          this.#suggestion,
          Dom.el('details', { class: 'pantone__more' }, [
            // A seta gira quando a lista abre: quem enxerga vê o estado (o leitor de tela já ouve "expandido").
            Dom.el('summary', { class: 'btn btn--ghost' }, ['Ver outras harmonias com esta cor', Dom.el('span', { class: 'pantone__chevron', 'aria-hidden': 'true', text: '▾' })]),
            Dom.el('p', { class: 'field__label', text: 'Cada harmonia usa a Cor do Ano como tom base. A Cor do Ano continua sendo a cor A em todas.' }),
            this.#options,
          ]),
        ]),
      ]),
      Dom.el('p', { class: 'pantone__article' }, [
        Icons.svg('external'),
        Dom.el('a', { href: PantoneCatalog.SELECTION_ARTICLE, target: '_blank', rel: 'noopener noreferrer' },
          ['Como a Pantone escolhe a Cor do Ano (artigo da Pantone)', Dom.el('span', { class: 'visually-hidden', text: ' (abre em nova aba)' })]),
      ]),
      Dom.el('p', { class: 'pantone__legal' }, 'PANTONE® é marca registrada da Pantone LLC. O Paletrês não tem relação com a Pantone: só cita o código e o nome de cada Cor do Ano, como referência. Os HEX são aproximados (fonte: Color Name), porque uma cor Pantone é definida em tinta e tecido, e a tela só chega perto dela.'),
    ]);
    this.#render();
    // "Começar do zero" (RF-44): volta para o ano mais recente, com "Ver outras harmonias" fechado.
    this.#bus?.on(StoreEvent.RESET, () => this.#resetYear());
  }

  #resetYear() {
    clearTimeout(this.#liveTimer);
    this.#live.textContent = '';
    this.#select.value = String(this.#catalog.list()[0].year);
    const more = this.#root.querySelector('.pantone__more');
    if (more) more.open = false;
    this.#render();
  }

  #render() {
    const entry = this.#catalog.get(Number(this.#select.value));
    const built = this.#build(entry);
    Dom.replace(this.#cardSlot, [PantoneCard.render(entry)]);
    this.#renderSuggestion(entry, built.auto);
    Dom.replace(this.#options, built.options.map((option) => this.#optionRow(entry, option)));
  }

  /**
   * Troca de ano: redesenha na hora e anuncia com pausa de 600 ms. No Windows, as setas num
   * seletor fechado trocam de ano a cada tecla; sem a pausa, o leitor de tela falaria todos (a11y-web B4).
   */
  #onYearChange() {
    this.#render();
    const entry = this.#catalog.get(Number(this.#select.value));
    const { auto } = this.#build(entry);
    clearTimeout(this.#liveTimer);
    this.#live.textContent = '';
    this.#liveTimer = setTimeout(() => {
      this.#live.textContent = `${entry.year}, ${entry.name}: sugestão com contraste ${auto.result.level}, harmonia ${auto.harmony.name}.`;
    }, 600);
  }

  /** Calcula uma vez por ano e guarda. */
  #build(entry) {
    if (!this.#cache.has(entry.year)) this.#cache.set(entry.year, this.#builder.build(entry));
    return this.#cache.get(entry.year);
  }

  #renderSuggestion(entry, { harmony, result }) {
    Dom.replace(this.#suggestion, [
      Dom.el('div', { class: 'image-suggestion__title' }, [
        Dom.el('h4', { text: 'Sugestão automática' }),
        Dom.el('span', { class: 'badge', text: `Contraste ${result.level}` }),
      ]),
      Dom.el('ul', { class: 'image-suggestion__list' }, result.palette.colors.map((color, i) => Dom.el('li', { class: 'image-suggestion__swatch' }, [
        Dom.el('span', { class: 'image-suggestion__chip frame', style: { background: color.hex }, 'aria-hidden': 'true' }),
        Dom.el('span', {}, [Dom.el('strong', { text: `Cor ${Palette.LABELS[i]}` }), ` ${color.hex} `,
          Dom.el('span', { class: 'image-suggestion__origin', text: i === 0 ? `(${entry.name}, a Cor do Ano)` : `(${harmony.name.toLowerCase()})` })]),
      ]))),
      // Auditoria UX (item 4): a ação principal vem logo depois das cores; o texto técnico, depois dela.
      Dom.el('button', { type: 'button', class: 'btn btn--primary', 'data-action': 'use-pantone', on: { click: () => this.#use(entry, harmony, result) } },
        [Icons.svg('check'), 'Usar esta paleta']),
      Dom.el('p', { class: 'image-suggestion__message', text: `Harmonia que deu o melhor contraste: ${harmony.name}. ${result.message}` }),
    ]);
  }

  #optionRow(entry, { harmony, result }) {
    const swatches = result.ok
      ? Dom.el('span', { class: 'pantone-option__chips', 'aria-hidden': 'true' }, result.palette.colors.map((c) => Dom.el('span', { class: 'preset__dot', style: { background: c.hex } })))
      : null;
    const action = result.ok
      ? Dom.el('button', {
        type: 'button',
        class: 'btn btn--ghost btn--sm',
        // O nome acessível começa pelo texto visível ("Usar esta"): quem usa comando de voz fala o que vê (WCAG 2.5.3).
        'aria-label': `Usar esta: harmonia ${harmony.name}, ${result.palette.hexes.join(', ')}, contraste ${result.level}`,
        on: { click: () => this.#use(entry, harmony, result) },
      }, 'Usar esta')
      : Dom.el('span', { class: 'field__label', text: 'Não chega ao AA' });
    return Dom.el('li', { class: 'pantone-option' }, [
      Dom.el('span', { class: 'pantone-option__name', text: harmony.name }),
      swatches,
      result.ok ? Dom.el('span', { class: 'pantone-option__hexes', text: result.palette.hexes.join(' ') }) : null,
      result.ok ? Dom.el('span', { class: 'badge', text: result.level }) : null,
      action,
    ]);
  }

  #use(entry, harmony, result) {
    this.#store.usePalette(result.palette, {
      kind: 'success',
      text: `Paleta da Cor do Ano ${entry.year} (${entry.name}) com a harmonia ${harmony.name} aplicada, com contraste ${result.level}. Agora ajuste e confira na seção Ajuste.`,
    });
  }
}
