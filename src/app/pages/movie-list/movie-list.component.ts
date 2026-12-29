import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { DecimalPipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, catchError, combineLatest, debounceTime, map, of, switchMap } from 'rxjs';
import { LoadState, toLoadState } from '../../models/load-state';
import { Genre, Movie, MovieFilters, Page } from '../../models/movie';
import { MoviesService } from '../../services/movies.service';
import { MovieCardComponent } from '../../shared/movie-card/movie-card.component';
import { StateMessageComponent } from '../../shared/state-message/state-message.component';

const FIRST_YEAR = 1950;

@Component({
  selector: 'app-movie-list',
  imports: [DecimalPipe, RouterLink, MovieCardComponent, StateMessageComponent],
  templateUrl: './movie-list.component.html',
  styleUrl: './movie-list.component.css',
})
export class MovieListComponent {
  private readonly service = inject(MoviesService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly attempt = signal(0);
  private readonly typed = new Subject<string>();

  readonly years = Array.from(
    { length: new Date().getFullYear() - FIRST_YEAR + 1 },
    (_, index) => String(new Date().getFullYear() - index),
  );
  readonly sorts = [
    { value: '', label: 'Популярні' },
    { value: 'vote_average.desc', label: 'З високим рейтингом' },
    { value: 'primary_release_date.desc', label: 'Найновіші' },
  ];

  /** Фільтри живуть в адресі, тож результат можна зберегти або надіслати. */
  private readonly filters$ = this.route.queryParamMap.pipe(
    map((params): MovieFilters => ({
      query: params.get('q') ?? '',
      genre: params.get('genre') ?? '',
      year: params.get('year') ?? '',
      sort: params.get('sort') ?? '',
      page: Math.max(1, Math.floor(Number(params.get('page'))) || 1),
    })),
  );
  readonly filters = toSignal(this.filters$, { requireSync: true });
  readonly searchText = signal(this.filters().query);

  readonly genres = toSignal(
    toObservable(this.attempt).pipe(
      switchMap(() => this.service.getGenres().pipe(catchError(() => of<Genre[]>([])))),
    ),
    { initialValue: [] as Genre[] },
  );

  readonly state = toSignal(
    combineLatest([this.filters$, toObservable(this.attempt)]).pipe(
      switchMap(([filters]) => toLoadState(this.service.findMovies(filters))),
    ),
    { initialValue: { status: 'loading' } as LoadState<Page<Movie>> },
  );

  readonly isFiltered = computed(() => {
    const { query, genre, year, sort } = this.filters();
    return !!(query || genre || year || sort);
  });

  readonly result = computed(() => {
    const state = this.state();
    return state.status === 'ready' ? state.data : null;
  });

  /** Головний фільм показуємо лише на першій сторінці без фільтрів. */
  readonly featured = computed(() => {
    if (this.isFiltered() || this.filters().page > 1) return null;
    return this.result()?.results.find((movie) => movie.backdrop_path && movie.overview) ?? null;
  });

  readonly movies = computed(() => {
    const featuredId = this.featured()?.id;
    return (this.result()?.results ?? []).filter((movie) => movie.id !== featuredId);
  });

  constructor() {
    this.typed
      .pipe(debounceTime(350), takeUntilDestroyed())
      .subscribe((query) => {
        if (query.trim() !== this.filters().query) this.setFilter({ q: query.trim() });
      });
    // Кнопка «Назад» змінює адресу, тож поле пошуку має її наздогнати.
    this.filters$.pipe(takeUntilDestroyed()).subscribe(({ query }) => {
      if (this.searchText().trim() !== query) this.searchText.set(query);
    });
  }

  onSearch(value: string): void {
    this.searchText.set(value);
    this.typed.next(value);
  }

  setFilter(change: { q?: string; genre?: string; year?: string; sort?: string }): void {
    const params = Object.fromEntries(
      Object.entries(change).map(([key, value]) => [key, value || null]),
    );
    this.router.navigate([], {
      queryParams: { ...params, page: null },
      queryParamsHandling: 'merge',
    });
  }

  reset(): void {
    this.searchText.set('');
    this.router.navigate([], { queryParams: {} });
  }

  retry(): void {
    this.attempt.update((n) => n + 1);
  }
}
