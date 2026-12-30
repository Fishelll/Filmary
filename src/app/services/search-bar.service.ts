import { Injectable, signal } from '@angular/core';

/** На телефоні поле пошуку сховане, доки його не відкриють кнопкою в шапці. */
@Injectable({ providedIn: 'root' })
export class SearchBarService {
  readonly open = signal(false);
}
