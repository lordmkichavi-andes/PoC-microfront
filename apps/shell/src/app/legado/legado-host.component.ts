import {
  Component,
  ChangeDetectionStrategy,
  OnDestroy,
  OnInit,
  signal,
  ElementRef,
  viewChild,
} from '@angular/core';
import { JsonPipe } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ChannelBus } from '@soluciones-oficina/core';

/** Origen de la app Angular 6.2 independiente (`legado-angular`, Node 12.20 → :4203). */
const LEGADO_ORIGIN = 'http://localhost:4203';

const COOKIES_REQUERIDAS = [
  'so_legado_usuario',
  'so_legado_token',
  'so_legado_oficina',
  'so_legado_angular',
  'so_legado_cli',
  'so_legado_node',
] as const;

interface LegadoPostMessage {
  source?: string;
  type?: string;
  payload?: {
    cookies?: Record<string, string>;
    [key: string]: unknown;
  };
  timestamp?: number;
}

/**
 * Host del PoC de integración por iframe.
 * Valida cookies so_legado_* recibidas por postMessage y las visibles en document.cookie del shell.
 */
@Component({
  standalone: true,
  imports: [JsonPipe],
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
  readonly cookiesDesdeLegado = signal<Record<string, string>>({});
  readonly cookiesEnShell = signal<Record<string, string>>({});
  readonly cookiesOk = signal(false);
  readonly validacionDetalle = signal<string>('Sin validar aún.');

  constructor(sanitizer: DomSanitizer) {
    this.safeLegadoUrl = sanitizer.bypassSecurityTrustResourceUrl(LEGADO_ORIGIN);
  }

  private readonly onMessage = (event: MessageEvent<LegadoPostMessage>) => {
    if (event.origin !== LEGADO_ORIGIN) return;
    const data = event.data;
    if (!data || data.source !== 'mf-legado' || !data.type) return;

    const channel = `so.legado.${data.type}`;
    const payload = data.payload ?? {};
    try {
      ChannelBus.publish(channel, payload);
      this.conectado.set(true);
      this.ultimoEvento.set(
        `${new Date().toLocaleTimeString()} · ${channel} · ${JSON.stringify(payload)}`
      );
      if (payload.cookies && typeof payload.cookies === 'object') {
        this.validarCookies(payload.cookies);
      }
    } catch (err) {
      console.error('Bridge iframe → ChannelBus falló', err);
      this.ultimoEvento.set(`Error publicando ${channel}: ${String(err)}`);
    }
  };

  ngOnInit(): void {
    window.addEventListener('message', this.onMessage);
    this.refrescarCookiesShell();
  }

  ngOnDestroy(): void {
    window.removeEventListener('message', this.onMessage);
  }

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

  pedirCookiesAlLegado(): void {
    const frame = this.iframeRef()?.nativeElement;
    frame?.contentWindow?.postMessage(
      {
        target: 'mf-legado',
        type: 'pedirCookies',
        payload: {},
      },
      LEGADO_ORIGIN
    );
    this.refrescarCookiesShell();
  }

  refrescarCookiesShell(): void {
    this.cookiesEnShell.set(this.leerCookiesLegadoEnShell());
  }

  private validarCookies(desdeLegado: Record<string, string>): void {
    this.cookiesDesdeLegado.set(desdeLegado);
    const enShell = this.leerCookiesLegadoEnShell();
    this.cookiesEnShell.set(enShell);

    const faltanEnPayload = COOKIES_REQUERIDAS.filter((k) => !desdeLegado[k]);
    const faltanEnShell = COOKIES_REQUERIDAS.filter((k) => !enShell[k]);
    const angularOk = desdeLegado['so_legado_angular'] === '6.1.10';
    const cliOk = desdeLegado['so_legado_cli'] === '6.2.9';
    const nodeOk = desdeLegado['so_legado_node'] === '12.20.0';

    const ok =
      faltanEnPayload.length === 0 &&
      faltanEnShell.length === 0 &&
      angularOk &&
      cliOk &&
      nodeOk;

    this.cookiesOk.set(ok);
    this.validacionDetalle.set(
      ok
        ? 'OK: cookies so_legado_* en postMessage y en document.cookie del shell (Angular 6.1.10 / CLI 6.2.9 / Node 12.20).'
        : `FALLO: faltan en payload=[${faltanEnPayload.join(', ')}] · faltan en shell=[${faltanEnShell.join(', ')}] · angular=${desdeLegado['so_legado_angular'] ?? '∅'} · cli=${desdeLegado['so_legado_cli'] ?? '∅'} · node=${desdeLegado['so_legado_node'] ?? '∅'}`
    );
  }

  private leerCookiesLegadoEnShell(): Record<string, string> {
    const out: Record<string, string> = {};
    const raw = document.cookie || '';
    if (!raw) return out;
    for (const part of raw.split('; ')) {
      const eq = part.indexOf('=');
      if (eq < 0) continue;
      const key = decodeURIComponent(part.slice(0, eq));
      if (!key.startsWith('so_legado_')) continue;
      out[key] = decodeURIComponent(part.slice(eq + 1));
    }
    return out;
  }
}
