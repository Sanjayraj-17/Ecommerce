
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription, finalize } from 'rxjs';
import { Product, ProductService } from '../../services/product';
import { CartService } from '../../services/cart';
import { getFriendlyErrorMessage } from '../../utils/http-error';

@Component({
  selector: 'app-products',
  standalone: true,
  templateUrl: './products.html',
  styleUrl: './products.scss'
})
export class Products implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly router = inject(Router, { optional: true });
  private querySubscription?: Subscription;

  readonly allProducts = signal<Product[]>([]);
  readonly searchQuery = signal('');
  readonly selectedCategoryId = signal<number | null>(null);
  readonly selectedCategoryName = signal('');
  readonly products = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const categoryId = this.selectedCategoryId();
    const categoryName = this.selectedCategoryName().trim().toLowerCase();
    let list = this.allProducts();

    if (categoryId !== null) {
      list = list.filter(product =>
        product.categoryId === categoryId ||
        product.category?.categoryId === categoryId
      );
    } else if (categoryName) {
      list = list.filter(product =>
        (product.category?.categoryName ?? '').trim().toLowerCase() === categoryName
      );
    }

    if (!query) {
      return list;
    }

    return list.filter(product =>
      product.productName.toLowerCase().includes(query) ||
      (product.description ?? '').toLowerCase().includes(query) ||
      (product.category?.categoryName ?? '').toLowerCase().includes(query)
    );
  });

  readonly loading = signal(false);
  readonly errorMessage = signal('');
  readonly actionMessage = signal('');
  readonly actionError = signal('');
  readonly addingProductId = signal<number | null>(null);
  readonly failedImageIds = signal<Set<number>>(new Set());

  constructor(
    private productService: ProductService,
    private cartService: CartService
  ) { }

  ngOnInit(): void {
    if (this.route?.queryParams) {
      this.querySubscription = this.route.queryParams.subscribe(params => {
        this.searchQuery.set(String(params['q'] ?? ''));
        const rawCategoryId = params['categoryId'];
        const parsedCategoryId =
          rawCategoryId !== undefined && rawCategoryId !== null && rawCategoryId !== ''
            ? Number(rawCategoryId)
            : null;
        this.selectedCategoryId.set(
          parsedCategoryId !== null && Number.isFinite(parsedCategoryId) ? parsedCategoryId : null
        );
        this.selectedCategoryName.set(String(params['category'] ?? ''));
      });
    }

    this.loadProducts();
  }

  loadProducts(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.failedImageIds.set(new Set());

    this.productService.getProducts().pipe(
      finalize(() => this.loading.set(false)),
    ).subscribe({
      next: (data) => this.allProducts.set(data.filter(product => product.isActive)),
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(error.status === 0
          ? 'Unable to reach the products API. Check the API connection and CORS configuration, then retry.'
          : `Unable to load products (HTTP ${error.status}). Please try again.`);
      }
    });

  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.selectedCategoryId.set(null);
    this.selectedCategoryName.set('');
    this.router?.navigate(['/products']);
  }

  hasValidImage(product: Product): boolean {
    const url = product.imageUrl?.trim();
    if (!url) {
      return false;
    }

    const isSafeUrl =
      url.startsWith('https://') ||
      url.startsWith('http://') ||
      url.startsWith('/') ||
      url.startsWith('data:image/');
    if (!isSafeUrl) {
      return false;
    }

    if (product.productId !== undefined && this.failedImageIds().has(product.productId)) {
      return false;
    }

    return true;
  }

  onImageError(product: Product): void {
    if (product.productId === undefined) {
      return;
    }

    this.failedImageIds.update(ids => {
      const next = new Set(ids);
      next.add(product.productId!);
      return next;
    });
  }

  addToCart(product: Product): void {
    if (!product.productId || this.addingProductId() !== null) {
      return;
    }

    this.actionMessage.set('');
    this.actionError.set('');
    this.addingProductId.set(product.productId);

    this.cartService.addToCart({
      productId: product.productId,
      quantity: 1
    }).pipe(
      finalize(() => this.addingProductId.set(null))
    ).subscribe({
      next: () => {
        this.actionMessage.set(`${product.productName} added to cart successfully!`);
      },
      error: (error) => {
        this.actionError.set(getFriendlyErrorMessage(error, 'Unable to add product to cart.'));
      }
    });
  }

  ngOnDestroy(): void {
    this.querySubscription?.unsubscribe();
  }
}
