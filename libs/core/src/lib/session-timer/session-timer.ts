import { Injectable, computed, signal } from '@angular/core';

/** Duración real de sesión del banco: 1h17m. Configurable para acortarla en demo. */
export const SESSION_DURATION_MS = (1 * 60 + 17) * 60 * 1000;

@Injectable({ providedIn: 'root' })
export class SessionTimer {
  private readonly remainingMsSignal = signal(SESSION_DURATION_MS);
  private intervalId: ReturnType<typeof setInterval> | null = null;

  readonly remainingMs = this.remainingMsSignal.asReadonly();
  readonly expiringSoon = computed(() => this.remainingMsSignal() <= 5 * 60 * 1000);
  readonly expired = computed(() => this.remainingMsSignal() <= 0);

  /** tickMs configurable para poder acelerar la cuenta regresiva en la demo. */
  start(durationMs = SESSION_DURATION_MS, tickMs = 1000): void {
    this.stop();
    this.remainingMsSignal.set(durationMs);
    this.intervalId = setInterval(() => {
      this.remainingMsSignal.update((ms) => Math.max(0, ms - tickMs));
      if (this.remainingMsSignal() <= 0) {
        this.stop();
      }
    }, tickMs);
  }

  stop(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }
}
