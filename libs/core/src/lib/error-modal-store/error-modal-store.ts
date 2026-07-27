import { Injectable, computed, signal } from '@angular/core';
import { ChannelBus } from '../channel-bus/channel-bus';

export interface SoErrorPayload {
  codigo: string;
  mensaje: string;
}

interface ErrorModalState {
  open: boolean;
  codigo: string;
  mensaje: string;
  origen: string;
}

const INITIAL_STATE: ErrorModalState = { open: false, codigo: '', mensaje: '', origen: '' };

/**
 * Estado centralizado (signals) de la modal única de error.
 * Se suscribe a "so.*.error": cualquier microfrontend que publique un error
 * en su canal (ej. "so.cuentas.error") dispara automáticamente la modal
 * compartida, sin que el shell conozca de antemano quién la disparó.
 */
@Injectable({ providedIn: 'root' })
export class ErrorModalStore {
  private readonly state = signal<ErrorModalState>(INITIAL_STATE);

  readonly open = computed(() => this.state().open);
  readonly codigo = computed(() => this.state().codigo);
  readonly mensaje = computed(() => this.state().mensaje);
  readonly origen = computed(() => this.state().origen);

  constructor() {
    ChannelBus.subscribe<SoErrorPayload>('so.*.error', (message) => {
      const origen = message.channel.split('.')[1] ?? 'desconocido';
      this.show(message.payload.codigo, message.payload.mensaje, origen);
    });
  }

  show(codigo: string, mensaje: string, origen: string): void {
    this.state.set({ open: true, codigo, mensaje, origen });
  }

  hide(): void {
    this.state.set(INITIAL_STATE);
  }
}
