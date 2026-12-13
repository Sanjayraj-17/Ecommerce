
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, tap } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';

export interface CartItem {
  cartItemId: number;
  productId: number;
  productName: string;
  price: number;
  quantity: number;
  subtotal: number;
  imageUrl: string | null;
}

export interface Cart {
  cartId: number;
  userId: number;
  items: CartItem[];
  totalAmount: number;
  totalItems: number;
}

export interface AddToCartRequest {
  productId: number;
  quantity: number;
}

export interface UpdateCartItemRequest {
  quantity: number;
}

@Injectable({
  providedIn: 'root'
})
export class CartService {

  private apiUrl = `${API_BASE_URL}/Cart`;

  // Stores the latest cart item count
  private cartCountSubject = new BehaviorSubject<number>(0);

  // Allows components to subscribe to cart count changes
  cartCount$ = this.cartCountSubject.asObservable();

  constructor(private http: HttpClient) { }

  // Get the logged-in user's cart
  getCart(): Observable<Cart> {
    return this.http.get<Cart>(this.apiUrl).pipe(
      tap(cart => this.updateCartCount(cart.totalItems))
    );
  }

  // Add a product to cart
  addToCart(data: AddToCartRequest): Observable<Cart> {
    return this.http.post<Cart>(`${this.apiUrl}/items`, data).pipe(
      tap(cart => this.updateCartCount(cart.totalItems))
    );
  }

  // Update product quantity
  updateCartItem(
    cartItemId: number,
    data: UpdateCartItemRequest
  ): Observable<Cart> {
    return this.http.put<Cart>(
      `${this.apiUrl}/items/${cartItemId}`,
      data
    ).pipe(
      tap(cart => this.updateCartCount(cart.totalItems))
    );
  }

  // Remove product from cart
  removeCartItem(cartItemId: number): Observable<Cart> {
    return this.http.delete<Cart>(
      `${this.apiUrl}/items/${cartItemId}`
    ).pipe(
      tap(cart => this.updateCartCount(cart.totalItems))
    );
  }

  // Update the shared cart count
  updateCartCount(count: number): void {
    this.cartCountSubject.next(count);
  }

  // Reset cart count on logout
  resetCartCount(): void {
    this.cartCountSubject.next(0);
  }
}
