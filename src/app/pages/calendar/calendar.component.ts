import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';
import { LoadState, toLoadState } from '../../models/load-state';
import { Movie } from '../../models/movie';
import { MoviesService } from '../../services/movies.service';
import { MovieCardComponent } from '../../shared/movie-card/movie-card.component';
import { StateMessageComponent } from '../../shared/state-message/state-message.component';

@Component({
  selector: 'app-calendar',
  imports: [DatePipe, MovieCardComponent, StateMessageComponent],
  templateUrl: './calendar.component.html',
  styleUrl: './calendar.component.css',
})
export class CalendarComponent {
  private readonly movies = inject(MoviesService);
  private readonly attempt = signal(0);

  readonly state = toSignal(
    toObservable(this.attempt).pipe(switchMap(() => toLoadState(this.movies.getUpcoming()))),
    { initialValue: { status: 'loading' } as LoadState<Movie[]> },
  );

  /** Фільми, згруповані за датою прем'єри. */
  readonly days = computed(() => {
    const state = this.state();
    if (state.status !== 'ready') return [];
    const groups = new Map<string, Movie[]>();
    for (const movie of state.data) {
      const date = movie.release_date!;
      groups.set(date, [...(groups.get(date) ?? []), movie]);
    }
    return [...groups].map(([date, movies]) => ({ date, movies }));
  });

  retry(): void {
    this.attempt.update((n) => n + 1);
  }
}
