
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CartComponent } from './cart';

describe('CartComponent', () => {
  let component: CartComponent;
  let fixture: ComponentFixture<CartComponent>;
  let httpMock: HttpTestingController;
  const cartUrl = 'http://localhost:5126/api/Cart';

  const sampleCart = {
    cartId: 1,
    userId: 1,
    items: [
      {
        cartItemId: 10,
        productId: 1,
        productName: 'Wireless Mouse',
        price: 599,
        quantity: 2,
        subtotal: 1198,
        imageUrl: null
      }
    ],
    totalAmount: 1198,
    totalItems: 2
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CartComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CartComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads cart items and handles quantity update and item removal', () => {
    expect(component.isLoading).toBe(true);
    httpMock.expectOne(cartUrl).flush(sampleCart);
    fixture.detectChanges();

    expect(component.isLoading).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Wireless Mouse');

    component.increaseQuantity(sampleCart.items[0]);
    const putReq = httpMock.expectOne(`${cartUrl}/items/10`);
    expect(putReq.request.method).toBe('PUT');
    expect(putReq.request.body).toEqual({ quantity: 3 });
    putReq.flush({ ...sampleCart, totalItems: 3, totalAmount: 1797 });
    fixture.detectChanges();
    expect(component.cart?.totalItems).toBe(3);

    component.removeItem(10);
    const delReq = httpMock.expectOne(`${cartUrl}/items/10`);
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush({ cartId: 1, userId: 1, items: [], totalAmount: 0, totalItems: 0 });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Your cart is empty!');
  });

  it('displays friendly error message and supports retry when loading cart fails', () => {
    httpMock.expectOne(cartUrl).flush('Server error', {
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

    httpMock.expectOne(cartUrl).flush(sampleCart);
    fixture.detectChanges();
    expect(component.isLoading).toBe(false);
    expect(component.errorMessage).toBe('');
  });

  it('does not decrement below 1 and surfaces insufficient stock error cleanly', () => {
    const singleItemCart = {
      ...sampleCart,
      items: [{ ...sampleCart.items[0], quantity: 1 }],
      totalItems: 1,
      totalAmount: 599
    };

    httpMock.expectOne(cartUrl).flush(singleItemCart);
    fixture.detectChanges();

    component.decreaseQuantity(singleItemCart.items[0]);
    httpMock.expectNone(`${cartUrl}/items/10`);

    component.increaseQuantity(singleItemCart.items[0]);
    const putReq = httpMock.expectOne(`${cartUrl}/items/10`);
    putReq.flush({ message: 'Insufficient product stock.' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();

    expect(component.isUpdating).toBe(false);
    expect(component.errorMessage).toBe('Insufficient product stock.');
  });
});
