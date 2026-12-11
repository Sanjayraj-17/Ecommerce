import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AdminDashboard } from './admin-dashboard';

describe('AdminDashboard', () => {
  let component: AdminDashboard;
  let fixture: ComponentFixture<AdminDashboard>;
  let httpMock: HttpTestingController;

  const summaryUrl = 'http://localhost:5126/api/Dashboard/summary';
  const salesUrl = 'http://localhost:5126/api/Dashboard/sales?days=7';

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminDashboard],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AdminDashboard);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('shows loading state initially and displays actual summary and sales data', () => {
    expect(component.isLoading()).toBe(true);
    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent)
      .toContain('Loading dashboard data');

    httpMock.expectOne(summaryUrl).flush({
      totalProducts: 15,
      totalOrders: 32,
      totalCustomers: 19,
      totalRevenue: 48500,
      lowStockProducts: 2,
      outOfStockProducts: 1
    });

    httpMock.expectOne(salesUrl).flush([
      { date: '2026-12-10T00:00:00', totalSales: 12000, totalOrders: 5 }
    ]);

    fixture.detectChanges();

    expect(component.isLoading()).toBe(false);
    expect(component.errorMessage()).toBe('');

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('15');
    expect(text).toContain('32');
    expect(text).toContain('19');
    expect(text).toContain('₹48500');
    expect(text).toContain('₹12000');

    const productsLink = fixture.nativeElement.querySelector('a.products-action-link') as HTMLAnchorElement;
    expect(productsLink).toBeTruthy();
    expect(productsLink.getAttribute('href')).toBe('/admin/products');

    const inventoryLink = fixture.nativeElement.querySelector('a.inventory-action-link') as HTMLAnchorElement;
    expect(inventoryLink).toBeTruthy();
    expect(inventoryLink.getAttribute('href')).toBe('/admin/inventory');
  });

  it('displays an error state when dashboard requests fail and supports retry', () => {
    const summaryReq = httpMock.expectOne(summaryUrl);
    const salesReq = httpMock.expectOne(salesUrl);

    summaryReq.flush('Unauthorized', {
      status: 401,
      statusText: 'Unauthorized'
    });
    expect(salesReq.cancelled).toBe(true);

    fixture.detectChanges();

    expect(component.isLoading()).toBe(false);
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('not authorized');

    fixture.nativeElement.querySelector('button').click();
    fixture.detectChanges();

    expect(component.isLoading()).toBe(true);

    httpMock.expectOne(summaryUrl).flush({
      totalProducts: 5,
      totalOrders: 10,
      totalCustomers: 4,
      totalRevenue: 2000,
      lowStockProducts: 1,
      outOfStockProducts: 0
    });
    httpMock.expectOne(salesUrl).flush([]);

    fixture.detectChanges();

    expect(component.isLoading()).toBe(false);
    expect(component.errorMessage()).toBe('');
    expect(fixture.nativeElement.textContent).toContain('No sales recorded');
  });
});
