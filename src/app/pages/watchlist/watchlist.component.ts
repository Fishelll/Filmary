import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WatchlistService } from '../../services/watchlist.service';
import { MovieCardComponent } from '../../shared/movie-card/movie-card.component';
import { StateMessageComponent } from '../../shared/state-message/state-message.component';

@Component({
  selector: 'app-watchlist',
  imports: [RouterLink, MovieCardComponent, StateMessageComponent],
  template: `
    <div class="wrap page">
      <h1>Мій список</h1>
      <div class="grid">
        @for (movie of watchlist.movies(); track movie.id) {
          <app-movie-card [movie]="movie" />
        }
      </div>
      @if (!watchlist.count()) {
        <app-state-message heading="Список поки порожній"
          text="Натисни закладку на постері, і фільм з’явиться тут. Список зберігається у цьому браузері.">
          <a class="btn" routerLink="/pick">Підібрати фільм</a>
        </app-state-message>
      }
    </div>
  `,
})
export class WatchlistComponent {
  readonly watchlist = inject(WatchlistService);
}
