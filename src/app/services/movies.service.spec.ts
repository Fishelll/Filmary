import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Movie, MovieFilters, Page } from '../models/movie';
import { MoviesService, toIsoDate } from './movies.service';

const film = (id: number, extra: Partial<Movie> = {}): Movie => ({
  id, title: `Фільм ${id}`, overview: '', poster_path: null, backdrop_path: null,
  vote_average: 7, vote_count: 10, ...extra,
});
const page = (results: Movie[], total_pages = 1): Page<Movie> => ({
  page: 1, results, total_pages, total_results: results.length,
});
const filters = (extra: Partial<MovieFilters> = {}): MovieFilters => ({
  query: '', genre: '', year: '', sort: '', page: 1, ...extra,
});

describe('MoviesService', () => {
  let service: MoviesService;
  let http: HttpTestingController;
  const expectPath = (path: string) => http.expectOne((r) => r.url.endsWith(path));

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(MoviesService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('без запиту передає жанр і рік у discover', () => {
    service.findMovies(filters({ genre: '18', year: '2024', page: 3 })).subscribe();
    const { params } = expectPath('/discover/movie').request;
    expect(params.get('with_genres')).toBe('18');
    expect(params.get('primary_release_year')).toBe('2024');
    expect(params.get('page')).toBe('3');
  });

  it('пошук за назвою враховує рік', () => {
    service.findMovies(filters({ query: 'Tom & Jerry', year: '2021' })).subscribe();
    const { params } = expectPath('/search/movie').request;
    expect(params.get('query')).toBe('Tom & Jerry');
    expect(params.get('primary_release_year')).toBe('2021');
  });

  it('пошук за назвою і жанром відбирає жанр з кількох сторінок', () => {
    let ids: number[] = [];
    service.findMovies(filters({ query: 'дюна', genre: '18' }))
      .subscribe((result) => (ids = result.results.map((m) => m.id)));
    expectPath('/search/movie').flush(page([film(1, { genre_ids: [18] }), film(2, { genre_ids: [35] })], 2));
    expectPath('/search/movie').flush(page([film(3, { genre_ids: [18, 35] })], 2));
    expect(ids).toEqual([1, 3]);
  });

  it('обмежує пагінацію 500 сторінками', () => {
    let total = 0;
    service.findMovies(filters()).subscribe((result) => (total = result.total_pages));
    expectPath('/discover/movie').flush(page([], 9000));
    expect(total).toBe(500);
  });

  it("прем'єри: відкидає минулі та без дати, решту сортує", () => {
    let ids: number[] = [];
    service.getUpcoming('2026-01-10').subscribe((movies) => (ids = movies.map((m) => m.id)));
    expectPath('/movie/upcoming').flush(page([
      film(1, { release_date: '2026-02-01' }), film(2, { release_date: '2026-01-09' }),
      film(3), film(4, { release_date: '2026-01-10' }),
    ]));
    expect(ids).toEqual([4, 1]);
  });

  it('форматує місцеву дату', () => {
    expect(toIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
