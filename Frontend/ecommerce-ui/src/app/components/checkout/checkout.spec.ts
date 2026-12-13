import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { CartService } from '../../services/cart';
import { Checkout } from './checkout';

describe('Checkout', () => {
  let component: Checkout;
  let fixture: ComponentFixture<Checkout>;
  let httpMock: HttpTestingController;
  let cartService: CartService;
  let router: Router;

  const orderUrl = 'http://localhost:5126/api/Order';

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Checkout],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    cartService = TestBed.inject(CartService);
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(Checkout);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('validates shipping address length before submitting', () => {
    component.shippingAddress = 'Short';
    component.placeOrder();

    expect(component.errorMessage).toContain('at least 10 characters');
    httpMock.expectNone(orderUrl);
  });

  it('places order, resets cart count, and navigates to /orders', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    cartService.updateCartCount(3);

    component.shippingAddress = '123 Anna Nagar, Chennai 600040';
    component.placeOrder();
    expect(component.isLoading).toBe(true);

    // Duplicate click while loading is ignored
    component.placeOrder();

    const req = httpMock.expectOne(orderUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      shippingAddress: '123 Anna Nagar, Chennai 600040',
      paymentMethod: 'CashOnDelivery'
    });
    req.flush({ orderId: 12 });

    expect(component.isLoading).toBe(false);
    expect(cartService['cartCountSubject'].value).toBe(0);
    expect(navigateSpy).toHaveBeenCalledWith(['/orders']);
  });

  it('displays friendly error message when order creation fails', () => {
    component.shippingAddress = '123 Anna Nagar, Chennai 600040';
    component.placeOrder();

    httpMock.expectOne(orderUrl).flush(
      { message: 'Insufficient stock for Wireless Mouse.' },
      { status: 400, statusText: 'Bad Request' }
    );

    expect(component.isLoading).toBe(false);
    expect(component.errorMessage).toBe('Insufficient stock for Wireless Mouse.');
  });

  it('rejects whitespace-only shipping addresses and handles empty-cart backend errors', () => {
    component.shippingAddress = '            ';
    component.placeOrder();

    expect(component.errorMessage).toBe('Please enter your shipping address.');
    httpMock.expectNone(orderUrl);

    component.shippingAddress = '123 Anna Nagar, Chennai 600040';
    component.placeOrder();

    httpMock.expectOne(orderUrl).flush(
      { message: 'Your cart is empty.' },
      { status: 400, statusText: 'Bad Request' }
    );

    expect(component.isLoading).toBe(false);
    expect(component.errorMessage).toBe('Your cart is empty.');
  });
});
