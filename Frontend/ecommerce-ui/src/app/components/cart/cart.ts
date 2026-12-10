
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CartService, Cart, CartItem } from '../../services/cart';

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

    this.cartService.getCart().subscribe({
      next: (response: Cart) => {
        this.cart = response;
        this.isLoading = false;

        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error loading cart:', error);

        this.errorMessage = 'Unable to load your cart. Please try again.';
        this.isLoading = false;

        this.cdr.markForCheck();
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
    this.cartService.updateCartItem(item.cartItemId, { quantity })
      .subscribe({
        next: (response: Cart) => {
          this.cart = response;
        },
        error: (error) => {
          console.error('Error updating quantity:', error);
          alert(error.error?.message || 'Unable to update quantity.');
        }
      });
  }

  // Remove cart item
  removeItem(cartItemId: number): void {
    this.cartService.removeCartItem(cartItemId)
      .subscribe({
        next: (response: Cart) => {
          this.cart = response;
        },
        error: (error) => {
          console.error('Error removing item:', error);
          alert(error.error?.message || 'Unable to remove product.');
        }
      });
  }
}
