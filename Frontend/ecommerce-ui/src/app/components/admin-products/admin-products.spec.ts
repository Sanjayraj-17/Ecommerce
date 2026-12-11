import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { Category } from '../../services/category';
import { Product } from '../../services/product';
import { AdminProducts } from './admin-products';

describe('AdminProducts', () => {
  let component: AdminProducts;
  let fixture: ComponentFixture<AdminProducts>;
  let httpMock: HttpTestingController;

  const productsUrl = 'http://localhost:5126/api/Products';
  const categoriesUrl = 'http://localhost:5126/api/Categories';

  const mockCategories: Category[] = [
    { categoryId: 1, categoryName: 'Electronics' },
    { categoryId: 2, categoryName: 'Accessories' }
  ];

  const mockProducts: Product[] = [
    {
      productId: 10,
      productName: 'Wireless Mouse',
      description: 'Ergonomic mouse',
      price: 599,
      stockQuantity: 25,
      categoryId: 1,
      category: { categoryId: 1, categoryName: 'Electronics' },
      inventory: {
        inventoryId: 1,
        productId: 10,
        availableStock: 22,
        reorderLevel: 5,
        lastUpdated: '2026-12-11T10:00:00Z'
      },
      imageUrl: 'https://example.com/mouse.jpg',
      isActive: true
    },
    {
      productId: 11,
      productName: 'USB Cable',
      description: 'Braided cable',
      price: 299,
      stockQuantity: 10,
      categoryId: 2,
      category: { categoryId: 2, categoryName: 'Accessories' },
      inventory: {
        inventoryId: 2,
        productId: 11,
        availableStock: 10,
        reorderLevel: 5,
        lastUpdated: '2026-12-11T10:00:00Z'
      },
      isActive: false
    }
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminProducts],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AdminProducts);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  function flushInitialLoads(products = mockProducts, categories = mockCategories) {
    httpMock.expectOne(productsUrl).flush(products);
    httpMock.expectOne(categoriesUrl).flush(categories);
    fixture.detectChanges();
  }

  it('loads products and category dropdown options on init', () => {
    expect(component.isLoading()).toBe(true);
    flushInitialLoads();

    expect(component.isLoading()).toBe(false);
    expect(component.products().length).toBe(2);
    expect(component.categories().length).toBe(2);

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Wireless Mouse');
    expect(text).toContain('Electronics');
    expect(text).toContain('22');
    expect(text).toContain('Active');
    expect(text).toContain('Inactive');

    const options = fixture.nativeElement.querySelectorAll('#categoryId option');
    expect(options.length).toBe(3);
  });

  it('validates add product form and rejects invalid inputs without calling API', () => {
    flushInitialLoads();

    component.productForm.setValue({
      productName: '',
      description: 'Test',
      price: 0,
      stockQuantity: -2,
      categoryId: null,
      imageUrl: '',
      isActive: true
    });

    component.onSubmit();

    expect(component.formErrorMessage()).toContain('validation errors');
    httpMock.expectNone(productsUrl);
  });

  it('adds a new product and refreshes the product list', () => {
    flushInitialLoads([]);

    component.productForm.setValue({
      productName: 'Gaming Headset',
      description: 'Surround sound',
      price: 1999,
      stockQuantity: 15,
      categoryId: 1,
      imageUrl: 'https://example.com/headset.jpg',
      isActive: true
    });

    component.onSubmit();

    const postReq = httpMock.expectOne(productsUrl);
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body).toEqual({
      productName: 'Gaming Headset',
      description: 'Surround sound',
      price: 1999,
      stockQuantity: 15,
      categoryId: 1,
      imageUrl: 'https://example.com/headset.jpg',
      isActive: true
    });
    postReq.flush('Product created successfully.');

    httpMock.expectOne(productsUrl).flush(mockProducts);
    fixture.detectChanges();

    expect(component.successMessage()).toContain('added successfully');
  });

  it('loads existing product into form on edit and preserves current inventory stock', () => {
    flushInitialLoads();

    component.editProduct(mockProducts[0]);
    expect(component.editingProductId()).toBe(10);
    expect(component.productForm.value.stockQuantity).toBe(22);

    component.productForm.patchValue({ price: 649 });
    component.onSubmit();

    const putReq = httpMock.expectOne(`${productsUrl}/10`);
    expect(putReq.request.method).toBe('PUT');
    expect(putReq.request.body.stockQuantity).toBe(22);
    expect(putReq.request.body.price).toBe(649);
    putReq.flush('Product updated successfully.');

    httpMock.expectOne(productsUrl).flush(mockProducts);
    fixture.detectChanges();

    expect(component.editingProductId()).toBeNull();
    expect(component.successMessage()).toContain('updated successfully');
  });

  it('toggles product active status without resetting stock', () => {
    flushInitialLoads();

    component.toggleActiveStatus(mockProducts[0]);

    const putReq = httpMock.expectOne(`${productsUrl}/10`);
    expect(putReq.request.method).toBe('PUT');
    expect(putReq.request.body.isActive).toBe(false);
    expect(putReq.request.body.stockQuantity).toBe(22);
    putReq.flush('Product updated successfully.');

    httpMock.expectOne(productsUrl).flush(mockProducts);
    fixture.detectChanges();

    expect(component.successMessage()).toContain('deactivated');
  });

  it('confirms before deleting and handles referenced-product 409 conflict gracefully', () => {
    flushInitialLoads();
    const confirmSpy = vi.spyOn(window, 'confirm');

    confirmSpy.mockReturnValueOnce(false);
    component.deleteProduct(mockProducts[0]);
    httpMock.expectNone(`${productsUrl}/10`);

    confirmSpy.mockReturnValueOnce(true);
    component.deleteProduct(mockProducts[0]);

    const deleteReq = httpMock.expectOne(`${productsUrl}/10`);
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush(
      'Cannot delete product because it is referenced by existing orders or cart items.',
      { status: 409, statusText: 'Conflict' }
    );
    fixture.detectChanges();

    expect(component.errorMessage()).toContain('referenced by existing orders or cart items');
    confirmSpy.mockRestore();
  });

  it('displays product thumbnail image and falls back cleanly on missing or broken image URL', () => {
    flushInitialLoads();

    const thumbs = fixture.nativeElement.querySelectorAll('img.product-thumb') as NodeListOf<HTMLImageElement>;
    expect(thumbs.length).toBe(1);
    expect(thumbs[0].getAttribute('src')).toBe('https://example.com/mouse.jpg');
    expect(fixture.nativeElement.querySelectorAll('.thumb-placeholder').length).toBe(1);

    thumbs[0].dispatchEvent(new Event('error'));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('img.product-thumb').length).toBe(0);
    expect(fixture.nativeElement.querySelectorAll('.thumb-placeholder').length).toBe(2);
  });
});
