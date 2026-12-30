import { Location, ViewportScroller } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { NavigationStart, Router, Scroll } from '@angular/router';

/** Позначка в history.state: попередній запис історії належить застосунку. */
export const IN_APP = { inApp: true };
/** Передайте в `info`, щоб зміна адреси не прокручувала сторінку вгору. */
export const KEEP_SCROLL = 'keep-scroll';

@Injectable({ providedIn: 'root' })
export class NavigationService {
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly scroller = inject(ViewportScroller);
  private keepScroll = false;

  /** Нова сторінка відкривається згори, «Назад» повертає попереднє місце. */
  watchScroll(): void {
    this.scroller.setHistoryScrollRestoration('manual');
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.keepScroll = this.router.getCurrentNavigation()?.extras.info === KEEP_SCROLL;
      }
      if (event instanceof Scroll && !this.keepScroll) {
        this.scroller.scrollToPosition(event.position ?? [0, 0]);
      }
    });
  }

  /** Чи веде попередній запис історії на сторінку застосунку. */
  cameFromApp(): boolean {
    return !!(this.location.getState() as { inApp?: boolean } | null)?.inApp;
  }

  /** Крок назад в історії, а для прямого посилання — на запасну сторінку. */
  back(fallback: unknown[], queryParams: Record<string, string> = {}): void {
    if (this.cameFromApp()) this.location.back();
    else this.router.navigate(fallback, { queryParams, replaceUrl: true });
  }
}
