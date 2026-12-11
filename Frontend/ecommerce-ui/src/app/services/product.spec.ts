import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ProductService } from './product';

describe('ProductService', () => {
  let service: ProductService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ProductService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTestingController.verify());

  it('should request products from the configured API URL', () => {
    service.getProducts().subscribe();
    const request = httpTestingController.expectOne('http://localhost:5126/api/Products');
    expect(request.request.method).toBe('GET');
    request.flush([]);
  });

  it('should request product by ID', () => {
    service.getProductById(5).subscribe();
    const request = httpTestingController.expectOne('http://localhost:5126/api/Products/5');
    expect(request.request.method).toBe('GET');
    request.flush({});
  });

  it('should create a product via POST', () => {
    const newProduct = {
      productName: 'USB-C Hub',
      description: 'Multiport adapter',
      price: 1299,
      stockQuantity: 15,
      categoryId: 2,
      isActive: true
    };

    service.addProduct(newProduct).subscribe(response => {
      expect(response).toBe('Product created successfully.');
    });

    const request = httpTestingController.expectOne('http://localhost:5126/api/Products');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(newProduct);
    expect(request.request.responseType).toBe('text');
    request.flush('Product created successfully.');
  });

  it('should update a product via PUT', () => {
    const updatedProduct = {
      productName: 'USB-C Hub Pro',
      description: 'Updated adapter',
      price: 1499,
      stockQuantity: 15,
      categoryId: 2,
      isActive: false
    };

    service.updateProduct(5, updatedProduct).subscribe(response => {
      expect(response).toBe('Product updated successfully.');
    });

    const request = httpTestingController.expectOne('http://localhost:5126/api/Products/5');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(updatedProduct);
    expect(request.request.responseType).toBe('text');
    request.flush('Product updated successfully.');
  });

  it('should delete a product via DELETE', () => {
    service.deleteProduct(5).subscribe(response => {
      expect(response).toBe('Product deleted successfully.');
    });

    const request = httpTestingController.expectOne('http://localhost:5126/api/Products/5');
    expect(request.request.method).toBe('DELETE');
    expect(request.request.responseType).toBe('text');
    request.flush('Product deleted successfully.');
  });
});
