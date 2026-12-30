import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-state-message',
  template: `
    <div class="box" [attr.role]="action() ? 'alert' : 'status'">
      <h2>{{ heading() }}</h2>
      <p>{{ text() }}</p>
      @if (action()) {
        <button type="button" class="btn" (click)="act.emit()">{{ action() }}</button>
      }
      <ng-content />
    </div>
  `,
  styles: `
    .box { padding: 48px 0; max-width: 50ch; }
    h2 { margin-bottom: 8px; font-size: 1.25rem; }
    p { margin-bottom: 20px; color: var(--muted); }
  `,
})
export class StateMessageComponent {
  readonly heading = input.required<string>();
  readonly text = input('');
  readonly action = input('');
  readonly act = output<void>();
}
