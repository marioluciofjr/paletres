/**
 * PantoneCard — o "cartão de cor" da Cor do Ano, recriado em HTML (RF-40, ADR-21).
 *
 * Imita o formato dos cartões de cor (bloco da cor em cima, faixa com código e nome embaixo),
 * mas SEM o logotipo da Pantone, que é marca registrada. O texto é texto de verdade:
 * leitor de tela lê, dá para copiar o código e não há imagem para baixar.
 * O bloco da cor fica na moldura preta das cores do usuário (exceção do DESIGN §1.1).
 */
import { Dom } from './Dom.js';

export class PantoneCard {
  /**
   * @param {object} entry um ano do PantoneCatalog
   * @returns {HTMLElement}
   */
  static render(entry) {
    const links = [
      entry.links.announcement && ['Anúncio oficial da Pantone', entry.links.announcement],
      entry.links.palettes && ['Dicas de paletas da Pantone', entry.links.palettes],
      ['Ficha da cor no Color Name', entry.links.colorName],
    ].filter(Boolean);
    return Dom.el('figure', { class: 'pantone-card' }, [
      Dom.el('div', { class: 'pantone-card__chip frame', style: { background: entry.hex }, role: 'img', 'aria-label': `Amostra da cor ${entry.name}, ${entry.hex}` }),
      Dom.el('figcaption', { class: 'pantone-card__info' }, [
        Dom.el('p', { class: 'pantone-card__year', text: `Cor do Ano ${entry.year}` }),
        Dom.el('p', { class: 'pantone-card__code', text: `PANTONE ${entry.code} TCX` }),
        Dom.el('p', { class: 'pantone-card__name', text: entry.name }),
        Dom.el('p', { class: 'pantone-card__hex', text: `HEX aproximado: ${entry.hex}` }),
        entry.duo
          ? Dom.el('p', { class: 'pantone-card__duo', text: `Em ${entry.year}, a Pantone escolheu uma dupla: ${entry.name} e PANTONE ${entry.duo.code} ${entry.duo.name}.` })
          : null,
        Dom.el('ul', { class: 'pantone-card__links' }, links.map(([text, href]) => Dom.el('li', {}, [
          Dom.el('a', { href, target: '_blank', rel: 'noopener noreferrer' }, [text, Dom.el('span', { class: 'visually-hidden', text: ' (abre em nova aba)' })]),
        ]))),
      ]),
    ]);
  }
}
