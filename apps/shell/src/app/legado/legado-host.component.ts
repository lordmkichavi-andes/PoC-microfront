import {
  Component,
  ChangeDetectionStrategy,
  OnDestroy,
  OnInit,
  signal,
  ElementRef,
  viewChild,
} from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ChannelBus } from '@soluciones-oficina/core';

/** Origen de la app Angular 12 independiente (`legado-angular`, `npm start` → :4203). */
const LEGADO_ORIGIN = 'http://localhost:4203';

interface LegadoPostMessage {
  source?: string;
  type?: string;
  payload?: unknown;
  timestamp?: number;
}

/**
 * Host del PoC de integración por iframe.
 * La app legada es un proyecto Angular 12 aparte (NgModules); no es Native Federation.
 * Habla con el shell vía postMessage; el shell republica en ChannelBus como so.legado.*.
 */
@Component({
  standalone: true,
  selector: 'so-legado-host',
  templateUrl: './legado-host.component.html',
  styleUrl: './legado-host.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LegadoHostComponent implements OnInit, OnDestroy {
  private readonly iframeRef = viewChild<ElementRef<HTMLIFrameElement>>('legadoFrame');

  readonly legadoUrl = LEGADO_ORIGIN;
  readonly safeLegadoUrl: SafeResourceUrl;
  readonly ultimoEvento = signal<string>('Esperando mensajes de la app legada…');
  readonly conectado = signal(false);

  constructor(sanitizer: DomSanitizer) {
    this.safeLegadoUrl = sanitizer.bypassSecurityTrustResourceUrl(LEGADO_ORIGIN);
  }

  private readonly onMessage = (event: MessageEvent<LegadoPostMessage>) => {
    if (event.origin !== LEGADO_ORIGIN) return;
    const data = event.data;
    if (!data || data.source !== 'mf-legado' || !data.type) return;

    const channel = `so.legado.${data.type}`;
    try {
      ChannelBus.publish(channel, data.payload ?? {});
      this.conectado.set(true);
      this.ultimoEvento.set(
        `${new Date().toLocaleTimeString()} · ${channel} · ${JSON.stringify(data.payload ?? {})}`
      );
    } catch (err) {
      console.error('Bridge iframe → ChannelBus falló', err);
      this.ultimoEvento.set(`Error publicando ${channel}: ${String(err)}`);
    }
  };

  ngOnInit(): void {
    window.addEventListener('message', this.onMessage);
  }

  ngOnDestroy(): void {
    window.removeEventListener('message', this.onMessage);
  }

  /** Demo: el shell puede hablarle a la app legada. */
  enviarPingAlLegado(): void {
    const frame = this.iframeRef()?.nativeElement;
    frame?.contentWindow?.postMessage(
      {
        target: 'mf-legado',
        type: 'pingDesdeShell',
        payload: { mensaje: 'Hola desde el shell Angular 22' },
      },
      LEGADO_ORIGIN
    );
  }
}
