/**
 * PresetBar — Escolha → Exemplos: as paletas prontas do Color Hunt com um clique (RF-19, RF-38).
 *
 * v2.0.0: os exemplos são uma das 5 maneiras de começar. Por isso entram pela porta única
 * (PaletteStore.applyPreset → usePalette), e há o botão "Sortear um exemplo" (o antigo
 * "Gerar paleta" aleatório virou isto).
 */
import { Dom } from './Dom.js';
import { Icons } from './Icons.js';

export class PresetBar {
  #root;
  #store;

  constructor({ root, store }) {
    this.#root = root;
    this.#store = store;
  }

  mount() {
    const buttons = this.#store.presets.list().map((preset) =>
      Dom.el('button', {
        type: 'button',
        class: 'btn btn--ghost preset',
        'data-preset': preset.id,
        'aria-label': `Usar a paleta ${preset.name}: ${preset.hexes.join(', ')}`,
        title: preset.description,
        on: { click: () => this.#store.applyPreset(preset.id) },
      }, [
        Dom.el('span', { class: 'preset__dots', 'aria-hidden': 'true' },
          preset.hexes.map((hex) => Dom.el('span', { class: 'preset__dot', style: { background: hex } }))),
        preset.name,
      ]),
    );
    const random = Dom.el('button', {
      type: 'button',
      class: 'btn btn--primary preset__random',
      'data-action': 'random-preset',
      on: { click: () => this.#store.useRandomPreset() },
    }, [Icons.svg('shuffle'), 'Sortear um exemplo']);
    Dom.replace(this.#root, [
      Dom.el('div', { class: 'presets__list', role: 'group', 'aria-label': 'Paletas prontas' }, buttons),
      random,
    ]);
  }
}
