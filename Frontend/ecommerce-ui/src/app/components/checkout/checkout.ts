
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { OrderService, CreateOrderRequest } from '../../services/order';
import { CartService } from '../../services/cart';
import { getFriendlyErrorMessage } from '../../utils/http-error';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './checkout.html',
  styleUrl: './checkout.scss',
})
export class Checkout {

  shippingAddress = '';
  paymentMethod = 'CashOnDelivery';

  isLoading = false;
  errorMessage = '';

  constructor(
    private orderService: OrderService,
    private cartService: CartService,
    private router: Router
  ) { }

  placeOrder(): void {
    if (this.isLoading) {
      return;
    }

    if (!this.shippingAddress.trim()) {
      this.errorMessage = 'Please enter your shipping address.';
      return;
    }

    if (this.shippingAddress.trim().length < 10) {
      this.errorMessage = 'Shipping address must contain at least 10 characters.';
      return;
    }

    const orderData: CreateOrderRequest = {
      shippingAddress: this.shippingAddress.trim(),
      paymentMethod: this.paymentMethod
    };

    this.isLoading = true;
    this.errorMessage = '';

    this.orderService.createOrder(orderData).pipe(
      finalize(() => {
        this.isLoading = false;
      })
    ).subscribe({
      next: () => {
        // Reset the cart counter in the header
        this.cartService.resetCartCount();
        this.router.navigate(['/orders']);
      },
      error: (error) => {
        this.errorMessage = getFriendlyErrorMessage(
          error,
          'Unable to place your order. Please try again.'
        );
      }
    });
  }
}
