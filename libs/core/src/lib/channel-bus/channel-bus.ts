/**
 * Bus de comunicación shell ↔ microfrontend.
 * Todo canal DEBE seguir el patrón "so.<mf>.<evento>" (ej. "so.cuentas.solicitudCreada").
 * Prohibido usar window.parent o variables globales: la única vía de comunicación
 * cruzada es este bus, apoyado en CustomEvent sobre `window`.
 */

const EVENT_TYPE = 'so-channel-message';
const CHANNEL_PATTERN = /^so\.[a-z0-9-]+\.[a-zA-Z0-9-]+$/;

export interface SoChannelMessage<T = unknown> {
  channel: string;
  payload: T;
  timestamp: number;
}

export class ChannelBus {
  /** Publica un mensaje en un canal con prefijo obligatorio "so.<mf>.<evento>". */
  static publish<T = unknown>(channel: string, payload: T): void {
    if (!CHANNEL_PATTERN.test(channel)) {
      throw new Error(
        `ChannelBus: canal inválido "${channel}". Debe seguir el patrón so.<mf>.<evento>.`
      );
    }
    const detail: SoChannelMessage<T> = { channel, payload, timestamp: Date.now() };
    window.dispatchEvent(new CustomEvent<SoChannelMessage<T>>(EVENT_TYPE, { detail }));
  }

  /**
   * Se suscribe a un canal exacto ("so.cuentas.solicitudCreada") o a un prefijo
   * con comodín ("so.cuentas.*", "so.*.error"). Devuelve función para desuscribirse.
   */
  static subscribe<T = unknown>(
    channelPattern: string,
    handler: (message: SoChannelMessage<T>) => void
  ): () => void {
    const listener = (event: Event) => {
      const custom = event as CustomEvent<SoChannelMessage<T>>;
      if (ChannelBus.matches(custom.detail.channel, channelPattern)) {
        handler(custom.detail);
      }
    };
    window.addEventListener(EVENT_TYPE, listener as EventListener);
    return () => window.removeEventListener(EVENT_TYPE, listener as EventListener);
  }

  private static matches(channel: string, pattern: string): boolean {
    if (pattern === channel) return true;
    if (!pattern.includes('*')) return false;
    const regex = new RegExp(
      '^' + pattern.split('*').map(ChannelBus.escapeRegex).join('.*') + '$'
    );
    return regex.test(channel);
  }

  private static escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
