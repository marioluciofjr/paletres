/**
 * HexEntryForm — "Sua paleta": a pessoa digita os 3 códigos HEX que já tem (RF-39, v2.0.0).
 *
 * Aceita o código com ou sem "#" e com 3 ou 6 dígitos ("fff" vira "#FFFFFF"), e tira
 * espaços colados sem querer. Cada campo mostra a cor assim que o código fica válido.
 * Ao enviar: com os 3 válidos, a paleta entra pela porta única (PaletteStore.usePalette);
 * senão, cada campo com problema ganha uma mensagem em texto e o foco vai para o primeiro.
 */
import { Color } from '../domain/color/Color.js';
import { StoreEvent } from '../app/PaletteStore.js';
import { Palette } from '../domain/palette/Palette.js';
import { Dom } from './Dom.js';
import { Icons } from './Icons.js';

const EXAMPLES = Object.freeze(['264653', '#E9C46A', 'F4F1DE']);

export class HexEntryForm {
  #root;
  #store;
  #bus;
  #fields = [];

  constructor({ root, store, bus = null }) {
    this.#root = root;
    this.#store = store;
    this.#bus = bus;
  }

  mount() {
    this.#fields = Palette.LABELS.map((label, i) => this.#field(label, i));
    const form = Dom.el('form', { class: 'hex-entry', novalidate: true, on: { submit: (e) => this.#submit(e) } }, [
      Dom.el('div', { class: 'hex-entry__fields' }, this.#fields.map((f) => f.wrapper)),
      Dom.el('button', { type: 'submit', class: 'btn btn--primary', 'data-action': 'use-hex' }, [Icons.svg('check'), 'Usar esta paleta']),
    ]);
    Dom.replace(this.#root, [form]);
    // "Começar do zero" (RF-44): os 3 campos voltam em branco, sem amostra e sem erro.
    this.#bus?.on(StoreEvent.RESET, () => this.#clear());
  }

  #clear() {
    for (const f of this.#fields) {
      f.input.value = '';
      f.swatch.style.background = '';
      this.#clearError(f);
    }
  }

  #field(label, i) {
    const id = Dom.uid(`hex-${label}`);
    const errorId = Dom.uid(`hex-${label}-erro`);
    const hintId = Dom.uid(`hex-${label}-dica`);
    const swatch = Dom.el('span', { class: 'hex-entry__swatch frame', 'aria-hidden': 'true' });
    const error = Dom.el('p', { class: 'field__error', id: errorId });
    const input = Dom.el('input', {
      id,
      class: 'input input--hex',
      type: 'text',
      inputmode: 'text',
      autocomplete: 'off',
      spellcheck: 'false',
      maxlength: '9',
      placeholder: `ex.: ${EXAMPLES[i]}`,
      'aria-describedby': `${hintId} ${errorId}`,
      on: { input: () => this.#onInput(i) },
    });
    const wrapper = Dom.el('div', { class: 'field hex-entry__field' }, [
      Dom.el('label', { class: 'field__label', for: id, text: `Cor ${label}` }),
      Dom.el('div', { class: 'hex-entry__row' }, [swatch, input]),
      Dom.el('p', { class: 'field__label hex-entry__hint', id: hintId, text: 'Com ou sem #, 3 ou 6 dígitos.' }),
      error,
    ]);
    return { label, input, swatch, error, wrapper };
  }

  /** Mostra a cor assim que o código fica válido e tira o erro anterior. */
  #onInput(i) {
    const f = this.#fields[i];
    const value = Color.normalizeInput(f.input.value);
    f.swatch.style.background = Color.isValidHex(value) ? Color.fromHex(value).hex : '';
    if (f.input.hasAttribute('aria-invalid')) this.#clearError(f);
  }

  #submit(e) {
    e.preventDefault();
    const colors = this.#fields.map((f) => this.#validate(f));
    if (colors.every(Boolean)) {
      this.#store.usePalette(new Palette(colors), { kind: 'success', text: `Sua paleta (${colors.map((c) => c.hex).join(', ')}) foi aplicada. Agora confira o contraste na seção Ajuste.` });
      return;
    }
    this.#fields.find((f) => f.input.hasAttribute('aria-invalid'))?.input.focus();
  }

  /** Devolve a cor do campo, ou null (e escreve o erro) se ele estiver vazio ou inválido. */
  #validate(f) {
    const value = Color.normalizeInput(f.input.value);
    if (!value) return this.#error(f, `Digite o código da cor ${f.label}.`);
    if (!Color.isValidHex(value)) return this.#error(f, `"${value}" não é um código HEX válido. Use 3 ou 6 dígitos (0 a 9 e A a F), com ou sem #.`);
    this.#clearError(f);
    return Color.fromHex(value);
  }

  #error(f, message) {
    f.error.textContent = message;
    f.input.setAttribute('aria-invalid', 'true');
    return null;
  }

  #clearError(f) {
    f.error.textContent = '';
    f.input.removeAttribute('aria-invalid');
  }
}
