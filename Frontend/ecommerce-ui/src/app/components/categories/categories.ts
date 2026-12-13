
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription, finalize } from 'rxjs';
import { Auth } from '../../services/auth';
import { Category, CategoryService } from '../../services/category';
import { getFriendlyErrorMessage } from '../../utils/http-error';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [FormsModule],
  styleUrl: './categories.scss',
  templateUrl: './categories.html',
})
export class Categories implements OnInit, OnDestroy {
  private readonly router = inject(Router, { optional: true });

  // Stores category data
  readonly categories = signal<Category[]>([]);

  // Tracks loading and mutation status
  readonly loading = signal(false);
  readonly submitting = signal(false);

  // Tracks whether current user has Admin role
  readonly isAdmin = signal(false);

  // Stores error message
  readonly errorMessage = signal('');

  // Stores success message
  readonly successMessage = signal('');

  // Stores form values
  readonly categoryName = signal('');
  readonly description = signal('');

  // Stores the ID of the category being edited
  readonly editingCategoryId = signal<number | null>(null);

  private subscriptions = new Subscription();

  constructor(
    private categoryService: CategoryService,
    private auth: Auth
  ) { }

  ngOnInit(): void {
    this.updateAdminState();

    if (this.auth.isLoggedIn$) {
      this.subscriptions.add(
        this.auth.isLoggedIn$.subscribe(() => this.updateAdminState())
      );
    }

    if (this.auth.userRole$) {
      this.subscriptions.add(
        this.auth.userRole$.subscribe(() => this.updateAdminState())
      );
    }

    this.loadCategories();
  }

  private updateAdminState(): void {
    const admin =
      this.auth.isLoggedIn() &&
      this.auth.getUserRole()?.trim().toLowerCase() === 'admin';

    this.isAdmin.set(admin);

    if (!admin) {
      this.resetForm();
      this.successMessage.set('');
    }
  }

  // Fetch all categories
  loadCategories(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.categoryService.getCategories().pipe(
      finalize(() => this.loading.set(false))
    ).subscribe({
      next: (data) => this.categories.set(data),

      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(
          getFriendlyErrorMessage(error, 'Unable to load categories.')
        );
      }
    });
  }

  // Add a new category or update an existing one
  addCategory(): void {
    if (!this.isAdmin() || this.loading() || this.submitting()) {
      return;
    }

    const name = this.categoryName().trim();
    const description = this.description().trim();

    if (!name) {
      this.errorMessage.set('Category name is required.');
      return;
    }

    if (name.length < 2) {
      this.errorMessage.set('Category name must be at least 2 characters.');
      return;
    }

    if (name.length > 100) {
      this.errorMessage.set('Category name cannot exceed 100 characters.');
      return;
    }

    if (description.length > 500) {
      this.errorMessage.set('Category description cannot exceed 500 characters.');
      return;
    }

    const category: Category = {
      categoryName: name,
      description: description || undefined
    };

    this.submitting.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    const editingId = this.editingCategoryId();

    const request = editingId !== null
      ? this.categoryService.updateCategory(editingId, category)
      : this.categoryService.addCategory(category);

    request.pipe(
      finalize(() => this.submitting.set(false))
    ).subscribe({
      next: () => {
        this.successMessage.set(
          editingId !== null
            ? 'Category updated successfully!'
            : 'Category added successfully!'
        );

        this.resetForm();
        this.loadCategories();
      },

      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(
          error.status === 401 || error.status === 403
            ? 'You are not authorized to manage categories.'
            : error.status === 409
              ? 'This category already exists.'
              : getFriendlyErrorMessage(error, 'Operation failed. Please try again.')
        );
      }
    });
  }

  browseCategory(category: Category): void {
    if (!this.router) {
      return;
    }

    this.router.navigate(['/products'], {
      queryParams: {
        categoryId: category.categoryId,
        category: category.categoryName
      }
    });
  }

  // Load selected category into the form
  editCategory(category: Category): void {
    if (!this.isAdmin()) {
      return;
    }

    this.categoryName.set(category.categoryName);
    this.description.set(category.description || '');
    this.editingCategoryId.set(category.categoryId ?? null);

    this.successMessage.set('');
    this.errorMessage.set('');
  }

  // Delete a category
  deleteCategory(id: number): void {
    if (!this.isAdmin() || this.loading() || this.submitting()) {
      return;
    }

    const confirmed = window.confirm(
      'Are you sure you want to delete this category?'
    );

    if (!confirmed) {
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.categoryService.deleteCategory(id).pipe(
      finalize(() => this.submitting.set(false))
    ).subscribe({
      next: () => {
        this.successMessage.set('Category deleted successfully!');

        if (this.editingCategoryId() === id) {
          this.resetForm();
        }

        this.loadCategories();
      },

      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(
          error.status === 401 || error.status === 403
            ? 'You are not authorized to delete categories.'
            : getFriendlyErrorMessage(error, 'Unable to delete category. Please try again.')
        );
      }
    });
  }

  // Clear the form
  resetForm(): void {
    this.categoryName.set('');
    this.description.set('');
    this.editingCategoryId.set(null);
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }
}
