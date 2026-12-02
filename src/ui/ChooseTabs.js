/**
 * ChooseTabs — as 5 maneiras de começar da seção Escolha, em abas (RF-38, v2.0.0).
 *
 * Segue o padrão de abas do WAI-ARIA (Authoring Practices):
 *  - só a aba ativa entra na ordem do Tab (tabindex 0); as outras ficam com -1 ("roving tabindex");
 *  - setas ← → andam entre as abas (dando a volta), Home vai à primeira, End à última;
 *  - a aba recebe o foco e já mostra o painel (ativação automática: abrir um painel é instantâneo).
 * O HTML das abas e dos painéis fica no index.html (o Google lê todo o conteúdo);
 * esta classe só cuida do comportamento.
 */
export class ChooseTabs {
  #root;
  #tabs = [];

  constructor({ root }) {
    this.#root = root;
  }

  mount() {
    this.#tabs = [...this.#root.querySelectorAll('[role="tab"]')];
    for (const tab of this.#tabs) {
      tab.addEventListener('click', () => this.#activate(tab));
      tab.addEventListener('keydown', (e) => this.#onKey(e));
    }
    const current = this.#tabs.find((t) => t.getAttribute('aria-selected') === 'true') ?? this.#tabs[0];
    this.#activate(current, { focus: false });
  }

  /** Abre uma aba pelo nome do painel (ex.: "pantone" para #painel-pantone). */
  select(name) {
    const tab = this.#tabs.find((t) => t.getAttribute('aria-controls') === `painel-${name}`);
    if (tab) this.#activate(tab, { focus: false });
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
