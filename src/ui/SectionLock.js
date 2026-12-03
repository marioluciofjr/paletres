/**
 * SectionLock — o aviso "Escolha uma paleta primeiro" das seções (RF-37, ADR-20, v2.0.0).
 *
 * Na v1.x, a ferramenta inteira ficava escondida atrás de um "portão" até o clique em
 * "Gerar paleta". Na 2.0, as 5 seções aparecem sempre: quem chega vê tudo o que o site faz.
 * Enquanto não há paleta, Ajuste, Compare e Exporte mostram um aviso no lugar das ferramentas.
 *
 * Como a página marca as partes:
 *  - [data-lock="notice"]  o aviso, visível só SEM paleta;
 *  - [data-lock="content"] as ferramentas, visíveis só COM paleta;
 *  - [data-gate="locked"] / [data-gate="started"] os dois botões do início
 *    ("Escolher minha paleta" e "Ver minha paleta");
 *  - [data-component="restore"] o "Recuperar minha paleta", logo depois de um "Começar do zero".
 */
import { StoreEvent } from '../app/PaletteStore.js';

export class SectionLock {
  #doc;
  #win;
  #store;
  #bus;
  #toast;

  constructor({ doc, win = window, store, bus, toast }) {
    this.#doc = doc;
    this.#win = win;
    this.#store = store;
    this.#bus = bus;
    this.#toast = toast;
  }

  mount() {
    // "Começar do zero" mora na Escolha (pedido do Mário, RF-44): é onde a paleta nasce e onde
    // o "Recuperar minha paleta" aparece logo depois. Ele só fica visível com paleta ([data-lock="content"]).
    this.#doc.querySelector('[data-action="reset"]')?.addEventListener('click', () => this.#store.reset());
    this.#doc.querySelector('[data-action="restore"]')?.addEventListener('click', () => {
      if (!this.#store.restore()) return;
      this.#toast.show(this.#store.state.message.text);
      // O botão some junto com o aviso: o foco vai para onde a paleta reaparece (auditoria a11y-web A1).
      this.#doc.getElementById('ajuste-title')?.focus();
    });
    this.#bus.on(StoreEvent.STARTED, () => this.#render());
    // Toda paleta escolhida (a primeira ou uma troca) ganha o mesmo aviso, com o próximo passo.
    this.#bus.on(StoreEvent.CHOSEN, () => this.#toast.show(this.#store.state.message.text));
    this.#bus.on(StoreEvent.RESET, () => this.#onReset());
    this.#render();
  }

  #render() {
    const { started } = this.#store.state;
    for (const el of this.#doc.querySelectorAll('[data-lock]')) {
      el.hidden = el.dataset.lock === 'notice' ? started : !started;
    }
    for (const el of this.#doc.querySelectorAll('[data-gate]')) {
      el.hidden = el.dataset.gate === 'locked' ? started : !started;
    }
    // "Recuperar minha paleta" só aparece logo depois de um "Começar do zero".
    const restore = this.#doc.querySelector('[data-component="restore"]');
    if (restore) restore.hidden = started || !this.#store.canRestore;
    // "Pular para a ferramenta": sem paleta, para a Escolha; com paleta, para o Ajuste.
    const skip = this.#doc.querySelector('[data-component="skip-link"]');
    if (skip) skip.setAttribute('href', started ? '#ajuste-title' : '#escolha-title');
  }

  /** "Começar do zero": volta os avisos e leva a pessoa à Escolha, com o foco no título. */
  #onReset() {
    this.#render();
    this.#toast.show(this.#store.state.message.text);
    const smooth = !this.#win.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.#doc.getElementById('escolha')?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    this.#doc.getElementById('escolha-title')?.focus({ preventScroll: true });
  }
}
