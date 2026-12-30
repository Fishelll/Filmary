import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StateMessageComponent } from '../../shared/state-message/state-message.component';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, StateMessageComponent],
  template: `
    <div class="wrap">
      <app-state-message heading="Такої сторінки немає" text="Можливо, посилання застаріло.">
        <a class="btn" routerLink="/">До каталогу</a>
      </app-state-message>
    </div>
  `,
})
export class NotFoundComponent {}
