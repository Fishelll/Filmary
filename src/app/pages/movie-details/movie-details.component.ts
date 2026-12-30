import { CurrencyPipe, DOCUMENT, DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, linkedSignal, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { DomSanitizer, Title } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { catchError, combineLatest, map, of, switchMap } from 'rxjs';
import { LoadState, toLoadState } from '../../models/load-state';
import { MovieDetails, Review } from '../../models/movie';
import { MoviesService } from '../../services/movies.service';
import { NavigationService } from '../../services/navigation.service';
import { WatchlistService } from '../../services/watchlist.service';
import { IconComponent } from '../../shared/icon/icon.component';
import { MovieCardComponent } from '../../shared/movie-card/movie-card.component';
import { RuntimePipe } from '../../shared/runtime.pipe';
import { StateMessageComponent } from '../../shared/state-message/state-message.component';

@Component({
  selector: 'app-movie-details',
  imports: [
    CurrencyPipe,
    DatePipe,
    DecimalPipe,
    IconComponent,
    MovieCardComponent,
    RuntimePipe,
    StateMessageComponent,
  ],
  templateUrl: './movie-details.component.html',
  styleUrl: './movie-details.component.css',
})
export class MovieDetailsComponent {
  private readonly service = inject(MoviesService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly attempt = signal(0);
  private readonly navigation = inject(NavigationService);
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

  /** Стають null, якщо зображення немає або воно не завантажилося. */
  readonly backdrop = linkedSignal(() => this.movie()?.backdrop_path ?? null);
  readonly poster = linkedSignal(() => this.movie()?.poster_path ?? null);

  readonly trailerKey = computed(() => {
    const trailers = (this.movie()?.videos.results ?? []).filter(
      (video) => video.site === 'YouTube' && video.type === 'Trailer' && /^[\w-]+$/.test(video.key),
    );
    return (trailers.find((video) => video.iso_639_1 === 'uk') ?? trailers[0])?.key ?? null;
  });
  /** Плеєр YouTube завантажуємо лише після натискання, для кожного фільму окремо. */
  readonly playing = linkedSignal({ source: this.trailerKey, computation: () => false });
  /** Сторінці, відкритій як файл, YouTube вбудованого плеєра не дає (помилка 153). */
  readonly canEmbed = inject(DOCUMENT).location.protocol !== 'file:';
  readonly watchUrl = computed(() => `https://www.youtube.com/watch?v=${this.trailerKey()}`);
  readonly trailerUrl = computed(() =>
    // Ключ перевірено вище, тож адреса завжди веде на YouTube.
    this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://www.youtube-nocookie.com/embed/${this.trailerKey()}?autoplay=1`,
    ),
  );

  constructor() {
    const title = inject(Title);
    effect(() => {
      const movie = this.movie();
      if (movie) title.setTitle(`${movie.title} · Filmary`);
    });
  }

  back(): void {
    this.navigation.back(['/']);
  }

  retry(): void {
    this.attempt.update((n) => n + 1);
  }
}
