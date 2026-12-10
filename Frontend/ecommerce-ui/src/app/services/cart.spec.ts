
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { CartService } from './cart';

describe('CartService', () => {
  let service: CartService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient()]
    });

    service = TestBed.inject(CartService);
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
});

