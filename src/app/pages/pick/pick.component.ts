import { DecimalPipe } from '@angular/common';
import { Component, ElementRef, afterNextRender, computed, effect, inject, Injector, linkedSignal, viewChild } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, map, of, startWith, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoadState, toLoadState } from '../../models/load-state';
import { IN_APP, KEEP_SCROLL, NavigationService } from '../../services/navigation.service';
import { WatchlistService } from '../../services/watchlist.service';
import { IconComponent } from '../../shared/icon/icon.component';
import { StateMessageComponent } from '../../shared/state-message/state-message.component';
import { COMPANIES, Choice, MOODS, TIMES, explain } from './picker';
import { PickResult, PickerService } from './picker.service';

type Step = '1' | '2' | '3' | 'result';
type Action = 'current' | 'next' | 'restart';

/** Значення з адреси беремо лише тоді, коли воно є серед варіантів. */
function known<K extends string>(options: readonly { key: K }[], value: string | null): K | null {
  return options.find((option) => option.key === value)?.key ?? null;
}

/**
 * Підбір у три кроки. Крок і відповіді живуть в адресі, тому «Назад»,
 * перезавантаження і посилання відкривають той самий екран.
 */
@Component({
  selector: 'app-pick',
  imports: [DecimalPipe, RouterLink, IconComponent, StateMessageComponent],
  templateUrl: './pick.component.html',
  styleUrl: './pick.component.css',
})
export class PickComponent {
  private readonly picker = inject(PickerService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly navigation = inject(NavigationService);
  private readonly injector = inject(Injector);
  private readonly actions = new Subject<Action>();
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');

  readonly watchlist = inject(WatchlistService);
  readonly demo = !environment.apiUrl;
  readonly inApp = IN_APP;
  readonly moods = MOODS;
  readonly times = TIMES;
  readonly companies = COMPANIES;

  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  readonly mood = computed(() => known(MOODS, this.params().get('mood')));
  readonly time = computed(() => known(TIMES, this.params().get('time')));
  readonly company = computed(() => known(COMPANIES, this.params().get('company')));

  /** Крок з адреси, але не далі за перше питання без відповіді. */
  readonly step = computed<Step>(() => {
    const wanted = this.params().get('step');
    if (wanted !== '2' && wanted !== '3' && wanted !== 'result') return '1';
    if (!this.mood()) return '1';
    if (wanted !== '2' && !this.time()) return '2';
    if (wanted === 'result' && !this.company()) return '3';
    return wanted;
  });

  readonly choice = computed<Choice | null>(
    () => {
      const [mood, time, company] = [this.mood(), this.time(), this.company()];
      return this.step() === 'result' && mood && time && company ? { mood, time, company } : null;
    },
    { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) },
  );

  readonly state = toSignal(
    toObservable(this.choice).pipe(
      switchMap((choice) =>
        choice
          ? this.actions.pipe(
              startWith<Action>('current'),
              switchMap((action) =>
                toLoadState(this.picker[action](choice)).pipe(map((state) => ({ choice, state }))),
              ),
            )
          : of(null),
      ),
    ),
    { initialValue: null },
  );
  readonly status = computed(() => this.state()?.state.status ?? 'loading');
  readonly result = computed<PickResult | null>(() => {
    const state: LoadState<PickResult> | undefined = this.state()?.state;
    return state?.status === 'ready' ? state.data : null;
  });
  readonly found = computed(() => {
    const result = this.result();
    return result?.kind === 'found' ? result : null;
  });
  readonly reason = computed(() => {
    const [found, choice] = [this.found(), this.state()?.choice];
    return found && choice ? explain(found.movie, choice) : '';
  });
  readonly image = linkedSignal(() => this.found()?.movie.backdrop_path ?? null);

  constructor() {
    let previous: Step | null = null;
    effect(() => {
      const step = this.step();
      // Після переходу між кроками фокус іде на нове питання.
      if (previous && previous !== step) {
        afterNextRender(() => this.heading()?.nativeElement.focus({ preventScroll: true }), {
          injector: this.injector,
        });
      }
      previous = step;
    });
  }

  /** Вибір лише уточнює поточний запис історії, нового кроку не додає. */
  select(change: Partial<Choice>): void {
    this.router.navigate([], {
      queryParams: { ...change, step: this.step() },
      queryParamsHandling: 'merge',
      replaceUrl: true,
      info: KEEP_SCROLL,
      state: this.navigation.cameFromApp() ? IN_APP : undefined,
    });
  }

  go(step: Step, change: Partial<Choice> = {}): void {
    this.router.navigate([], {
      queryParams: { ...change, step },
      queryParamsHandling: 'merge',
      state: IN_APP,
    });
  }

  back(step: Step): void {
    const answers = Object.fromEntries(
      this.params().keys.map((key) => [key, this.params().get(key) ?? '']),
    );
    this.navigation.back(['/pick'], { ...answers, step });
  }

  act(action: Action): void {
    this.actions.next(action);
  }
}
