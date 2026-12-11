import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { Inventory, InventoryService } from './inventory';

describe('InventoryService', () => {
  let service: InventoryService;
  let httpMock: HttpTestingController;
  const apiUrl = 'http://localhost:5126/api/Inventory';

  const sampleItem: Inventory = {
    inventoryId: 1,
    productId: 10,
    availableStock: 12,
    reorderLevel: 5,
    lastUpdated: '2026-12-11T10:00:00Z',
    product: {
      productId: 10,
      productName: 'Wireless Mouse',
      price: 599
    }
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(InventoryService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('gets all inventory items', () => {
    service.getInventory().subscribe(items => {
      expect(items).toEqual([sampleItem]);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('GET');
    req.flush([sampleItem]);
  });

  it('gets inventory by ID', () => {
    service.getInventoryById(1).subscribe(item => {
      expect(item).toEqual(sampleItem);
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);
    expect(req.request.method).toBe('GET');
    req.flush(sampleItem);
  });

  it('gets inventory by product ID', () => {
    service.getInventoryByProductId(10).subscribe(item => {
      expect(item).toEqual(sampleItem);
    });

    const req = httpMock.expectOne(`${apiUrl}/product/10`);
    expect(req.request.method).toBe('GET');
    req.flush(sampleItem);
  });

  it('adjusts stock with productId and quantity query param', () => {
    service.adjustStock(10, 15).subscribe(response => {
      expect(response).toBe('Stock adjusted successfully.');
    });

    const req = httpMock.expectOne(
      r => r.url === `${apiUrl}/adjust/10` && r.params.get('quantity') === '15'
    );
    expect(req.request.method).toBe('POST');
    expect(req.request.responseType).toBe('text');
    req.flush('Stock adjusted successfully.');
  });

  it('gets low-stock products', () => {
    service.getLowStock().subscribe(items => {
      expect(items).toEqual([sampleItem]);
    });

    const req = httpMock.expectOne(`${apiUrl}/low-stock`);
    expect(req.request.method).toBe('GET');
    req.flush([sampleItem]);
  });

  it('gets out-of-stock products', () => {
    service.getOutOfStock().subscribe(items => {
      expect(items).toEqual([]);
    });

    const req = httpMock.expectOne(`${apiUrl}/out-of-stock`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });
});
