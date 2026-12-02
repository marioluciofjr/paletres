/**
 * PantonePaletteBuilder — monta as paletas da maneira "Pantone" da seção Escolha (RF-40).
 *
 * A Cor do Ano entra como cor A TRAVADA (nunca muda). Para as outras duas:
 *  1. cada uma das 11 harmonias é gerada com a Cor do Ano como tom base;
 *  2. das 3 cores da harmonia, a mais parecida com a Cor do Ano sai (ela já está na paleta);
 *     sobram 2 cores, a "dupla" daquela harmonia;
 *  3. o PaletteSuggester testa cada dupla com a cor travada: AAA primeiro, AA se preciso (ADR-22).
 * Resultado: a SUGESTÃO AUTOMÁTICA (a melhor dupla de todas) e "Ver outras harmonias"
 * (a melhor versão de cada harmonia).
 *
 * Fica na camada app porque junta domínio (harmonias, sugestão) e um sorteador com semente:
 * algumas harmonias (como Fibonacci) sorteiam, e a semente é o ano, para o resultado ser
 * sempre o mesmo para o mesmo ano.
 */
import { Oklab } from '../domain/color/Oklab.js';
import { createHarmonyRegistry } from '../domain/harmony/defaultHarmonies.js';
import { PaletteSuggester } from '../domain/image/PaletteSuggester.js';
import { RandomSource } from '../infra/RandomSource.js';

export class PantonePaletteBuilder {
  #harmonies;
  #suggester;
  #rngFor;

  constructor({ harmonies = createHarmonyRegistry(), suggester = new PaletteSuggester(), rngFor = (year) => RandomSource.seeded(year) } = {}) {
    this.#harmonies = harmonies;
    this.#suggester = suggester;
    this.#rngFor = rngFor;
  }

  /**
   * @param {{ year: number, color: import('../domain/color/Color.js').Color }} entry um ano do PantoneCatalog
   * @returns {{ auto: { harmony, result }, options: Array<{ harmony, result }> }}
   */
  build(entry) {
    const fixed = { color: entry.color };
    const pairs = this.#harmonies.list().map((harmony) => ({ colors: this.#pairFor(harmony, entry), tag: harmony }));
    const options = pairs.map((pair) => ({ harmony: pair.tag, result: this.#suggester.withFixed(fixed, [pair], 'pantone') }));
    const best = this.#suggester.withFixed(fixed, pairs, 'pantone');
    return { auto: { harmony: best.tag, result: best }, options };
  }

  /** A dupla de uma harmonia: as 2 cores dela que NÃO são a mais parecida com a Cor do Ano. */
  #pairFor(harmony, entry) {
    const { colors } = harmony.generate(entry.color.hsb, this.#rngFor(entry.year));
    const target = Oklab.fromColor(entry.color);
    const distance = (c) => Oklab.distance(Oklab.fromColor(c), target);
    const closest = colors.reduce((best, c) => (distance(c) < distance(best) ? c : best));
    const rest = colors.filter((c) => c !== closest);
    return rest.slice(0, 2);
  }
}
