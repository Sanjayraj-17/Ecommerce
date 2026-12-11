import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Inventory } from '../../services/inventory';
import { AdminInventory } from './admin-inventory';

describe('AdminInventory', () => {
  let component: AdminInventory;
  let fixture: ComponentFixture<AdminInventory>;
  let httpMock: HttpTestingController;

  const inventoryUrl = 'http://localhost:5126/api/Inventory';

  const mockInventory: Inventory[] = [
    {
      inventoryId: 1,
      productId: 101,
      availableStock: 20,
      reorderLevel: 5,
      lastUpdated: '2026-12-11T10:00:00Z',
      product: { productId: 101, productName: 'Wireless Mouse', price: 599 }
    },
    {
      inventoryId: 2,
      productId: 102,
      availableStock: 3,
      reorderLevel: 5,
      lastUpdated: '2026-12-11T10:00:00Z',
      product: { productId: 102, productName: 'Mechanical Keyboard', price: 2499 }
    },
    {
      inventoryId: 3,
      productId: 103,
      availableStock: 0,
      reorderLevel: 5,
      lastUpdated: '2026-12-11T10:00:00Z',
      product: { productId: 103, productName: 'USB-C Hub', price: 1299 }
    }
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminInventory],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AdminInventory);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('shows loading state initially, loads records, calculates summary, and renders statuses', () => {
    expect(component.isLoading()).toBe(true);
    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent)
      .toContain('Loading inventory data');

    httpMock.expectOne(inventoryUrl).flush(mockInventory);
    fixture.detectChanges();

    expect(component.isLoading()).toBe(false);
    expect(component.totalItems()).toBe(3);
    expect(component.totalAvailableStock()).toBe(23);
    expect(component.lowStockCount()).toBe(1);
    expect(component.outOfStockCount()).toBe(1);

    expect(component.getStockStatus(mockInventory[0])).toBe('In Stock');
    expect(component.getStockStatus(mockInventory[1])).toBe('Low Stock');
    expect(component.getStockStatus(mockInventory[2])).toBe('Out of Stock');

    const rows = fixture.nativeElement.querySelectorAll('tbody tr');
    expect(rows.length).toBe(3);
    expect(fixture.nativeElement.textContent).toContain('Wireless Mouse');
    expect(fixture.nativeElement.textContent).toContain('Mechanical Keyboard');
    expect(fixture.nativeElement.textContent).toContain('USB-C Hub');
  });

  it('filters inventory items accurately', () => {
    httpMock.expectOne(inventoryUrl).flush(mockInventory);
    fixture.detectChanges();

    component.setFilter('in-stock');
    expect(component.filteredInventory().length).toBe(1);
    expect(component.filteredInventory()[0].productId).toBe(101);

    component.setFilter('low-stock');
    expect(component.filteredInventory().length).toBe(1);
    expect(component.filteredInventory()[0].productId).toBe(102);

    component.setFilter('out-of-stock');
    expect(component.filteredInventory().length).toBe(1);
    expect(component.filteredInventory()[0].productId).toBe(103);

    component.setFilter('all');
    expect(component.filteredInventory().length).toBe(3);
  });

  it('displays empty state when inventory is empty', () => {
    httpMock.expectOne(inventoryUrl).flush([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No inventory records available');
  });

  it('displays API error state and supports retry', () => {
    httpMock.expectOne(inventoryUrl).flush('Server error', {
      status: 500,
      statusText: 'Internal Server Error'
    });
    fixture.detectChanges();

    expect(component.isLoading()).toBe(false);
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('Unable to load inventory data');

    fixture.nativeElement.querySelector('.inventory-error button').click();
    fixture.detectChanges();

    expect(component.isLoading()).toBe(true);
    httpMock.expectOne(inventoryUrl).flush(mockInventory);
    fixture.detectChanges();

    expect(component.isLoading()).toBe(false);
    expect(component.totalItems()).toBe(3);
  });

  it('rejects zero, negative, and invalid restock quantities without calling API', () => {
    httpMock.expectOne(inventoryUrl).flush(mockInventory);
    fixture.detectChanges();

    component.setRestockQuantity(102, 0);
    component.restock(mockInventory[1]);
    expect(component.restockErrorMessage()).toContain('positive whole number');

    component.setRestockQuantity(102, -5);
    component.restock(mockInventory[1]);
    expect(component.restockErrorMessage()).toContain('positive whole number');

    component.setRestockQuantity(102, 2.5);
    component.restock(mockInventory[1]);
    expect(component.restockErrorMessage()).toContain('positive whole number');

    httpMock.expectNone(`${inventoryUrl}/adjust/102`);
  });

  it('prevents duplicate restock submissions while loading and refreshes on success', () => {
    httpMock.expectOne(inventoryUrl).flush(mockInventory);
    fixture.detectChanges();

    component.setRestockQuantity(102, 10);
    component.restock(mockInventory[1]);
    expect(component.restockingProductId()).toBe(102);

    // Duplicate click while first request is in-flight must be ignored
    component.restock(mockInventory[1]);

    const adjustReq = httpMock.expectOne(
      r => r.url === `${inventoryUrl}/adjust/102` && r.params.get('quantity') === '10'
    );
    adjustReq.flush('Stock adjusted successfully.');

    const updated = [
      mockInventory[0],
      { ...mockInventory[1], availableStock: 13 },
      mockInventory[2]
    ];
    httpMock.expectOne(inventoryUrl).flush(updated);
    fixture.detectChanges();

    expect(component.restockingProductId()).toBeNull();
    expect(component.restockSuccessMessage()).toContain('Added 10 unit(s)');
    expect(component.inventoryItems()[1].availableStock).toBe(13);
  });

  it('displays an error message when restock fails', () => {
    httpMock.expectOne(inventoryUrl).flush(mockInventory);
    fixture.detectChanges();

    component.setRestockQuantity(103, 5);
    component.restock(mockInventory[2]);

    const adjustReq = httpMock.expectOne(
      r => r.url === `${inventoryUrl}/adjust/103` && r.params.get('quantity') === '5'
    );
    adjustReq.flush('Bad Request', { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();

    expect(component.restockingProductId()).toBeNull();
    expect(component.restockErrorMessage()).toContain('Invalid restock quantity');
  });
});
