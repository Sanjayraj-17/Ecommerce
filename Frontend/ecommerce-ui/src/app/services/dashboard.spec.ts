import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import {
  DashboardService,
  DashboardSummary,
  SalesStatistics
} from './dashboard';

describe('DashboardService', () => {
  let service: DashboardService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(DashboardService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('calls the summary endpoint and returns dashboard summary', () => {
    const mockSummary: DashboardSummary = {
      totalProducts: 12,
      totalOrders: 45,
      totalCustomers: 18,
      totalRevenue: 24500,
      lowStockProducts: 3,
      outOfStockProducts: 1
    };

    service.getSummary().subscribe(summary => {
      expect(summary).toEqual(mockSummary);
    });

    const req = httpMock.expectOne('http://localhost:5126/api/Dashboard/summary');
    expect(req.request.method).toBe('GET');
    req.flush(mockSummary);
  });

  it('calls the sales endpoint with the requested days parameter', () => {
    const mockSales: SalesStatistics[] = [
      { date: '2026-12-10T00:00:00', totalSales: 5000, totalOrders: 4 }
    ];

    service.getSalesStatistics(14).subscribe(sales => {
      expect(sales).toEqual(mockSales);
    });

    const req = httpMock.expectOne('http://localhost:5126/api/Dashboard/sales?days=14');
    expect(req.request.method).toBe('GET');
    req.flush(mockSales);
  });
});
