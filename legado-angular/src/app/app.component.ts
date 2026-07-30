import { Component, HostListener, OnInit } from '@angular/core';
import { environment } from '../environments/environment';

interface ShellMessage {
  target?: string;
  type?: string;
  payload?: unknown;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent implements OnInit {
  readonly angularVersion = '12.2';
  documento = '1012345678';
  nombre = 'Cliente Legado Demo';
  resultado = 'Sin consulta aún.';
  log: string[] = [];

  ngOnInit(): void {
    this.notifyShell('listo', {
      version: environment.appVersion,
      angular: this.angularVersion,
      stack: 'NgModules + FormsModule + Zone.js',
    });
  }

  consultar(): void {
    const data = {
      documento: this.documento.trim(),
      nombre: this.nombre.trim(),
      estado: 'Activo',
      producto: 'Cuenta ahorros (legado)',
      origen: 'Angular 12 independiente',
    };
    this.resultado = JSON.stringify(data, null, 2);
    this.notifyShell('clienteConsultado', data);
  }

  pingAlShell(): void {
    this.notifyShell('ping', {
      mensaje: 'Hola desde Angular 12 embebido en iframe',
      documento: this.documento.trim(),
    });
  }

  @HostListener('window:message', ['$event'])
  onShellMessage(event: MessageEvent<ShellMessage>): void {
    const data = event.data;
    if (!data || data.target !== 'mf-legado') {
      return;
    }
    this.prependLog(
      '← shell: ' + (data.type || 'mensaje') + ' ' + JSON.stringify(data.payload || {})
    );
  }

  private notifyShell(type: string, payload: unknown): void {
    const message = {
      source: 'mf-legado',
      type,
      payload,
      timestamp: Date.now(),
    };
    window.parent.postMessage(message, '*');
    this.prependLog('→ enviado al shell: ' + type);
  }

  private prependLog(msg: string): void {
    this.log = [msg, ...this.log].slice(0, 20);
  }
}
