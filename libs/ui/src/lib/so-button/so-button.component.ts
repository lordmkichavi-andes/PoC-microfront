import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from '@angular/core';

export type SoButtonVariant = 'primary' | 'secondary' | 'danger';

@Component({
  selector: 'so-button',
  standalone: true,
  templateUrl: './so-button.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './so-button.component.css',
})
export class SoButtonComponent {
  @Input() label = '';
  @Input() variant: SoButtonVariant = 'primary';
  @Input() disabled = false;
  @Input() type: 'button' | 'submit' = 'button';
  @Output() clicked = new EventEmitter<void>();

  onClick(): void {
    if (!this.disabled) {
      this.clicked.emit();
    }
  }
}
