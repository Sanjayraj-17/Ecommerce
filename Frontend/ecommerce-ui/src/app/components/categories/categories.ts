
import { Component, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { Category, CategoryService } from '../../services/category';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [FormsModule],
  styleUrl: './categories.scss',
  templateUrl: './categories.html',
})
export class Categories implements OnInit {

  // Stores category data
  readonly categories = signal<Category[]>([]);

  // Tracks loading status
  readonly loading = signal(false);

  // Stores error message
  readonly errorMessage = signal('');

  // Stores success message
  readonly successMessage = signal('');

  // Stores form values
  readonly categoryName = signal('');
  readonly description = signal('');

  // Stores the ID of the category being edited
  readonly editingCategoryId = signal<number | null>(null);

  constructor(private categoryService: CategoryService) { }

  ngOnInit(): void {
    this.loadCategories();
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
          error.status === 0
            ? 'Unable to reach the Categories API. Check the API connection and CORS configuration.'
            : `Unable to load categories (HTTP ${error.status}).`
        );
      }
    });
  }

  // Add a new category or update an existing one
  addCategory(): void {
    const name = this.categoryName().trim();
    const description = this.description().trim();

    if (!name) {
      this.errorMessage.set('Category name is required.');
      return;
    }

    const category: Category = {
      categoryName: name,
      description: description || undefined
    };

    this.loading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    const editingId = this.editingCategoryId();

    const request = editingId !== null
      ? this.categoryService.updateCategory(editingId, category)
      : this.categoryService.addCategory(category);

    request.pipe(
      finalize(() => this.loading.set(false))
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
          error.status === 409
            ? 'This category already exists.'
            : error.status === 0
              ? 'Unable to connect to the API.'
              : `Operation failed (HTTP ${error.status}).`
        );
      }
    });
  }

  // Load selected category into the form
  editCategory(category: Category): void {
    this.categoryName.set(category.categoryName);
    this.description.set(category.description || '');
    this.editingCategoryId.set(category.categoryId ?? null);

    this.successMessage.set('');
    this.errorMessage.set('');
  }

  // Delete a category
  deleteCategory(id: number): void {
    const confirmed = window.confirm(
      'Are you sure you want to delete this category?'
    );

    if (!confirmed) {
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.categoryService.deleteCategory(id).pipe(
      finalize(() => this.loading.set(false))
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
          error.status === 0
            ? 'Unable to connect to the API.'
            : `Unable to delete category (HTTP ${error.status}).`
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
}
