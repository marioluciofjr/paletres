// Testes da paleta a partir da Cor do Ano Pantone (RF-40, ADR-22): a cor do ano é a cor A e nunca muda.
import { describe, it, expect } from 'vitest';
import { Color } from '../../src/domain/color/Color.js';
import { PaletteSuggester } from '../../src/domain/image/PaletteSuggester.js';
import { Wcag2Contrast } from '../../src/domain/contrast/Wcag2Contrast.js';
import { PantoneCatalog } from '../../src/domain/pantone/PantoneCatalog.js';
import { PantonePaletteBuilder } from '../../src/app/PantonePaletteBuilder.js';

const wcag = new Wcag2Contrast();
const catalog = new PantoneCatalog();
const builder = new PantonePaletteBuilder();
/** Contraste entre o fundo e o texto que a sugestão escolheu. */
const textRatio = (r) => wcag.measure(r.palette.at(r.backgroundIndex), r.palette.at(r.textIndex));

describe('PaletteSuggester.withFixed (cor travada)', () => {
  const suggester = new PaletteSuggester();
  const fixed = { color: Color.fromHex('#A47764') }; // Mocha Mousse: uma cor média, difícil para contraste
  const pairs = [
    { colors: [Color.fromHex('#F2E8DF'), Color.fromHex('#2B1A14')], tag: 'claro-escuro' },
    { colors: [Color.fromHex('#B08070'), Color.fromHex('#9A6E5C')], tag: 'parecidas' },
  ];

  it('a cor travada nunca muda e termina como cor A', () => {
    const r = suggester.withFixed(fixed, pairs);
    expect(r.ok).toBe(true);
    expect(r.palette.at(0).hex).toBe('#A47764');
    expect(r.adjusted).not.toContain(0);
  });

  it('a cor travada pode ser texto ou destaque: o fundo pode ser B ou C', () => {
    const r = suggester.withFixed(fixed, pairs);
    expect([0, 1, 2]).toContain(r.backgroundIndex);
    expect(textRatio(r)).toBeGreaterThanOrEqual(7);
    expect(r.level).toBe('AAA');
  });

  it('diz de qual par (tag) veio a sugestão', () => {
    expect(suggester.withFixed(fixed, pairs).tag).toBe('claro-escuro');
  });

  it('a mensagem nomeia o fundo certo (não supõe que o fundo é sempre a cor A)', () => {
    const r = suggester.withFixed(fixed, pairs);
    const L = ['A', 'B', 'C'];
    expect(r.message).toContain(`sobre o fundo na cor ${L[r.backgroundIndex]}`);
    expect(r.message).toContain(`texto na cor ${L[r.textIndex]}`);
  });
});

describe('PantonePaletteBuilder', () => {
  it.each(catalog.list().map((e) => [e.year, e.name]))('%i %s: sugestão automática com a cor do ano intacta e texto legível', (year) => {
    const entry = catalog.get(year);
    const { auto } = builder.build(entry);
    expect(auto.result.ok).toBe(true);
    expect(auto.result.palette.at(0).hex).toBe(entry.hex);
    expect(['AAA', 'AA']).toContain(auto.result.level);
    expect(textRatio(auto.result)).toBeGreaterThanOrEqual(4.5);
    expect(auto.harmony.name).toBeTruthy();
  });

  it('a maioria dos anos chega ao AAA (a cor do ano pode ser o destaque, não só o fundo)', () => {
    const aaa = catalog.list().filter((e) => builder.build(e).auto.result.level === 'AAA');
    expect(aaa.length).toBeGreaterThanOrEqual(24);
  });

  it('"Ver outras harmonias": uma opção por harmonia, todas com a cor do ano como cor A', () => {
    const { options } = builder.build(catalog.get(2025));
    expect(options).toHaveLength(11);
    for (const { harmony, result } of options) {
      expect(harmony.id).toBeTruthy();
      if (result.ok) expect(result.palette.at(0).hex).toBe('#A47764');
    }
    expect(options.filter((o) => o.result.ok).length).toBeGreaterThanOrEqual(9);
  });

  it('a sugestão automática é uma das opções (a melhor delas)', () => {
    const { auto, options } = builder.build(catalog.get(2020));
    expect(options.map((o) => o.harmony.id)).toContain(auto.harmony.id);
  });

  it('é determinística: o mesmo ano dá sempre a mesma paleta', () => {
    const a = builder.build(catalog.get(2019)).auto.result.palette.hexes;
    const b = new PantonePaletteBuilder().build(catalog.get(2019)).auto.result.palette.hexes;
    expect(a).toEqual(b);
  });
});
