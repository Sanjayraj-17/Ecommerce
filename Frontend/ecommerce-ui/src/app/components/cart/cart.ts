
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { CartService, Cart, CartItem } from '../../services/cart';
import { getFriendlyErrorMessage } from '../../utils/http-error';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './cart.html',
  styleUrl: './cart.scss',
})
export class CartComponent implements OnInit {

  cart: Cart | null = null;
  isLoading = false;
  isUpdating = false;
  errorMessage = '';

  constructor(
    private cartService: CartService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void {
    this.loadCart();
  }

  loadCart(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.cartService.getCart().pipe(
      finalize(() => {
        this.isLoading = false;
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: (response: Cart) => {
        this.cart = response;
      },
      error: (error) => {
        this.errorMessage = getFriendlyErrorMessage(
          error,
          'Unable to load your cart. Please try again.'
        );
      }
    });
  }

  // Increase quantity
  increaseQuantity(item: CartItem): void {
    this.updateQuantity(item, item.quantity + 1);
  }

  // Decrease quantity
  decreaseQuantity(item: CartItem): void {
    if (item.quantity > 1) {
      this.updateQuantity(item, item.quantity - 1);
    }
  }

  // Update quantity
  updateQuantity(item: CartItem, quantity: number): void {
    if (this.isUpdating) {
      return;
    }

    this.isUpdating = true;
    this.errorMessage = '';

    this.cartService.updateCartItem(item.cartItemId, { quantity }).pipe(
      finalize(() => {
        this.isUpdating = false;
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: (response: Cart) => {
        this.cart = response;
      },
      error: (error) => {
        this.errorMessage = getFriendlyErrorMessage(
          error,
          'Unable to update quantity.'
        );
      }
    });
  }

  // Remove cart item
  removeItem(cartItemId: number): void {
    if (this.isUpdating) {
      return;
    }

    this.isUpdating = true;
    this.errorMessage = '';

    this.cartService.removeCartItem(cartItemId).pipe(
      finalize(() => {
        this.isUpdating = false;
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: (response: Cart) => {
        this.cart = response;
      },
      error: (error) => {
        this.errorMessage = getFriendlyErrorMessage(
          error,
          'Unable to remove product.'
        );
      }
    });
  }
}
