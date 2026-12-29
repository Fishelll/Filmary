import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { DomSanitizer, Title } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { catchError, combineLatest, map, of, switchMap } from 'rxjs';
import { LoadState, toLoadState } from '../../models/load-state';
import { MovieDetails, Review } from '../../models/movie';
import { MoviesService } from '../../services/movies.service';
import { WatchlistService } from '../../services/watchlist.service';
import { MovieCardComponent } from '../../shared/movie-card/movie-card.component';
import { StateMessageComponent } from '../../shared/state-message/state-message.component';

@Component({
  selector: 'app-movie-details',
  imports: [CurrencyPipe, DatePipe, DecimalPipe, MovieCardComponent, StateMessageComponent],
  templateUrl: './movie-details.component.html',
  styleUrl: './movie-details.component.css',
})
export class MovieDetailsComponent {
  private readonly service = inject(MoviesService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly attempt = signal(0);
  readonly watchlist = inject(WatchlistService);

  private readonly request$ = combineLatest([
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('id') ?? '')),
    toObservable(this.attempt),
  ]);

  readonly state = toSignal(
    this.request$.pipe(switchMap(([id]) => toLoadState(this.service.getDetails(Number(id))))),
    { initialValue: { status: 'loading' } as LoadState<MovieDetails> },
  );
  /** Відгуки необов'язкові: їхня помилка не ламає сторінку. */
  readonly reviews = toSignal(
    this.request$.pipe(
      switchMap(([id]) =>
        this.service.getReviews(Number(id)).pipe(catchError(() => of<Review[]>([]))),
      ),
    ),
    { initialValue: [] as Review[] },
  );

  readonly movie = computed(() => {
    const state = this.state();
    return state.status === 'ready' ? state.data : null;
  });
  readonly cast = computed(() => this.movie()?.credits.cast.slice(0, 8) ?? []);
  readonly recommended = computed(() => this.movie()?.recommendations.results.slice(0, 6) ?? []);
  readonly countries = computed(() =>
    (this.movie()?.production_countries ?? []).map((country) => country.name).join(', '),
  );
  readonly runtime = computed(() => {
    const minutes = this.movie()?.runtime;
    if (!minutes) return '';
    const hours = Math.floor(minutes / 60);
    return [hours && `${hours} год`, minutes % 60 && `${minutes % 60} хв`].filter(Boolean).join(' ');
  });

  readonly trailerUrl = computed(() => {
    const trailers = (this.movie()?.videos.results ?? []).filter(
      (video) => video.site === 'YouTube' && video.type === 'Trailer' && /^[\w-]+$/.test(video.key),
    );
    const trailer = trailers.find((video) => video.iso_639_1 === 'uk') ?? trailers[0];
    // Ключ перевірено вище, тож адреса завжди веде на YouTube.
    return trailer
      ? this.sanitizer.bypassSecurityTrustResourceUrl(
          `https://www.youtube-nocookie.com/embed/${trailer.key}`,
        )
      : null;
  });

  constructor() {
    const title = inject(Title);
    effect(() => {
      const movie = this.movie();
      if (movie) title.setTitle(`${movie.title} · Filmary`);
    });
  }

  retry(): void {
    this.attempt.update((n) => n + 1);
  }
}
