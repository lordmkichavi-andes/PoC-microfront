import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SessionStore } from '@soluciones-oficina/core';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink],
  selector: 'so-home',
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent {
  constructor(readonly session: SessionStore) {}
}
