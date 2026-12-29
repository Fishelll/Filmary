import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, shareReplay, switchMap, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { Genre, Movie, MovieDetails, MovieFilters, Page, Review } from '../models/movie';

type Params = Record<string, string | number>;

/** TMDB не віддає сторінки після 500-ї. */
const MAX_PAGE = 500;
/** Скільки сторінок пошуку переглядаємо, коли треба відфільтрувати за жанром. */
const SEARCH_PAGES_FOR_GENRE = 5;

@Injectable({ providedIn: 'root' })
export class MoviesService {
  private readonly http = inject(HttpClient);
  private genres$?: Observable<Genre[]>;

  getGenres(): Observable<Genre[]> {
    this.genres$ ??= this.get<{ genres: Genre[] }>('/genre/movie/list').pipe(
      map((response) => response.genres),
      catchError((error) => {
        this.genres$ = undefined;
        return throwError(() => error);
      }),
      shareReplay(1),
    );
    return this.genres$;
  }

  findMovies(filters: MovieFilters): Observable<Page<Movie>> {
    const query = filters.query.trim();
    if (!query) return this.discover(filters);
    if (filters.genre) return this.searchInGenre(query, filters);
    return this.search(query, filters.year, filters.page);
  }

  getDetails(id: number): Observable<MovieDetails> {
    return this.get<MovieDetails>(`/movie/${id}`, {
      append_to_response: 'videos,credits,recommendations',
      include_video_language: 'uk,en',
    });
  }

  /** Українських відгуків майже немає, тому беремо англійські. */
  getReviews(id: number): Observable<Review[]> {
    return this.get<Page<Review>>(`/movie/${id}/reviews`, { language: 'en-US' }).pipe(
      map((page) => page.results),
    );
  }

  /** Прем'єри від сьогодні, від найближчої до найдальшої. */
  getUpcoming(today = toIsoDate(new Date())): Observable<Movie[]> {
    return this.get<Page<Movie>>('/movie/upcoming', { page: 1 }).pipe(
      switchMap((first) =>
        this.withMorePages(first, 3, (page) => this.get<Page<Movie>>('/movie/upcoming', { page })),
      ),
      map((movies) =>
        movies
          .filter((movie) => !!movie.release_date && movie.release_date >= today)
          .sort((a, b) => a.release_date!.localeCompare(b.release_date!)),
      ),
    );
  }

  private discover({ genre, year, sort, page }: MovieFilters): Observable<Page<Movie>> {
    const params: Params = { page, sort_by: sort || 'popularity.desc' };
    if (genre) params['with_genres'] = genre;
    if (year) params['primary_release_year'] = year;
    // Без порога нагору потрапляють фільми з однією оцінкою «10».
    if (sort === 'vote_average.desc') params['vote_count.gte'] = 300;
    return this.get<Page<Movie>>('/discover/movie', params).pipe(map(limitPages));
  }

  private search(query: string, year: string, page: number): Observable<Page<Movie>> {
    const params: Params = { query, page };
    if (year) params['primary_release_year'] = year;
    return this.get<Page<Movie>>('/search/movie', params).pipe(map(limitPages));
  }

  /**
   * Пошук TMDB не вміє фільтрувати за жанром, тож завантажуємо перші сторінки
   * результатів і відбираємо потрібний жанр самі.
   */
  private searchInGenre(query: string, { genre, year }: MovieFilters): Observable<Page<Movie>> {
    return this.search(query, year, 1).pipe(
      switchMap((first) =>
        this.withMorePages(first, SEARCH_PAGES_FOR_GENRE, (page) => this.search(query, year, page)),
      ),
      map((movies) => {
        const results = movies.filter((movie) => movie.genre_ids?.includes(Number(genre)));
        return { page: 1, results, total_pages: 1, total_results: results.length };
      }),
    );
  }

  private withMorePages(
    first: Page<Movie>,
    limit: number,
    load: (page: number) => Observable<Page<Movie>>,
  ): Observable<Movie[]> {
    const last = Math.min(first.total_pages, limit);
    if (last < 2) return of(first.results);
    const rest = Array.from({ length: last - 1 }, (_, index) => load(index + 2));
    return forkJoin(rest).pipe(
      map((pages) => uniqueById([first, ...pages].flatMap((page) => page.results))),
    );
  }

  private get<T>(path: string, params: Params = {}): Observable<T> {
    return this.http.get<T>(environment.tmdbBaseUrl + path, {
      params: { api_key: environment.tmdbApiKey, language: 'uk-UA', ...params },
    });
  }
}

function limitPages(page: Page<Movie>): Page<Movie> {
  return { ...page, total_pages: Math.min(page.total_pages, MAX_PAGE) };
}

function uniqueById(movies: Movie[]): Movie[] {
  return [...new Map(movies.map((movie) => [movie.id, movie])).values()];
}

export function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}
