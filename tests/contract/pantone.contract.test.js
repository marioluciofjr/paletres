// Contrato do catálogo Pantone Cor do Ano (RF-40): os dados vêm do PDF do Mário
// ("Cor do ano - PANTONE - compilado", HEX aproximados do Color Name). Estes valores não podem mudar sem querer.
import { describe, it, expect } from 'vitest';
import { PantoneCatalog } from '../../src/domain/pantone/PantoneCatalog.js';
import { Color } from '../../src/domain/color/Color.js';

const catalog = new PantoneCatalog();

describe('PantoneCatalog: contrato dos dados', () => {
  it('tem os 28 anos, de 2027 a 2000, sem buracos', () => {
    const years = catalog.list().map((e) => e.year);
    expect(years).toHaveLength(28);
    expect(years[0]).toBe(2027);
    expect(years.at(-1)).toBe(2000);
    years.forEach((y, i) => { if (i > 0) expect(years[i - 1] - y).toBe(1); });
  });

  it.each([
    [2027, '14-4812', 'Aqua Splash', '#85CED1'],
    [2026, '11-4201', 'Cloud Dancer', '#D0BFC3'],
    [2025, '17-1230', 'Mocha Mousse', '#A47764'],
    [2024, '13-1023', 'Peach Fuzz', '#FFBE98'],
    [2023, '18-1750', 'Viva Magenta', '#BB2649'],
    [2022, '17-3938', 'Very Peri', '#6667AB'],
    [2021, '13-0647', 'Illuminating', '#F5DF4D'],
    [2020, '19-4052', 'Classic Blue', '#0F4C81'],
    [2019, '16-1546', 'Living Coral', '#F36F63'],
    [2018, '18-3838', 'Ultra Violet', '#5F4A8B'],
    [2017, '15-0343', 'Greenery', '#88B04B'],
    [2016, '13-1520', 'Rose Quartz', '#F7CACA'],
    [2015, '18-1438', 'Marsala', '#964F4C'],
    [2014, '18-3224', 'Radiant Orchid', '#AD5E99'],
    [2013, '17-5641', 'Emerald', '#009473'],
    [2012, '17-1463', 'Tangerine Tango', '#DD4124'],
    [2011, '18-2120', 'Honeysuckle', '#E76486'],
    [2010, '15-5519', 'Turquoise', '#45B5AA'],
    [2009, '14-0848', 'Mimosa', '#F0C05A'],
    [2008, '18-3943', 'Blue Iris', '#5A5B9F'],
    [2007, '19-1557', 'Chili Pepper', '#9B2335'],
    [2006, '13-1106', 'Sand Dollar', '#DECDBE'],
    [2005, '15-5217', 'Blue Turquoise', '#54B0AF'],
    [2004, '17-1456', 'Tigerlily', '#E2583E'],
    [2003, '14-4811', 'Aqua Sky', '#7BC4C4'],
    [2002, '19-1664', 'True Red', '#BF1932'],
    [2001, '17-2031', 'Fuchsia Rose', '#C74375'],
    [2000, '15-4020', 'Cerulean', '#9BB7D4'],
  ])('%i: PANTONE %s %s = %s', (year, code, name, hex) => {
    const e = catalog.get(year);
    expect([e.code, e.name, e.hex]).toEqual([code, name, hex]);
    expect(e.color.equals(Color.fromHex(hex))).toBe(true);
  });

  it('todo ano tem o link do Color Name; os links são https', () => {
    for (const e of catalog.list()) {
      expect(e.links.colorName).toMatch(/^https:\/\/www\.color-name\.com\/.+\.color$/);
      for (const url of Object.values(e.links)) expect(url).toMatch(/^https:\/\//);
    }
  });

  it('o anúncio oficial existe de 2016 a 2027; as dicas de paletas, em 2022 e de 2024 a 2027', () => {
    const withAnnouncement = catalog.list().filter((e) => e.links.announcement).map((e) => e.year);
    expect(withAnnouncement).toEqual([2027, 2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016]);
    const withPalettes = catalog.list().filter((e) => e.links.palettes).map((e) => e.year);
    expect(withPalettes).toEqual([2027, 2026, 2025, 2024, 2022]);
  });

  it('2016 e 2021 foram duplas de cores (artigo da Pantone sobre a seleção)', () => {
    expect(catalog.get(2016).duo).toEqual({ code: '15-3919', name: 'Serenity' });
    expect(catalog.get(2021).duo).toEqual({ code: '17-5104', name: 'Ultimate Gray' });
    expect(catalog.get(2027).duo).toBeNull();
  });

  it('o artigo "Como a Pantone seleciona a Cor do Ano" fica no catálogo (é a fonte do Aprenda)', () => {
    expect(PantoneCatalog.SELECTION_ARTICLE).toBe('https://www.pantone.com.br/artigos/cor-do-ano/como-a-pantone-seleciona-a-pantone-cor-do-ano/');
  });

  it('ano fora de 2000 a 2027 é recusado com uma mensagem clara', () => {
    expect(() => catalog.get(1999)).toThrow(/2000 a 2027/);
    expect(() => catalog.get(2028)).toThrow(/2000 a 2027/);
  });
});
