
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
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
    inventory: {
      inventoryId: 1,
      productId: 1,
      availableStock: 25,
      reorderLevel: 5,
      lastUpdated: '2026-12-11T10:00:00Z'
    },
    imageUrl: 'https://example.com/mouse.jpg',
    isActive: true,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Products],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ],
    }).compileComponents();

    httpTestingController = TestBed.inject(HttpTestingController);

    fixture = TestBed.createComponent(Products);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  // Test 1: Successful API response
  it('should show products and stop loading after a successful response', () => {
    const request = httpTestingController.expectOne(apiUrl);

    expect(component.loading()).toBe(true);

    request.flush([product]);
    fixture.detectChanges();

    expect(component.loading()).toBe(false);

    expect(
      fixture.nativeElement.querySelector('h3')?.textContent
    ).toContain('Wireless Mouse');
  });

  // Test 2: Empty API response
  it('should show an empty state when the API returns no products', () => {
    httpTestingController.expectOne(apiUrl).flush([]);

    fixture.detectChanges();

    expect(component.loading()).toBe(false);

    expect(
      fixture.nativeElement.textContent
    ).toContain('No Products Available');
  });

  // Test 3: API error and retry
  it('should show an error, stop loading, and retry after a failed request', () => {
    httpTestingController.expectOne(apiUrl).flush('Server error', {
      status: 500,
      statusText: 'Internal Server Error',
    });

    fixture.detectChanges();

    expect(component.loading()).toBe(false);

    expect(
      fixture.nativeElement.querySelector('[role="alert"]')?.textContent
    ).toContain('HTTP 500');

    // Click the Retry button
    fixture.nativeElement.querySelector('button').click();

    fixture.detectChanges();

    expect(component.loading()).toBe(true);

    // Return successful response after retry
    httpTestingController.expectOne(apiUrl).flush([product]);

    fixture.detectChanges();

    expect(component.loading()).toBe(false);

    expect(
      fixture.nativeElement.querySelector('h3')?.textContent
    ).toContain('Wireless Mouse');
  });

  // Test 4: Exclude inactive products from customer storefront
  it('should display only active products on the customer products page', () => {
    const inactiveProduct: Product = {
      ...product,
      productId: 2,
      productName: 'Hidden Draft Item',
      isActive: false
    };

    httpTestingController.expectOne(apiUrl).flush([product, inactiveProduct]);
    fixture.detectChanges();

    expect(component.products().length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('Wireless Mouse');
    expect(fixture.nativeElement.textContent).not.toContain('Hidden Draft Item');
  });

  // Test 5: Dynamic image rendering and fallback on empty or broken image URL
  it('should render product image from imageUrl and fall back cleanly when missing or broken', () => {
    const noImageProduct: Product = {
      ...product,
      productId: 2,
      productName: 'Keyboard',
      imageUrl: ''
    };

    httpTestingController.expectOne(apiUrl).flush([product, noImageProduct]);
    fixture.detectChanges();

    const imgs = fixture.nativeElement.querySelectorAll('img.product-photo') as NodeListOf<HTMLImageElement>;
    expect(imgs.length).toBe(1);
    expect(imgs[0].getAttribute('src')).toBe('https://example.com/mouse.jpg');
    expect(imgs[0].getAttribute('alt')).toBe('Wireless Mouse');

    // Second card has no imageUrl, so fallback icon renders
    const fallbacks = fixture.nativeElement.querySelectorAll('.product-icon');
    expect(fallbacks.length).toBe(1);

    // Simulate broken image error on first card
    imgs[0].dispatchEvent(new Event('error'));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('img.product-photo').length).toBe(0);
    expect(fixture.nativeElement.querySelectorAll('.product-icon').length).toBe(2);
  });

  // Test 6: Reloading products after editing imageUrl renders the updated image
  it('should clear failed image state and show updated imageUrl after reload', () => {
    httpTestingController.expectOne(apiUrl).flush([product]);
    fixture.detectChanges();

    const img = fixture.nativeElement.querySelector('img.product-photo') as HTMLImageElement;
    img.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('img.product-photo')).toBeNull();

    component.loadProducts();
    httpTestingController.expectOne(apiUrl).flush([
      { ...product, imageUrl: 'https://example.com/mouse-v2.jpg' }
    ]);
    fixture.detectChanges();

    const updatedImg = fixture.nativeElement.querySelector('img.product-photo') as HTMLImageElement;
    expect(updatedImg).toBeTruthy();
    expect(updatedImg.getAttribute('src')).toBe('https://example.com/mouse-v2.jpg');
  });

  // Test 7: Search filtering and Add to Cart feedback
  it('should filter products by searchQuery and handle Add to Cart safely', () => {
    const secondProduct: Product = {
      ...product,
      productId: 2,
      productName: 'Mechanical Keyboard',
      description: 'Tactile keyboard'
    };

    httpTestingController.expectOne(apiUrl).flush([product, secondProduct]);
    fixture.detectChanges();

    component.searchQuery.set('keyboard');
    fixture.detectChanges();
    expect(component.products().length).toBe(1);
    expect(component.products()[0].productName).toBe('Mechanical Keyboard');

    component.addToCart(secondProduct);
    expect(component.addingProductId()).toBe(2);

    const addReq = httpTestingController.expectOne('http://localhost:5126/api/Cart/items');
    expect(addReq.request.method).toBe('POST');
    addReq.flush({ cartId: 1, userId: 1, items: [], totalAmount: 599, totalItems: 1 });
    fixture.detectChanges();

    expect(component.addingProductId()).toBeNull();
    expect(component.actionMessage()).toContain('Mechanical Keyboard added to cart');
  });

  // Test 8: Category filtering, unsafe URL fallback, and addToCart error handling
  it('filters by categoryId, rejects unsafe image URLs, and handles addToCart errors', () => {
    const fashionProduct: Product = {
      ...product,
      productId: 3,
      productName: 'Denim Jeans',
      categoryId: 3,
      category: { categoryId: 3, categoryName: 'Fashion' },
      imageUrl: 'javascript:alert(1)'
    };

    httpTestingController.expectOne(apiUrl).flush([
      { ...product, categoryId: 2, category: { categoryId: 2, categoryName: 'Electronics' } },
      fashionProduct
    ]);
    fixture.detectChanges();

    component.selectedCategoryId.set(3);
    component.selectedCategoryName.set('Fashion');
    fixture.detectChanges();

    expect(component.products().length).toBe(1);
    expect(component.products()[0].productName).toBe('Denim Jeans');
    expect(fixture.nativeElement.querySelectorAll('img.product-photo').length).toBe(0);
    expect(fixture.nativeElement.querySelectorAll('.product-icon').length).toBe(1);

    component.addToCart(fashionProduct);
    const addReq = httpTestingController.expectOne('http://localhost:5126/api/Cart/items');
    addReq.flush({ message: 'Insufficient product stock.' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();

    expect(component.addingProductId()).toBeNull();
    expect(component.actionError()).toBe('Insufficient product stock.');
  });
});
