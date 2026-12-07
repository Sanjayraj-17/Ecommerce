
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { Product, ProductService } from '../../services/product';

@Component({
  selector: 'app-products',
  standalone: true,
  templateUrl: './products.html',
  styleUrl: './products.scss'
})
export class Products implements OnInit {
  readonly products = signal<Product[]>([]);
  readonly loading = signal(false);
  readonly errorMessage = signal('');

  constructor(private productService: ProductService) { }

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.productService.getProducts().pipe(
      finalize(() => this.loading.set(false)),
    ).subscribe({
      next: (data) => this.products.set(data),
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(error.status === 0
          ? 'Unable to reach the products API. Check the API connection and CORS configuration, then retry.'
          : `Unable to load products (HTTP ${error.status}). Please try again.`);
      }
    });
  }
}
