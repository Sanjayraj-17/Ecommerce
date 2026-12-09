
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { CartComponent } from './cart';
import { CartService } from '../../services/cart';

describe('CartComponent', () => {
  let component: CartComponent;
  let fixture: ComponentFixture<CartComponent>;

  const mockCartService = {
    getCart: () => of({
      cartId: 0,
      userId: 1,
      items: [],
      totalAmount: 0,
      totalItems: 0
    }),
    addToCart: () => of({}),
    updateCartItem: () => of({}),
    removeCartItem: () => of({})
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CartComponent],
      providers: [
        {
          provide: CartService,
          useValue: mockCartService
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(CartComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
