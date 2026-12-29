import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SavedMovie } from '../../models/movie';
import { WatchlistService } from '../../services/watchlist.service';

@Component({
  selector: 'app-movie-card',
  imports: [RouterLink, DatePipe, DecimalPipe],
  templateUrl: './movie-card.component.html',
  styleUrl: './movie-card.component.css',
})
export class MovieCardComponent {
  readonly movie = input.required<SavedMovie>();
  /** Показати повну дату прем'єри замість року. */
  readonly fullDate = input(false);

  private readonly watchlist = inject(WatchlistService);
  readonly saved = computed(() => this.watchlist.has(this.movie().id));

  toggle(): void {
    this.watchlist.toggle(this.movie());
  }
}
