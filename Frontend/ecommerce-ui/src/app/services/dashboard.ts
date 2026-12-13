
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';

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

  private apiUrl = `${API_BASE_URL}/Dashboard`;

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
