import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

export type SoButtonVariant = 'primary' | 'secondary' | 'danger';

@Component({
  selector: 'so-button',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './so-button.component.html',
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
