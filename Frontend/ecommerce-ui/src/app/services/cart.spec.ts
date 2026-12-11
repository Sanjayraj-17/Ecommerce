
import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { authInterceptor } from '../interceptors/auth.interceptor';
import { CartService } from './cart';

describe('CartService', () => {
  let service: CartService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(CartService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should initialize cart count to zero', () => {
    expect(service['cartCountSubject'].value).toBe(0);
  });

  it('should update cart count', () => {
    service.updateCartCount(3);

    expect(service['cartCountSubject'].value).toBe(3);
  });

  it('should reset cart count to zero', () => {
    service.updateCartCount(5);
    service.resetCartCount();

    expect(service['cartCountSubject'].value).toBe(0);
  });

  it('loads cart with Bearer token and updates cart count', () => {
    localStorage.setItem('authToken', 'cart-jwt-token');
    let latestCount = 0;
    service.cartCount$.subscribe(count => {
      latestCount = count;
    });

    service.getCart().subscribe(cart => {
      expect(cart.totalItems).toBe(4);
    });

    const req = httpMock.expectOne('http://localhost:5126/api/Cart');
    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('Authorization')).toBe('Bearer cart-jwt-token');

    req.flush({
      cartId: 1,
      userId: 1,
      items: [],
      totalAmount: 1200,
      totalItems: 4
    });

    expect(latestCount).toBe(4);
  });

  it('propagates 401 errors safely when fetching cart fails', () => {
    localStorage.setItem('authToken', 'expired-token');
    let status: number | undefined;

    service.getCart().subscribe({
      error: err => {
        status = err.status;
      }
    });

    const req = httpMock.expectOne('http://localhost:5126/api/Cart');
    req.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(status).toBe(401);
  });
});

