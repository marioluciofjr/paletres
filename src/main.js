/**
 * main.js — "composition root" do Paletrês.
 *
 * É o único lugar que conhece todas as peças. Aqui criamos os serviços do navegador,
 * o estado (PaletteStore) e cada componente, entregando a cada um só o que ele precisa
 * (injeção de dependência). Nenhuma outra classe faz "new" de serviços globais.
 */
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/v2.css';

import { EventBus } from './app/EventBus.js';
import { PaletteStore, StoreEvent } from './app/PaletteStore.js';
import { HarmonyWorkbench } from './app/HarmonyWorkbench.js';
import { createExporters } from './domain/export/defaultExporters.js';
import { UrlStateCodec } from './infra/UrlStateCodec.js';
import { ClipboardService } from './infra/ClipboardService.js';
import { PreferenceStorage } from './infra/PreferenceStorage.js';
import { CanvasPngRenderer } from './infra/CanvasPngRenderer.js';
import { FileDownloader } from './infra/FileDownloader.js';
import { ImageFileLoader } from './infra/ImageFileLoader.js';
import { Icons } from './ui/Icons.js';
import { Toast } from './ui/Toast.js';
import { InfoTips } from './ui/InfoTips.js';
import { ThemeToggle } from './ui/ThemeToggle.js';
import { SiteMenu } from './ui/SiteMenu.js';
import { ParallaxScene } from './ui/ParallaxScene.js';
import { SectionLock } from './ui/SectionLock.js';
import { ChooseTabs } from './ui/ChooseTabs.js';
import { HexEntryForm } from './ui/HexEntryForm.js';
import { PantonePanel } from './ui/PantonePanel.js';
import { HeroArt } from './ui/HeroArt.js';
import { PresetBar } from './ui/PresetBar.js';
import { HistoryToolbar } from './ui/HistoryToolbar.js';
import { ColorSlots } from './ui/ColorSlots.js';
import { HsbSliderPanel } from './ui/HsbSliderPanel.js';
import { ComparisonGrid } from './ui/ComparisonGrid.js';
import { HarmonyPanel } from './ui/HarmonyPanel.js';
import { UsageMockupPanel } from './ui/UsageMockupPanel.js';
import { ColorGradingPanel } from './ui/ColorGradingPanel.js';
import { ImagePalettePanel } from './ui/ImagePalettePanel.js';
import { BackToStepButton } from './ui/BackToStepButton.js';
import { TintShadeTable } from './ui/TintShadeTable.js';
import { ColorBlindPreview } from './ui/ColorBlindPreview.js';
import { ExportPanel } from './ui/ExportPanel.js';

class PaletresApp {
  #doc;
  #win;

  constructor(doc, win) {
    this.#doc = doc;
    this.#win = win;
  }

  /** Atalho: o elemento [data-component="nome"] da página. */
  #slot(name) {
    return this.#doc.querySelector(`[data-component="${name}"]`);
  }

  start() {
    const bus = new EventBus();
    const codec = new UrlStateCodec(this.#win);
    // Se a URL trouxer uma paleta (link compartilhado), começamos por ela e o site já abre liberado.
    // Sem paleta no link, as seções aparecem com o aviso "Escolha uma paleta primeiro" (RF-37).
    const store = PaletteStore.create({ bus, initialPalette: codec.read() ?? undefined });
    const clipboard = new ClipboardService(this.#win.navigator, this.#doc);
    const storage = new PreferenceStorage(this.#win.localStorage);
    const downloader = new FileDownloader(this.#doc);
    // Um carregador de imagem só, com as mesmas regras para o color grading e a paleta da imagem.
    const imageLoader = new ImageFileLoader(this.#win);
    const toast = new Toast({ root: this.#slot('toast') });
    // Rascunho das harmonias (Escolha → Harmonias): gera paletas novas sem mexer na da pessoa (RF-26).
    const bench = HarmonyWorkbench.create({ store, bus });

    // Toda mudança de paleta vai para a URL: o link está sempre pronto para compartilhar.
    // (Só depois de começar: antes da primeira paleta, e depois de "Começar do zero", o endereço fica limpo.)
    bus.on(StoreEvent.PALETTE, ({ palette, started }) => { if (started) codec.write(palette); });
    bus.on(StoreEvent.RESET, () => codec.clear());
    // Link no formato antigo (#rrggbb-rrggbb-rrggbb) colado na mesma aba: aplicamos.
    // Âncoras do menu (#tons) também disparam este evento e são ignoradas.
    this.#win.addEventListener('hashchange', () => {
      const p = codec.readLegacyHash();
      if (p) store.adopt(p);
    });

    const components = [
      new ThemeToggle({ button: this.#slot('theme-toggle'), storage }),
      new SiteMenu({ header: this.#slot('header') }),
      new ParallaxScene({ scene: this.#slot('hero'), stage: this.#slot('hero-art'), win: this.#win }),
      new SectionLock({ doc: this.#doc, win: this.#win, store, bus, toast }),
      new BackToStepButton({
        button: this.#slot('to-step1'),
        target: this.#doc.getElementById('escolha'),
        focusTarget: this.#doc.getElementById('escolha-title'),
        win: this.#win,
      }),
      new HeroArt({ root: this.#slot('hero-art'), store, bus }),
      // Escolha: as 5 maneiras de começar (RF-38), todas pela porta única PaletteStore.usePalette.
      new ChooseTabs({ root: this.#slot('choose'), win: this.#win }),
      new PresetBar({ root: this.#slot('presets'), store }),
      new HexEntryForm({ root: this.#slot('hex-entry'), store, bus }),
      new PantonePanel({ root: this.#slot('pantone'), store, bus }),
      new HistoryToolbar({ root: this.#slot('history'), store, bus, doc: this.#doc, toast }),
      new ColorSlots({ root: this.#slot('slots'), store, bus, clipboard, toast }),
      new HsbSliderPanel({ root: this.#slot('hsb'), store, bus }),
      new ComparisonGrid({ root: this.#slot('comparisons'), store, bus }),
      new HarmonyPanel({ root: this.#slot('harmony'), store, bench, bus }),
      new UsageMockupPanel({ root: this.#slot('mockups'), store, bus }),
      new ImagePalettePanel({ root: this.#slot('image-palette'), store, bus, loader: imageLoader }),
      new ColorGradingPanel({ root: this.#slot('grading'), store, bus, toast, downloader, win: this.#win, loader: imageLoader }),
      new TintShadeTable({ root: this.#slot('tints'), store, bus, clipboard, toast }),
      new ColorBlindPreview({ root: this.#slot('vision'), store, bus }),
      new ExportPanel({
        root: this.#slot('export'), store, bus, exporters: createExporters(), codec, clipboard, toast,
        png: new CanvasPngRenderer(this.#doc), downloader,
      }),
    ];
    for (const c of components) c.mount();

    Icons.hydrate(this.#doc);
    new InfoTips({ root: this.#doc }).mount();
    // Link com paleta quebrada (ex.: 2 ou 4 cores): avisamos e o site abre vazio, como na primeira visita.
    if (codec.hasInvalid()) toast.show('O link tinha uma paleta inválida. Escolha uma paleta na seção Escolha para começar.');
    // Só gravamos a paleta na URL depois que ela existe de verdade (link compartilhado ou escolhida na seção Escolha).
    if (store.state.started) codec.write(store.state.palette);
  }
}

try {
  new PaletresApp(document, window).start();
} catch (err) {
  console.error('[Paletrês] Falha ao iniciar:', err);
  const main = document.getElementById('conteudo');
  main?.prepend(Object.assign(document.createElement('p'), {
    className: 'callout',
    role: 'alert',
    textContent: 'Algo deu errado ao carregar o Paletrês. Atualize a página. Se o erro continuar, abra o console (F12) para ver os detalhes.',
  }));
}
