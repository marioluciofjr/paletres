/**
 * PaletteStore — o estado único do Paletrês ("fonte da verdade").
 *
 * Guarda a paleta, a cor em edição, as escolhas (harmonia, garantia, papéis), se a pessoa
 * já começou (v1.1.0: o site abre sem paleta), a última mensagem e o histórico para desfazer/refazer.
 * Toda mudança passa por aqui e é anunciada no EventBus; os componentes só escutam.
 *
 * As dependências (gerador de paletas, guard, sugestão de papéis, paletas prontas)
 * chegam pelo construtor: é a injeção de dependência que deixa tudo testável.
 */
import { Palette } from '../domain/palette/Palette.js';
import { PresetCatalog } from '../domain/palette/PresetCatalog.js';
import { createHarmonyRegistry } from '../domain/harmony/defaultHarmonies.js';
import { ContrastGuard, GuardLevel } from '../domain/guard/ContrastGuard.js';
import { RoleAdvisor } from '../domain/proportion/RoleAdvisor.js';
import { RandomSource } from '../infra/RandomSource.js';
import { PaletteGenerator } from './PaletteGenerator.js';

export const StoreEvent = Object.freeze({
  PALETTE: 'palette:changed',
  SELECTION: 'selection:changed',
  SETTINGS: 'settings:changed',
  HISTORY: 'history:changed',
  MESSAGE: 'message:changed',
  STARTED: 'app:started',
  RESET: 'app:reset',
  /** v2.0.0: uma paleta entrou pela porta única (usePalette), de qualquer uma das 5 maneiras. */
  CHOSEN: 'palette:chosen',
});

const HISTORY_LIMIT = 60;

/**
 * De onde vêm os papéis do 60-30-10 (RF-42, v2.0.0):
 *  - auto: a sugestão do Paletrês; light/dark: a cor mais clara/escura no fundo; manual: a pessoa escolheu.
 */
export const RolesMode = Object.freeze({ AUTO: 'auto', LIGHT: 'light', DARK: 'dark', MANUAL: 'manual' });

const FIRST_PALETTE_TEXT = 'Pronto! Agora ajuste as cores na seção Ajuste e veja a paleta em uso na seção Compare.';

export class PaletteStore {
  #bus;
  #harmonies;
  #generator;
  #guard;
  #advisor;
  #presets;

  #palette;
  #selectedIndex = 0;
  #harmonyId = 'triade';
  #guardLevel = GuardLevel.NONE;
  #started;
  #roles;
  #rolesMode = RolesMode.AUTO;
  #message = { kind: 'info', text: '' };
  #past = [];
  #future = [];
  #beforeReset = null; // o que o "Começar do zero" apagou (para "Recuperar minha paleta")

  constructor({ bus, harmonies, generator, guard, advisor, presets, initialPalette }) {
    this.#bus = bus;
    this.#harmonies = harmonies;
    this.#generator = generator;
    this.#guard = guard;
    this.#advisor = advisor;
    this.#presets = presets;
    // Sem paleta no link, o site abre "trancado" até a pessoa clicar em "Gerar paleta".
    // A paleta padrão fica só por dentro (nunca aparece antes do início).
    this.#started = Boolean(initialPalette);
    this.#palette = initialPalette ?? Palette.default();
    this.#roles = this.#advisor.suggest(this.#palette).roles;
  }

  /** Fábrica com as dependências padrão (o main.js e os testes usam). */
  static create({ bus, rng = RandomSource.system(), initialPalette } = {}) {
    const harmonies = createHarmonyRegistry();
    const guard = new ContrastGuard();
    return new PaletteStore({
      bus,
      harmonies,
      generator: new PaletteGenerator({ harmonies, guard, rng }),
      guard,
      advisor: new RoleAdvisor(),
      presets: new PresetCatalog(),
      initialPalette,
    });
  }

  // ---------- leitura ----------

  get state() {
    return Object.freeze({
      palette: this.#palette,
      selectedIndex: this.#selectedIndex,
      harmonyId: this.#harmonyId,
      guardLevel: this.#guardLevel,
      started: this.#started,
      roles: { ...this.#roles },
      rolesAuto: this.#rolesMode === RolesMode.AUTO,
      rolesMode: this.#rolesMode,
      message: { ...this.#message },
    });
  }

  get harmonies() {
    return this.#harmonies;
  }

  get presets() {
    return this.#presets;
  }

  /** O gerador de paletas (o rascunho das harmonias usa o mesmo). */
  get generator() {
    return this.#generator;
  }

  get canUndo() {
    return this.#past.length > 0;
  }

  get canRedo() {
    return this.#future.length > 0;
  }

  /** Dá para recuperar a paleta apagada pelo "Começar do zero"? */
  get canRestore() {
    return this.#beforeReset !== null;
  }

  // ---------- paleta ----------

  /**
   * Troca a paleta inteira.
   * @param {{ record?: boolean, message?: {kind:string,text:string} }} options
   *   record=false serve para gestos contínuos (arrastar slider): chame checkpoint() no início.
   */
  setPalette(palette, { record = true, message } = {}) {
    if (palette.equals(this.#palette)) {
      if (message) this.#setMessage(message);
      return;
    }
    if (record) this.checkpoint();
    this.#palette = palette;
    this.#recomputeRoles();
    this.#bus.emit(StoreEvent.PALETTE, this.state);
    if (message) this.#setMessage(message);
  }

  setColor(index, color, options) {
    this.setPalette(this.#palette.withColor(index, color), options);
  }

  /** Salva o estado atual no histórico (início de um gesto ou antes de uma mudança). */
  checkpoint() {
    this.#past.push(this.#palette);
    if (this.#past.length > HISTORY_LIMIT) this.#past.shift();
    this.#future = [];
    this.#bus.emit(StoreEvent.HISTORY, this.#historyState());
  }

  /**
   * Grava no histórico uma paleta ANTERIOR (usado ao fim de um gesto, pelo GestureRecorder).
   * Só grava se a paleta atual for diferente dela.
   */
  recordFrom(previous) {
    if (previous.equals(this.#palette)) return;
    this.#past.push(previous);
    if (this.#past.length > HISTORY_LIMIT) this.#past.shift();
    this.#future = [];
    this.#bus.emit(StoreEvent.HISTORY, this.#historyState());
  }

  undo() {
    if (!this.canUndo) return false;
    this.#future.push(this.#palette);
    this.#restore(this.#past.pop());
    return true;
  }

  redo() {
    if (!this.canRedo) return false;
    this.#past.push(this.#palette);
    this.#restore(this.#future.pop());
    return true;
  }

  // ---------- ações de alto nível ----------

  /**
   * Gera uma paleta com a harmonia escolhida.
   * random=false parte da cor A atual; random=true sorteia uma cor base.
   */
  generate({ random = false } = {}) {
    const base = random ? this.#generator.randomBase() : this.#palette.at(0).hsb;
    const { palette, message } = this.#generator.generate({ base, harmonyId: this.#harmonyId, guardLevel: this.#guardLevel });
    this.setPalette(palette, { message });
  }

  /**
   * "Gerar paleta" do início (RF-25): sorteia uma harmonia, garante contraste AA e libera o site.
   * Não cria passo de desfazer (não existe "antes" para voltar) e não mexe nas escolhas da
   * seção de harmonias. Chamar de novo não faz nada.
   */
  start() {
    if (this.#started) return;
    this.#beforeReset = null;
    const { palette, harmony, message } = this.#generator.generate({
      base: this.#generator.randomBase(),
      harmonyId: this.#generator.randomHarmonyId(),
      guardLevel: GuardLevel.AA,
    });
    this.#started = true;
    // Se a garantia não conseguiu AA (raro com uma base viva), a mensagem diz isso em vez de prometer.
    const text = message.kind === 'warning'
      ? `Gerei uma paleta ${harmony.name.toLowerCase()}. ${message.text}`
      : `Pronto! Gerei uma paleta ${harmony.name.toLowerCase()} com texto legível (AA). Agora ajuste as cores do seu jeito.`;
    this.setPalette(palette, { record: false, message: { kind: message.kind === 'warning' ? 'warning' : 'success', text } });
    this.#bus.emit(StoreEvent.STARTED, this.state);
  }

  /**
   * "Começar do zero": apaga a paleta e o histórico e volta ao estado do primeiro acesso
   * (os círculos com "?"). Antes de começar, não faz nada.
   */
  reset() {
    if (!this.#started) return;
    // Guardamos tudo antes de apagar: um clique errado não pode perder o trabalho (auditoria UX A1).
    this.#beforeReset = {
      palette: this.#palette, past: this.#past, future: this.#future,
      roles: this.#roles, rolesMode: this.#rolesMode, selectedIndex: this.#selectedIndex,
    };
    this.#started = false;
    this.#past = [];
    this.#future = [];
    this.#selectedIndex = 0;
    this.#rolesMode = RolesMode.AUTO;
    this.#palette = Palette.default();
    this.#roles = this.#advisor.suggest(this.#palette).roles;
    this.#bus.emit(StoreEvent.HISTORY, this.#historyState());
    this.#bus.emit(StoreEvent.PALETTE, this.state);
    this.#setMessage({ kind: 'info', text: 'Tudo limpo. Escolha uma paleta na seção Escolha para começar de novo. Apagou sem querer? Use "Recuperar minha paleta" ou Ctrl+Z.' });
    this.#bus.emit(StoreEvent.RESET, this.state);
  }

  /** "Recuperar minha paleta": desfaz o "Começar do zero". Devolve false se não há o que recuperar. */
  restore() {
    if (!this.#beforeReset || this.#started) return false;
    const saved = this.#beforeReset;
    this.#beforeReset = null;
    this.#started = true;
    this.#palette = saved.palette;
    this.#past = saved.past;
    this.#future = saved.future;
    this.#roles = saved.roles;
    this.#rolesMode = saved.rolesMode;
    this.#selectedIndex = saved.selectedIndex;
    this.#bus.emit(StoreEvent.HISTORY, this.#historyState());
    this.#bus.emit(StoreEvent.PALETTE, this.state);
    this.#setMessage({ kind: 'success', text: 'Paleta recuperada, com o histórico de Desfazer.' });
    this.#bus.emit(StoreEvent.STARTED, this.state);
    return true;
  }

  /**
   * Abre a paleta de um link (ex.: link antigo com # colado na mesma aba).
   * Antes de começar, ela libera o site como o "Gerar paleta" (sem passo de desfazer);
   * depois de começar, é uma troca de paleta comum, que pode ser desfeita.
   */
  adopt(palette) {
    this.usePalette(palette, this.#started
      ? { kind: 'info', text: 'Abri a paleta do link.' }
      : { kind: 'success', text: 'Abri a paleta do link. Agora ajuste as cores do seu jeito.' });
  }

  /**
   * A porta única das 5 maneiras de começar da seção Escolha (v2.0.0, ADR-23):
   * exemplos, "Sua paleta", imagem, harmonias e Pantone.
   *  - sem paleta: ela vira a primeira, libera o site (STARTED) e não cria passo de desfazer;
   *  - com paleta: troca a atual, e "Desfazer" traz a anterior de volta.
   * @param {Palette} palette
   * @param {{ kind?: string, text?: string }} [message] sem texto, usa a frase padrão de "próximo passo"
   */
  usePalette(palette, message = {}) {
    const msg = { kind: message.kind ?? 'success', text: message.text ?? FIRST_PALETTE_TEXT };
    if (this.#started) {
      this.setPalette(palette, { message: msg });
    } else {
      this.#started = true;
      this.#beforeReset = null;
      this.setPalette(palette, { record: false, message: msg });
      this.#bus.emit(StoreEvent.STARTED, this.state);
    }
    // Um só aviso para as 5 maneiras (quem mostra é o SectionLock): nenhum painel precisa repetir.
    this.#bus.emit(StoreEvent.CHOSEN, this.state);
  }

  /** "Sortear um exemplo" (Escolha → Exemplos): uma das paletas prontas, ao acaso. */
  useRandomPreset() {
    const preset = this.#generator.pick(this.#presets.list());
    this.usePalette(preset.palette, { kind: 'info', text: `Exemplo sorteado: "${preset.name}". ${preset.description}` });
  }

  /** "Consertar contraste": aplica a garantia à paleta atual (padrão AA). */
  fixContrast(level = this.#guardLevel === GuardLevel.NONE ? GuardLevel.AA : this.#guardLevel) {
    const fixed = this.#guard.enforce(this.#palette, level);
    this.setPalette(fixed.palette, { message: { kind: fixed.ok ? 'success' : 'warning', text: fixed.message } });
  }

  applyPreset(id) {
    const preset = this.#presets.get(id);
    this.usePalette(preset.palette, { kind: 'info', text: `Paleta "${preset.name}" aplicada: ${preset.description}` });
  }

  // ---------- seleção e configurações ----------

  selectColor(index) {
    if (index === this.#selectedIndex) return;
    this.#selectedIndex = index;
    this.#bus.emit(StoreEvent.SELECTION, this.state);
  }

  setHarmony(id) {
    this.#harmonies.get(id); // valida (lança erro se não existir)
    this.#harmonyId = id;
    this.#emitSettings();
  }

  setGuard(level) {
    if (!Object.values(GuardLevel).includes(level)) throw new Error(`Nível de garantia inválido: ${level}`);
    this.#guardLevel = level;
    this.#emitSettings();
  }

  setRoles(roles) {
    this.#roles = { ...roles };
    this.#rolesMode = RolesMode.MANUAL;
    this.#emitSettings();
  }

  resetRoles() {
    this.setBackground(RolesMode.AUTO);
  }

  /** 60-30-10 (RF-42): "auto" (sugestão), "light" (cor mais clara no fundo) ou "dark" (a mais escura). */
  setBackground(mode) {
    if (![RolesMode.AUTO, RolesMode.LIGHT, RolesMode.DARK].includes(mode)) throw new Error(`Fundo inválido: ${mode}`);
    this.#rolesMode = mode;
    this.#recomputeRoles();
    this.#emitSettings();
  }

  /** Mensagem do advisor para a paleta atual (frase pronta). */
  roleSuggestion() {
    return this.#advisor.suggest(this.#palette);
  }

  describeRoles() {
    return this.#advisor.describeRoles(this.#palette, this.#roles);
  }

  // ---------- internos ----------

  /** Recalcula os papéis conforme o modo; no modo manual, a escolha da pessoa fica. */
  #recomputeRoles() {
    if (this.#rolesMode === RolesMode.MANUAL) return;
    const background = this.#rolesMode === RolesMode.AUTO ? undefined : this.#rolesMode;
    this.#roles = this.#advisor.suggest(this.#palette, { background }).roles;
  }

  #restore(palette) {
    this.#palette = palette;
    this.#recomputeRoles();
    this.#bus.emit(StoreEvent.PALETTE, this.state);
    this.#bus.emit(StoreEvent.HISTORY, this.#historyState());
  }

  #historyState() {
    return { canUndo: this.canUndo, canRedo: this.canRedo };
  }

  #setMessage(message) {
    this.#message = { ...message };
    this.#bus.emit(StoreEvent.MESSAGE, this.state.message);
  }

  #emitSettings() {
    this.#bus.emit(StoreEvent.SETTINGS, this.state);
  }
}
