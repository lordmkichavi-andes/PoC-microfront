import { Component, HostListener, OnInit } from '@angular/core';
import { environment } from '../environments/environment';
import { CookieService } from './cookie.service';

interface ShellMessage {
  target?: string;
  type?: string;
  payload?: any;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent implements OnInit {
  readonly angularVersion = environment.angularVersion;
  readonly cliVersion = environment.cliVersion;
  readonly nodeTarget = environment.nodeTarget;

  documento = '1012345678';
  nombre = 'Cliente Legado Demo';
  oficina = 'Oficina 0145';
  cookieUsuario = 'asesor.legado';
  cookieToken = 'tok-legado-' + Date.now().toString(36);

  resultado = 'Sin consulta aún.';
  cookiesJson = '{}';
  log: string[] = [];

  constructor(private cookies: CookieService) {}

  ngOnInit(): void {
    this.seedCookies();
    this.refreshCookiesView();
    this.notifyShell('listo', {
      version: environment.appVersion,
      angular: this.angularVersion,
      cli: this.cliVersion,
      node: this.nodeTarget,
      stack: 'NgModules + FormsModule + Zone.js + cookies',
      cookies: this.cookies.getLegadoCookies(),
    });
  }

  seedCookies(): void {
    this.cookies.set('so_legado_usuario', this.cookieUsuario);
    this.cookies.set('so_legado_token', this.cookieToken);
    this.cookies.set('so_legado_oficina', this.oficina);
    this.cookies.set('so_legado_angular', this.angularVersion);
    this.cookies.set('so_legado_cli', this.cliVersion);
    this.cookies.set('so_legado_node', this.nodeTarget);
  }

  guardarCookies(): void {
    this.cookies.set('so_legado_usuario', this.cookieUsuario.trim());
    this.cookies.set('so_legado_token', this.cookieToken.trim());
    this.cookies.set('so_legado_oficina', this.oficina.trim());
    this.cookies.set('so_legado_angular', this.angularVersion);
    this.cookies.set('so_legado_cli', this.cliVersion);
    this.cookies.set('so_legado_node', this.nodeTarget);
    this.refreshCookiesView();
    this.notifyShell('cookiesActualizadas', {
      cookies: this.cookies.getLegadoCookies(),
    });
  }

  consultar(): void {
    this.guardarCookies();
    const data = {
      documento: this.documento.trim(),
      nombre: this.nombre.trim(),
      estado: 'Activo',
      producto: 'Cuenta ahorros (legado)',
      origen: 'Angular ' + this.angularVersion + ' / CLI ' + this.cliVersion + ' / Node ' + this.nodeTarget,
      cookies: this.cookies.getLegadoCookies(),
    };
    this.resultado = JSON.stringify(data, null, 2);
    this.notifyShell('clienteConsultado', data);
  }

  pingAlShell(): void {
    this.notifyShell('ping', {
      mensaje: 'Hola desde Angular 6 (CLI 6.2) embebido en iframe',
      documento: this.documento.trim(),
      cookies: this.cookies.getLegadoCookies(),
    });
  }

  refreshCookiesView(): void {
    this.cookiesJson = JSON.stringify(this.cookies.getLegadoCookies(), null, 2);
  }

  @HostListener('window:message', ['$event'])
  onShellMessage(event: MessageEvent): void {
    const data = event.data as ShellMessage;
    if (!data || data.target !== 'mf-legado') {
      return;
    }
    this.prependLog(
      '← shell: ' + (data.type || 'mensaje') + ' ' + JSON.stringify(data.payload || {})
    );
    if (data.type === 'pedirCookies') {
      this.refreshCookiesView();
      this.notifyShell('cookiesActualizadas', {
        cookies: this.cookies.getLegadoCookies(),
      });
    }
  }

  private notifyShell(type: string, payload: any): void {
    const message = {
      source: 'mf-legado',
      type: type,
      payload: payload,
      timestamp: Date.now(),
    };
    window.parent.postMessage(message, '*');
    this.prependLog('→ enviado al shell: ' + type);
  }

  private prependLog(msg: string): void {
    this.log = [msg].concat(this.log).slice(0, 20);
  }
}
