import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { Order, OrderService } from './order';

describe('OrderService', () => {
  let service: OrderService;
  let httpMock: HttpTestingController;
  const apiUrl = 'http://localhost:5126/api/Order';

  const sampleOrder: Order = {
    orderId: 10,
    orderDate: '2026-12-12T10:00:00Z',
    totalAmount: 1198,
    orderStatus: 'Pending',
    shippingAddress: '123 Anna Nagar, Chennai',
    paymentMethod: 'CashOnDelivery',
    paymentStatus: 'Pending',
    items: [
      {
        orderItemId: 1,
        productId: 1,
        productName: 'Wireless Mouse',
        unitPrice: 599,
        quantity: 2,
        subtotal: 1198
      }
    ]
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });

    service = TestBed.inject(OrderService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('creates an order via POST', () => {
    const payload = {
      shippingAddress: '123 Anna Nagar, Chennai',
      paymentMethod: 'CashOnDelivery'
    };

    service.createOrder(payload).subscribe(res => expect(res).toEqual(sampleOrder));
    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush(sampleOrder);
  });

  it('gets customer orders and order by ID', () => {
    service.getMyOrders().subscribe(res => expect(res).toEqual([sampleOrder]));
    const listReq = httpMock.expectOne(apiUrl);
    expect(listReq.request.method).toBe('GET');
    listReq.flush([sampleOrder]);

    service.getOrderById(10).subscribe(res => expect(res).toEqual(sampleOrder));
    const detailReq = httpMock.expectOne(`${apiUrl}/10`);
    expect(detailReq.request.method).toBe('GET');
    detailReq.flush(sampleOrder);
  });
});
