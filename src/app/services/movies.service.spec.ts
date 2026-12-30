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

  it('підбір: передає жанри, ліміт часу і поріг голосів одним discover', () => {
    let ids: number[] = [];
    service.findCandidates([53, 27, 80], 90).subscribe((movies) => (ids = movies.map((m) => m.id)));
    const request = expectPath('/discover/movie');
    expect(request.request.params.get('with_genres')).toBe('53|27|80');
    expect(request.request.params.get('with_runtime.lte')).toBe('90');
    expect(request.request.params.get('with_runtime.gte')).toBe('1');
    expect(request.request.params.has('api_key')).toBeFalse();
    request.flush(page([film(1), film(2)]));
    expect(ids).toEqual([1, 2]);
  });

  it('підбір без обмеження не надсилає тривалість, а нуль читає як невідому', () => {
    service.findCandidates([35], null).subscribe();
    expect(expectPath('/discover/movie').request.params.has('with_runtime.lte')).toBeFalse();
    let runtime: number | null | undefined;
    service.getRuntime(5).subscribe((value) => (runtime = value));
    expectPath('/movie/5').flush({ runtime: 0 });
    expect(runtime).toBeNull();
  });

  it("прем'єри: відкидає минулі та без дати, решту сортує", () => {
    let ids: number[] = [];
    service.getUpcoming(new Date(2026, 0, 10)).subscribe((movies) => (ids = movies.map((m) => m.id)));
    const request = expectPath('/discover/movie');
    expect(request.request.params.get('primary_release_date.gte')).toBe('2026-01-10');
    expect(request.request.params.get('primary_release_date.lte')).toBe('2026-04-10');
    request.flush(page([
      film(1, { release_date: '2026-02-01' }), film(2, { release_date: '2026-01-09' }),
      film(3), film(4, { release_date: '2026-01-10' }),
    ]));
    expect(ids).toEqual([4, 1]);
  });

  it('форматує місцеву дату', () => {
    expect(toIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
