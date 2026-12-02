/**
 * ChooseTabs — as 5 maneiras de começar da seção Escolha, em abas (RF-38, v2.0.0).
 *
 * Segue o padrão de abas do WAI-ARIA (Authoring Practices):
 *  - só a aba ativa entra na ordem do Tab (tabindex 0); as outras ficam com -1 ("roving tabindex");
 *  - setas ← → andam entre as abas (dando a volta), Home vai à primeira, End à última;
 *  - a aba recebe o foco e já mostra o painel (ativação automática: abrir um painel é instantâneo).
 * O HTML das abas e dos painéis fica no index.html (o Google lê todo o conteúdo);
 * esta classe só cuida do comportamento.
 *
 * Auditoria a11y-web da v2.0.0:
 *  - B1: a linha de descrição de cada aba (.choose__desc) vira DESCRIÇÃO (aria-describedby), e não
 *    parte do nome: o leitor de tela diz "Pantone, aba" e, em seguida, a explicação.
 *  - B6: um link para "#painel-pantone" (ex.: no Aprenda) abre a aba Pantone e leva o foco a ela.
 */
import { Dom } from './Dom.js';

export class ChooseTabs {
  #root;
  #win;
  #tabs = [];

  constructor({ root, win = window }) {
    this.#root = root;
    this.#win = win;
  }

  mount() {
    this.#tabs = [...this.#root.querySelectorAll('[role="tab"]')];
    for (const tab of this.#tabs) {
      tab.addEventListener('click', () => this.#activate(tab));
      tab.addEventListener('keydown', (e) => this.#onKey(e));
      ChooseTabs.#describe(tab);
    }
    const current = this.#tabs.find((t) => t.getAttribute('aria-selected') === 'true') ?? this.#tabs[0];
    this.#activate(current, { focus: false });
    this.#win.addEventListener('hashchange', () => this.#fromHash());
    this.#fromHash();
  }

  /** Abre uma aba pelo nome do painel (ex.: "pantone" para #painel-pantone). */
  select(name, { focus = false } = {}) {
    const tab = this.#tabs.find((t) => t.getAttribute('aria-controls') === `painel-${name}`);
    if (tab) this.#activate(tab, { focus });
  }

  /** A descrição visível da aba deixa de fazer parte do nome e vira descrição. */
  static #describe(tab) {
    const desc = tab.querySelector('.choose__desc');
    if (!desc) return;
    desc.id ||= Dom.uid('aba-descricao');
    desc.setAttribute('aria-hidden', 'true');
    tab.setAttribute('aria-describedby', desc.id);
  }

  /** Endereço com "#painel-nome": abre aquela aba (o painel escondido não rolaria sozinho). */
  #fromHash() {
    const match = /^#painel-([\w-]+)$/.exec(this.#win.location.hash);
    if (match) this.select(match[1], { focus: true });
  }

  #activate(tab, { focus = true } = {}) {
    for (const t of this.#tabs) {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = this.#root.querySelector(`#${t.getAttribute('aria-controls')}`);
      if (panel) panel.hidden = !on;
    }
    if (focus) tab.focus();
  }

  #onKey(e) {
    const i = this.#tabs.indexOf(e.currentTarget);
    const last = this.#tabs.length - 1;
    const next = { ArrowRight: i === last ? 0 : i + 1, ArrowLeft: i === 0 ? last : i - 1, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    this.#activate(this.#tabs[next]);
  }
}
