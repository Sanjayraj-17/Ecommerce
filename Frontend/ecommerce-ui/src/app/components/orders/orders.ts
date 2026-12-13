
import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { OrderService, Order } from '../../services/order';
import { getFriendlyErrorMessage } from '../../utils/http-error';

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './orders.html',
  styleUrl: './orders.scss',
})
export class Orders implements OnInit {
  private readonly router = inject(Router, { optional: true });

  orders: Order[] = [];
  isLoading = false;
  errorMessage = '';

  constructor(
    private orderService: OrderService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void {
    this.loadOrders();
  }

  browseProducts(): void {
    this.router?.navigate(['/products']);
  }

  loadOrders(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.orderService.getMyOrders().pipe(
      finalize(() => {
        this.isLoading = false;
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: (response: Order[]) => {
        this.orders = response;
      },
      error: (error) => {
        this.errorMessage = getFriendlyErrorMessage(
          error,
          'Unable to load your orders. Please try again.'
        );
      }
    });
  }
}
