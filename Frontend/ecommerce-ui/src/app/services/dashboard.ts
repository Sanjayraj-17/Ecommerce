
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface DashboardSummary {
  totalProducts: number;
  totalOrders: number;
  totalCustomers: number;
  totalRevenue: number;
  lowStockProducts: number;
  outOfStockProducts: number;
}

export interface SalesStatistics {
  date: string;
  totalSales: number;
  totalOrders: number;
}

@Injectable({
  providedIn: 'root'
})
export class DashboardService {

  private apiUrl = 'http://localhost:5126/api/Dashboard';

  constructor(private http: HttpClient) { }

  getSummary(): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>(
      `${this.apiUrl}/summary`
    );
  }

  getSalesStatistics(days: number = 7): Observable<SalesStatistics[]> {
    return this.http.get<SalesStatistics[]>(
      `${this.apiUrl}/sales?days=${days}`
    );
  }
}
