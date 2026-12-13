import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Orders } from './orders';

describe('Orders', () => {
  let component: Orders;
  let fixture: ComponentFixture<Orders>;
  let httpMock: HttpTestingController;
  const orderUrl = 'http://localhost:5126/api/Order';

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Orders],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Orders);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('shows loading state and renders customer orders', () => {
    expect(component.isLoading).toBe(true);
    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent)
      .toContain('Loading your orders');

    httpMock.expectOne(orderUrl).flush([
      {
        orderId: 7,
        orderDate: '2026-12-12T10:00:00Z',
        totalAmount: 599,
        orderStatus: 'Pending',
        shippingAddress: '123 Main Street, Chennai',
        paymentMethod: 'CashOnDelivery',
        paymentStatus: 'Pending',
        items: [
          {
            orderItemId: 1,
            productId: 1,
            productName: 'Wireless Mouse',
            unitPrice: 599,
            quantity: 1,
            subtotal: 599
          }
        ]
      }
    ]);
    fixture.detectChanges();

    expect(component.isLoading).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Order #7');
    expect(fixture.nativeElement.textContent).toContain('Wireless Mouse');
  });

  it('shows empty state when customer has no orders', () => {
    httpMock.expectOne(orderUrl).flush([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No orders yet!');
  });

  it('shows error state and retries loading orders', () => {
    httpMock.expectOne(orderUrl).flush('Server error', {
      status: 500,
      statusText: 'Internal Server Error'
    });
    fixture.detectChanges();

    expect(component.isLoading).toBe(false);
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('server error');

    fixture.nativeElement.querySelector('[role="alert"] button').click();
    fixture.detectChanges();
    expect(component.isLoading).toBe(true);

    httpMock.expectOne(orderUrl).flush([]);
    fixture.detectChanges();
    expect(component.isLoading).toBe(false);
    expect(component.errorMessage).toBe('');
  });
});
