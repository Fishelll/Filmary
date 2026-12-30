import { Observable, of, throwError } from 'rxjs';
import { Genre, Movie, MovieDetails, MovieFilters, Page, Review } from '../models/movie';
import type { MoviesService } from './movies.service';
import { sample } from './sample';

const genres: Genre[] = [
  ...new Map(sample.flatMap((film) => film.genres).map((genre) => [genre.id, genre])).values(),
];

/** Офіційні трейлери на YouTube, перевірені вручну. */
const trailers: Record<number, string> = {
  157336: 'zSWdZVtXT7E',
  27205: 'YoHD9XEInc0',
  313369: '0pdqf4P9MB8',
  120467: '1Fg5iWmQjwk',
  438631: '8g18jFHCLXk',
  496243: '5xH0HfJHsaY',
  129: 'ByXuk9QqQkk',
  194: 'HUECWi5pX7o',
  329865: 'tFMo3UJ4B4g',
  546554: 'qGqiHJTsRkQ',
  10193: '2BlMNH1QTeE',
  111: '7pQQHnqBa2E',
  324857: 'g4Hbz2jLxvQ',
};

const toPage = (results: Movie[]): Page<Movie> => ({
  page: 1,
  total_pages: 1,
  total_results: results.length,
  results,
});

/** Статична добірка для роботи без сервера і ключа. Публічні методи ті самі, що в MoviesService. */
export class DemoService implements Pick<MoviesService, keyof MoviesService> {
  getGenres(): Observable<Genre[]> {
    return of(genres);
  }

  /** Лише роки, за які в добірці є фільми. */
  getYears(): string[] {
    const years = sample.map((film) => film.release_date.slice(0, 4));
    return [...new Set(years)].sort().reverse();
  }

  getReviews(): Observable<Review[]> {
    return of([]);
  }

  getUpcoming(): Observable<Movie[]> {
    return of([]);
  }

  findMovies({ query, year, genre, sort }: MovieFilters): Observable<Page<Movie>> {
    const text = query.trim().toLowerCase();
    const matches = sample.filter(
      (film) =>
        film.title.toLowerCase().includes(text) &&
        film.release_date.startsWith(year) &&
        (!genre || film.genre_ids.includes(Number(genre))),
    );
    matches.sort((a, b) => {
      if (sort === 'vote_average.desc') return b.vote_average - a.vote_average;
      if (sort === 'primary_release_date.desc') return b.release_date.localeCompare(a.release_date);
      // Живої популярності в демо немає, тому порядок задає кількість голосів.
      return b.vote_count - a.vote_count;
    });
    return of(toPage(matches));
  }

  /** Підбір працює по всій добірці, а не по відфільтрованому каталогу. */
  findCandidates(genreIds: readonly number[], maxRuntime: number | null): Observable<Movie[]> {
    return of(
      sample.filter(
        (film) =>
          film.genre_ids.some((id) => genreIds.includes(id)) &&
          (maxRuntime === null || film.runtime <= maxRuntime),
      ),
    );
  }

  getRuntime(id: number): Observable<number | null> {
    return of(sample.find((film) => film.id === id)?.runtime ?? null);
  }

  getDetails(id: number): Observable<MovieDetails> {
    const film = sample.find((item) => item.id === id);
    if (!film) return throwError(() => new Error('Поза демокаталогом'));
    const related = sample.filter(
      (item) => item.id !== id && item.genre_ids.some((genre) => film.genre_ids.includes(genre)),
    );
    return of({
      ...film,
      tagline: '',
      budget: 0,
      production_countries: [],
      credits: { cast: [] },
      videos: {
        results: [{ key: trailers[id], site: 'YouTube', type: 'Trailer', iso_639_1: 'en' }],
      },
      recommendations: toPage(related),
    });
  }
}
