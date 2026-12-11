import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Inventory, InventoryService } from '../../services/inventory';

export type InventoryFilter = 'all' | 'in-stock' | 'low-stock' | 'out-of-stock';
export type StockStatus = 'In Stock' | 'Low Stock' | 'Out of Stock';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  selector: 'app-admin-inventory',
  styleUrl: './admin-inventory.scss',
  templateUrl: './admin-inventory.html',
})
export class AdminInventory implements OnInit {

  readonly inventoryItems = signal<Inventory[]>([]);
  readonly selectedFilter = signal<InventoryFilter>('all');
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly restockSuccessMessage = signal('');
  readonly restockErrorMessage = signal('');
  readonly restockingProductId = signal<number | null>(null);
  readonly restockQuantities = signal<Record<number, number | string>>({});

  readonly totalItems = computed(() => this.inventoryItems().length);

  readonly totalAvailableStock = computed(() =>
    this.inventoryItems().reduce((sum, item) => sum + item.availableStock, 0)
  );

  readonly lowStockCount = computed(() =>
    this.inventoryItems().filter(item => this.getStockStatus(item) === 'Low Stock').length
  );

  readonly outOfStockCount = computed(() =>
    this.inventoryItems().filter(item => this.getStockStatus(item) === 'Out of Stock').length
  );

  readonly filteredInventory = computed(() => {
    const filter = this.selectedFilter();
    const items = this.inventoryItems();

    if (filter === 'in-stock') {
      return items.filter(item => this.getStockStatus(item) === 'In Stock');
    }
    if (filter === 'low-stock') {
      return items.filter(item => this.getStockStatus(item) === 'Low Stock');
    }
    if (filter === 'out-of-stock') {
      return items.filter(item => this.getStockStatus(item) === 'Out of Stock');
    }
    return items;
  });

  constructor(private inventoryService: InventoryService) { }

  ngOnInit(): void {
    this.loadInventory();
  }

  loadInventory(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.inventoryService.getInventory().pipe(
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      next: (data) => {
        this.inventoryItems.set(data);
      },
      error: (error: HttpErrorResponse) => {
        this.inventoryItems.set([]);
        if (error.status === 401 || error.status === 403) {
          this.errorMessage.set('You are not authorized to manage inventory.');
        } else if (error.status === 0) {
          this.errorMessage.set('Unable to connect to the inventory service. Please try again.');
        } else {
          this.errorMessage.set('Unable to load inventory data. Please try again.');
        }
      }
    });
  }

  setFilter(filter: InventoryFilter): void {
    this.selectedFilter.set(filter);
  }

  getStockStatus(item: Inventory): StockStatus {
    if (item.availableStock <= 0) {
      return 'Out of Stock';
    }
    if (item.availableStock <= item.reorderLevel) {
      return 'Low Stock';
    }
    return 'In Stock';
  }

  getStatusClass(item: Inventory): string {
    const status = this.getStockStatus(item);
    if (status === 'Out of Stock') {
      return 'status-out';
    }
    if (status === 'Low Stock') {
      return 'status-low';
    }
    return 'status-in';
  }

  getRestockQuantity(productId: number): number | string {
    return this.restockQuantities()[productId] ?? '';
  }

  setRestockQuantity(productId: number, value: number | string): void {
    this.restockQuantities.update(current => ({
      ...current,
      [productId]: value
    }));
  }

  restock(item: Inventory): void {
    if (this.restockingProductId() !== null || this.isLoading()) {
      return;
    }

    this.restockSuccessMessage.set('');
    this.restockErrorMessage.set('');

    const rawValue = this.getRestockQuantity(item.productId);
    const quantity = Number(rawValue);

    if (!Number.isInteger(quantity) || quantity <= 0) {
      this.restockErrorMessage.set('Please enter a valid positive whole number to restock.');
      return;
    }

    this.restockingProductId.set(item.productId);

    this.inventoryService.adjustStock(item.productId, quantity).pipe(
      finalize(() => this.restockingProductId.set(null))
    ).subscribe({
      next: () => {
        const productName = item.product?.productName || `Product #${item.productId}`;
        this.restockSuccessMessage.set(`Added ${quantity} unit(s) to ${productName}.`);
        this.setRestockQuantity(item.productId, '');
        this.loadInventory();
      },
      error: (error: HttpErrorResponse) => {
        if (error.status === 401 || error.status === 403) {
          this.restockErrorMessage.set('You are not authorized to adjust stock.');
        } else if (error.status === 400) {
          this.restockErrorMessage.set('Invalid restock quantity or inventory record not found.');
        } else {
          this.restockErrorMessage.set('Failed to update stock. Please try again.');
        }
      }
    });
  }
}
