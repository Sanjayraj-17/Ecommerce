
import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import {
  DashboardService,
  DashboardSummary,
  SalesStatistics
} from '../../services/dashboard';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.scss'
})
export class AdminDashboard implements OnInit {

  readonly summary = signal<DashboardSummary | null>(null);
  readonly salesStatistics = signal<SalesStatistics[]>([]);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly selectedDays = signal(7);

  constructor(private dashboardService: DashboardService) { }

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(days: number = this.selectedDays()): void {
    this.selectedDays.set(days);
    this.isLoading.set(true);
    this.errorMessage.set('');

    forkJoin({
      summary: this.dashboardService.getSummary(),
      sales: this.dashboardService.getSalesStatistics(days)
    }).pipe(
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      next: ({ summary, sales }) => {
        this.summary.set(summary);
        this.salesStatistics.set(sales);
      },
      error: (error: HttpErrorResponse) => {
        this.summary.set(null);
        this.salesStatistics.set([]);

        if (error.status === 401 || error.status === 403) {
          this.errorMessage.set('You are not authorized to view the admin dashboard.');
        } else if (error.status === 0) {
          this.errorMessage.set('Unable to connect to the dashboard service. Please try again.');
        } else {
          this.errorMessage.set('Unable to load dashboard data. Please try again.');
        }
      }
    });
  }

}
