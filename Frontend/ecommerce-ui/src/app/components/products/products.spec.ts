import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Product } from '../../services/product';
import { Products } from './products';

describe('Products', () => {
  let component: Products;
  let fixture: ComponentFixture<Products>;
  let httpTestingController: HttpTestingController;
  const apiUrl = 'http://localhost:5126/api/Products';
  const product: Product = {
    productId: 1,
    productName: 'Wireless Mouse',
    description: 'Bluetooth wireless mouse',
    price: 599,
    stockQuantity: 25,
    imageUrl: 'https://example.com/mouse.jpg',
    isActive: true,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Products],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpTestingController = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Products);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => httpTestingController.verify());

  it('should show products and stop loading after a successful response', () => {
    const request = httpTestingController.expectOne(apiUrl);
    expect(component.loading()).toBe(true);
    request.flush([product]);
    fixture.detectChanges();

    expect(component.loading()).toBe(false);
    expect(fixture.nativeElement.querySelector('h3')?.textContent).toContain('Wireless Mouse');
  });

  it('should show an empty state when the API returns no products', () => {
    httpTestingController.expectOne(apiUrl).flush([]);
    fixture.detectChanges();

    expect(component.loading()).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('No products available.');
  });

  it('should show an error, stop loading, and retry after a failed request', () => {
    httpTestingController.expectOne(apiUrl).flush('Server error', {
      status: 500,
      statusText: 'Internal Server Error',
    });
    fixture.detectChanges();

    expect(component.loading()).toBe(false);
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain('HTTP 500');

    fixture.nativeElement.querySelector('button').click();
    fixture.detectChanges();
    expect(component.loading()).toBe(true);

    httpTestingController.expectOne(apiUrl).flush([product]);
    fixture.detectChanges();
    expect(component.loading()).toBe(false);
    expect(fixture.nativeElement.querySelector('h3')?.textContent).toContain('Wireless Mouse');
  });
});
