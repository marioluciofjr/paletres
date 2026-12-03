/**
 * PantoneCatalog — as Cores do Ano da Pantone, de 2000 a 2027 (RF-40).
 *
 * Fonte dos dados: o PDF "Cor do ano - PANTONE - compilado", montado pelo Mário.
 * Os HEX são APROXIMADOS (vêm do site Color Name): uma cor Pantone é definida em tinta e
 * tecido (TCX = "Textile Cotton eXtended"), e a tela só consegue chegar perto dela.
 * Os links foram conferidos em 02/12/2026.
 *
 * PANTONE® é marca registrada da Pantone LLC. O Paletrês não tem relação com a Pantone:
 * só cita o nome e o código de cada cor, como referência (ADR-21).
 */
import { Color } from '../color/Color.js';

const BR = 'https://www.pantone.com.br';
const US = 'https://www.pantone.com/articles/color-of-the-year';
const CN = 'https://www.color-name.com';

/** [ano, código, nome, HEX, links do anúncio/paletas (ou null), slug do Color Name, dupla (ou null)] */
const DATA = [
  [2027, '14-4812', 'Aqua Splash', '#85CED1', `${BR}/artigos/cor-do-ano/crie-com-a-pantone-14-4812-aqua-splash-a-pantone-cor-do-ano-2027/`, `${BR}/artigos/cor-do-ano/harmonias-da-pantone-cor-do-ano-2027/`, 'aqua-splash'],
  [2026, '11-4201', 'Cloud Dancer', '#D0BFC3', `${BR}/artigos/cor-do-ano/como-usar-a-pantone-cor-do-ano-2026-em-produtos/`, `${BR}/artigos/cor-do-ano/paletas-de-cores-da-pantone-cor-do-ano-2026/`, 'cloud-dancer'],
  [2025, '17-1230', 'Mocha Mousse', '#A47764', `${BR}/artigos/cor-do-ano/crie-com-pantone-a-cor-do-ano-2025/`, `${BR}/artigos/cor-do-ano/paletas-de-cores-pantone-17-1230-mocha-mousse/`, 'mocha-mousse'],
  [2024, '13-1023', 'Peach Fuzz', '#FFBE98', `${BR}/artigos/cor-do-ano/envelop-yourself-in-pantone-13-1023-peach-fuzz/`, `${BR}/paletas-de-cores-cor-do-ano-2024/`, 'peach-fuzz'],
  [2023, '18-1750', 'Viva Magenta', '#BB2649', `${US}/what-is-color-of-the-year`, null, 'viva-magenta'],
  [2022, '17-3938', 'Very Peri', '#6667AB', `${BR}/artigos/cor-do-ano/cor-do-ano-2022/`, `${BR}/paletas-de-cores/`, 'very-peri'],
  [2021, '13-0647', 'Illuminating', '#F5DF4D', `${BR}/artigos/cor-do-ano/cor-do-ano-2021/`, null, 'illuminating', { code: '17-5104', name: 'Ultimate Gray' }],
  [2020, '19-4052', 'Classic Blue', '#0F4C81', `${BR}/artigos/cor-do-ano/cor-do-ano-2020/`, null, 'classic-blue'],
  [2019, '16-1546', 'Living Coral', '#F36F63', `${US}/color-of-the-year-2019`, null, 'living-coral'],
  [2018, '18-3838', 'Ultra Violet', '#5F4A8B', `${US}/color-of-the-year-2018`, null, 'ultra-violet-pantone'],
  [2017, '15-0343', 'Greenery', '#88B04B', `${US}/color-of-the-year-2017`, null, 'greenery'],
  [2016, '13-1520', 'Rose Quartz', '#F7CACA', `${US}/color-of-the-year-2016`, null, 'rose-quartz', { code: '15-3919', name: 'Serenity' }],
  [2015, '18-1438', 'Marsala', '#964F4C', null, null, 'marsala'],
  [2014, '18-3224', 'Radiant Orchid', '#AD5E99', null, null, 'radiant-orchid'],
  [2013, '17-5641', 'Emerald', '#009473', null, null, 'emerald-pantone'],
  [2012, '17-1463', 'Tangerine Tango', '#DD4124', null, null, 'tangerine-tango'],
  [2011, '18-2120', 'Honeysuckle', '#E76486', null, null, 'honeysuckle-pantone'],
  [2010, '15-5519', 'Turquoise', '#45B5AA', null, null, 'turquoise-pantone'],
  [2009, '14-0848', 'Mimosa', '#F0C05A', null, null, 'mimosa-pantone'],
  [2008, '18-3943', 'Blue Iris', '#5A5B9F', null, null, 'blue-iris'],
  [2007, '19-1557', 'Chili Pepper', '#9B2335', null, null, 'chili-pepper'],
  [2006, '13-1106', 'Sand Dollar', '#DECDBE', null, null, 'sand-dollar'],
  [2005, '15-5217', 'Blue Turquoise', '#54B0AF', null, null, 'blue-turquoise'],
  [2004, '17-1456', 'Tigerlily', '#E2583E', null, null, 'tigerlily'],
  [2003, '14-4811', 'Aqua Sky', '#7BC4C4', null, null, 'aqua-sky'],
  [2002, '19-1664', 'True Red', '#BF1932', null, null, 'true-red-pantone'],
  [2001, '17-2031', 'Fuchsia Rose', '#C74375', null, null, 'fuchsia-rose'],
  [2000, '15-4020', 'Cerulean', '#9BB7D4', null, null, 'cerulean-pantone'],
];

export class PantoneCatalog {
  static FIRST_YEAR = 2000;
  static LAST_YEAR = 2027;
  /** O artigo da Pantone que explica como a Cor do Ano é escolhida (pedido do Mário: tem de aparecer no site). */
  static SELECTION_ARTICLE = `${BR}/artigos/cor-do-ano/como-a-pantone-seleciona-a-pantone-cor-do-ano/`;
  /** Página institucional da Pantone (a versão em português não existe mais). */
  static ABOUT = 'https://www.pantone.com/about-pantone';

  #entries;

  constructor() {
    this.#entries = Object.freeze(DATA.map(([year, code, name, hex, announcement, palettes, slug, duo = null]) => {
      const links = { colorName: `${CN}/${slug}.color` };
      if (announcement) links.announcement = announcement;
      if (palettes) links.palettes = palettes;
      return Object.freeze({ year, code, name, hex, color: Color.fromHex(hex), links: Object.freeze(links), duo: duo ? Object.freeze(duo) : null });
    }));
  }

  /** Todos os anos, do mais recente para o mais antigo. */
  list() {
    return this.#entries;
  }

  /** A cor de um ano. Lança RangeError fora de 2000 a 2027. */
  get(year) {
    const entry = this.#entries.find((e) => e.year === Number(year));
    if (!entry) throw new RangeError(`A Cor do Ano Pantone vai de ${PantoneCatalog.FIRST_YEAR} a ${PantoneCatalog.LAST_YEAR} (recebeu ${year}).`);
    return entry;
  }
}
