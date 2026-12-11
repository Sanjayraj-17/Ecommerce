import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, signal } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Category, CategoryService } from '../../services/category';
import { Product, ProductService } from '../../services/product';

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './admin-products.html',
  styleUrl: './admin-products.scss'
})
export class AdminProducts implements OnInit {

  readonly products = signal<Product[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly isLoading = signal(false);
  readonly isCategoriesLoading = signal(false);
  readonly isSubmitting = signal(false);
  readonly togglingProductId = signal<number | null>(null);
  readonly deletingProductId = signal<number | null>(null);
  readonly editingProductId = signal<number | null>(null);

  readonly errorMessage = signal('');
  readonly categoryErrorMessage = signal('');
  readonly successMessage = signal('');
  readonly formErrorMessage = signal('');
  readonly failedImageIds = signal<Set<number>>(new Set());

  productForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private productService: ProductService,
    private categoryService: CategoryService
  ) {
    this.productForm = this.fb.group({
      productName: ['', [Validators.required, Validators.maxLength(150)]],
      description: ['', [Validators.maxLength(500)]],
      price: [null, [Validators.required, Validators.min(0.01)]],
      stockQuantity: [0, [Validators.required, Validators.min(0)]],
      categoryId: [null],
      imageUrl: [''],
      isActive: [true]
    });
  }

  ngOnInit(): void {
    this.loadProducts();
    this.loadCategories();
  }

  loadProducts(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.failedImageIds.set(new Set());

    this.productService.getProducts().pipe(
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      next: (data) => this.products.set(data),
      error: (error: HttpErrorResponse) => {
        this.products.set([]);
        if (error.status === 401 || error.status === 403) {
          this.errorMessage.set('You are not authorized to manage products.');
        } else if (error.status === 0) {
          this.errorMessage.set('Unable to connect to the products service. Please try again.');
        } else {
          this.errorMessage.set('Unable to load products. Please try again.');
        }
      }
    });
  }

  loadCategories(): void {
    this.isCategoriesLoading.set(true);
    this.categoryErrorMessage.set('');

    this.categoryService.getCategories().pipe(
      finalize(() => this.isCategoriesLoading.set(false))
    ).subscribe({
      next: (data) => this.categories.set(data),
      error: () => {
        this.categories.set([]);
        this.categoryErrorMessage.set('Unable to load categories.');
      }
    });
  }

  getAvailableStock(product: Product): number {
    return product.inventory?.availableStock ?? product.stockQuantity ?? 0;
  }

  hasValidImage(product: Product): boolean {
    const url = product.imageUrl?.trim();
    if (!url) {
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

  getCategoryName(product: Product): string {
    if (product.category?.categoryName) {
      return product.category.categoryName;
    }

    if (product.categoryId != null) {
      const matched = this.categories().find(c => c.categoryId === product.categoryId);
      if (matched) {
        return matched.categoryName;
      }
    }

    return 'Uncategorized';
  }

  onSubmit(): void {
    if (this.isSubmitting()) {
      return;
    }

    this.formErrorMessage.set('');
    this.successMessage.set('');

    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      this.formErrorMessage.set('Please fix the validation errors before submitting.');
      return;
    }

    const raw = this.productForm.value;
    const productName = String(raw.productName ?? '').trim();
    const price = Number(raw.price);
    const stockQuantity = Number(raw.stockQuantity);
    const categoryId = raw.categoryId === null || raw.categoryId === ''
      ? null
      : Number(raw.categoryId);

    if (!productName || !Number.isFinite(price) || price <= 0 || !Number.isInteger(stockQuantity) || stockQuantity < 0) {
      this.formErrorMessage.set('Enter a valid product name, positive price, and non-negative whole stock quantity.');
      return;
    }

    const payload: Product = {
      productName,
      description: String(raw.description ?? '').trim(),
      price,
      stockQuantity,
      categoryId,
      imageUrl: String(raw.imageUrl ?? '').trim() || undefined,
      isActive: Boolean(raw.isActive)
    };

    const editingId = this.editingProductId();
    this.isSubmitting.set(true);

    const request$ = editingId !== null
      ? this.productService.updateProduct(editingId, payload)
      : this.productService.addProduct(payload);

    request$.pipe(
      finalize(() => this.isSubmitting.set(false))
    ).subscribe({
      next: () => {
        this.successMessage.set(
          editingId !== null
            ? 'Product updated successfully.'
            : 'Product added successfully.'
        );
        this.resetForm();
        this.loadProducts();
      },
      error: (error: HttpErrorResponse) => {
        this.formErrorMessage.set(this.formatActionError(error, 'save product'));
      }
    });
  }

  editProduct(product: Product): void {
    if (!product.productId) {
      return;
    }

    this.editingProductId.set(product.productId);
    this.formErrorMessage.set('');
    this.successMessage.set('');

    this.productForm.setValue({
      productName: product.productName,
      description: product.description ?? '',
      price: product.price,
      stockQuantity: this.getAvailableStock(product),
      categoryId: product.categoryId ?? product.category?.categoryId ?? null,
      imageUrl: product.imageUrl ?? '',
      isActive: product.isActive
    });
  }

  cancelEdit(): void {
    this.resetForm();
    this.formErrorMessage.set('');
  }

  toggleActiveStatus(product: Product): void {
    if (!product.productId || this.togglingProductId() !== null || this.isSubmitting()) {
      return;
    }

    this.errorMessage.set('');
    this.successMessage.set('');
    this.togglingProductId.set(product.productId);

    const nextActiveState = !product.isActive;
    const payload: Product = {
      productName: product.productName,
      description: product.description ?? '',
      price: product.price,
      stockQuantity: this.getAvailableStock(product),
      categoryId: product.categoryId ?? product.category?.categoryId ?? null,
      imageUrl: product.imageUrl ?? undefined,
      isActive: nextActiveState
    };

    this.productService.updateProduct(product.productId, payload).pipe(
      finalize(() => this.togglingProductId.set(null))
    ).subscribe({
      next: () => {
        this.successMessage.set(
          `${product.productName} has been ${nextActiveState ? 'activated' : 'deactivated'}.`
        );
        this.loadProducts();
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(this.formatActionError(error, 'update product status'));
      }
    });
  }

  deleteProduct(product: Product): void {
    if (!product.productId || this.deletingProductId() !== null || this.isSubmitting()) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.productName}"?`
    );

    if (!confirmed) {
      return;
    }

    this.errorMessage.set('');
    this.successMessage.set('');
    this.deletingProductId.set(product.productId);

    this.productService.deleteProduct(product.productId).pipe(
      finalize(() => this.deletingProductId.set(null))
    ).subscribe({
      next: () => {
        if (this.editingProductId() === product.productId) {
          this.resetForm();
        }
        this.successMessage.set(`${product.productName} deleted successfully.`);
        this.loadProducts();
      },
      error: (error: HttpErrorResponse) => {
        if (error.status === 409) {
          this.errorMessage.set(
            typeof error.error === 'string' && error.error
              ? error.error
              : 'Cannot delete product because it is referenced by existing orders or cart items.'
          );
        } else {
          this.errorMessage.set(this.formatActionError(error, 'delete product'));
        }
      }
    });
  }

  resetForm(): void {
    this.editingProductId.set(null);
    this.productForm.reset({
      productName: '',
      description: '',
      price: null,
      stockQuantity: 0,
      categoryId: null,
      imageUrl: '',
      isActive: true
    });
  }

  private formatActionError(error: HttpErrorResponse, action: string): string {
    if (error.status === 401 || error.status === 403) {
      return `You are not authorized to ${action}.`;
    }
    if (error.status === 400) {
      return typeof error.error === 'string' && error.error
        ? error.error
        : 'Invalid product details or category does not exist.';
    }
    if (error.status === 404) {
      return 'Product not found.';
    }
    return `Failed to ${action}. Please try again.`;
  }
}
