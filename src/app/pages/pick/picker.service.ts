import { Injectable, inject } from '@angular/core';
import { Observable, catchError, defer, map, of, shareReplay, switchMap, throwError } from 'rxjs';
import { Movie } from '../../models/movie';
import { MoviesService } from '../../services/movies.service';
import { Choice, fitsTime, moodOf, rank, timeOf } from './picker';

const STORAGE_KEY = 'filmary.pick';

export type PickResult =
  | { kind: 'found'; movie: Movie; position: number; total: number }
  /** Жоден фільм не відповідає умовам. */
  | { kind: 'empty' }
  /** Усі відповідні фільми вже показано. */
  | { kind: 'exhausted'; total: number };

interface Session {
  key: string;
  shown: number[];
  /** Кандидати, чия справжня тривалість не вклалася в ліміт. */
  rejected: number[];
  exhausted: boolean;
}

@Injectable({ providedIn: 'root' })
export class PickerService {
  private readonly movies = inject(MoviesService);
  private readonly candidates = new Map<string, Observable<Movie[]>>();
  private session = readSession();

  /** Повертає вже запропонований фільм або перший новий. */
  current(choice: Choice): Observable<PickResult> {
    return defer(() => {
      const session = this.open(choice);
      const last = session.shown.at(-1);
      return this.ranked(choice).pipe(
        switchMap((movies) => {
          const movie = movies.find(({ id }) => id === last);
          if (session.exhausted) return of(this.finish(session));
          return movie ? this.verify(movie, movies, choice, session) : this.advance(movies, choice, session);
        }),
      );
    });
  }

  /** Наступний фільм, якого ще не було. */
  next(choice: Choice): Observable<PickResult> {
    return defer(() => {
      const session = this.open(choice);
      return this.ranked(choice).pipe(
        switchMap((movies) => this.advance(movies, choice, session)),
      );
    });
  }

  /** Починає показ тих самих кандидатів спочатку. */
  restart(choice: Choice): Observable<PickResult> {
    return defer(() => {
      this.session = null;
      return this.next(choice);
    });
  }

  private advance(movies: Movie[], choice: Choice, session: Session): Observable<PickResult> {
    const skip = new Set([...session.shown, ...session.rejected]);
    const candidate = movies.find(({ id }) => !skip.has(id));
    return candidate ? this.verify(candidate, movies, choice, session) : of(this.finish(session));
  }

  /** Тривалість перевіряємо лише в одного фільму: того, який зараз покажемо. */
  private verify(
    candidate: Movie,
    movies: Movie[],
    choice: Choice,
    session: Session,
  ): Observable<PickResult> {
    const known = candidate.runtime
      ? of(candidate.runtime)
      : this.movies.getRuntime(candidate.id);
    return known.pipe(
      switchMap((runtime) => {
        if (!fitsTime(runtime, timeOf(choice).limit)) {
          session.rejected.push(candidate.id);
          return this.advance(movies, choice, session);
        }
        // Запам'ятовуємо тривалість, щоб повернення на сторінку не робило новий запит.
        candidate.runtime = runtime;
        if (!session.shown.includes(candidate.id)) session.shown.push(candidate.id);
        this.save(session);
        return of<PickResult>({
          kind: 'found',
          movie: candidate,
          position: session.shown.length,
          total: movies.filter(({ id }) => !session.rejected.includes(id)).length,
        });
      }),
    );
  }

  private finish(session: Session): PickResult {
    if (!session.shown.length) return { kind: 'empty' };
    session.exhausted = true;
    this.save(session);
    return { kind: 'exhausted', total: session.shown.length };
  }

  /** Один запит на пару «настрій + час»; компанія змінює лише порядок. */
  private ranked(choice: Choice): Observable<Movie[]> {
    const key = `${choice.mood}|${choice.time}`;
    let request = this.candidates.get(key);
    if (!request) {
      request = this.movies.findCandidates(moodOf(choice).genres, timeOf(choice).limit).pipe(
        map((movies) => movies.map((movie) => ({ ...movie }))),
        catchError((error) => {
          this.candidates.delete(key);
          return throwError(() => error);
        }),
        shareReplay(1),
      );
      this.candidates.set(key, request);
    }
    return request.pipe(map((movies) => rank(movies, choice)));
  }

  private open(choice: Choice): Session {
    const key = `${choice.mood}|${choice.time}|${choice.company}`;
    if (this.session?.key !== key) {
      this.session = { key, shown: [], rejected: [], exhausted: false };
    }
    return this.session;
  }

  private save(session: Session): void {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Без сховища показані фільми пам'ятаємо до перезавантаження.
    }
  }
}

function readSession(): Session | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null') as Session | null;
    const valid = saved && Array.isArray(saved.shown) && Array.isArray(saved.rejected);
    return valid ? saved : null;
  } catch {
    return null;
  }
}
