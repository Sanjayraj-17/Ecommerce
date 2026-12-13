
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { Category } from './category';

export interface Inventory {
  inventoryId: number;
  productId: number;
  availableStock: number;
  reorderLevel: number;
  lastUpdated: string;
}

export interface Product {
  productId?: number;
  productName: string;
  description: string;
  price: number;
  stockQuantity?: number;
  categoryId?: number | null;
  category?: Category | null;
  inventory?: Inventory | null;
  imageUrl?: string;
  isActive: boolean;
  createdAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ProductService {

  private apiUrl = `${API_BASE_URL}/Products`;

  constructor(private http: HttpClient) { }

  // Get all products
  getProducts(): Observable<Product[]> {
    return this.http.get<Product[]>(this.apiUrl);
  }

  // Get product by ID
  getProductById(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.apiUrl}/${id}`);
  }

  // Add product
  addProduct(product: Product): Observable<string> {
    return this.http.post(this.apiUrl, product, {
      responseType: 'text'
    });
  }

  // Update product
  updateProduct(id: number, product: Product): Observable<string> {
    return this.http.put(`${this.apiUrl}/${id}`, product, {
      responseType: 'text'
    });
  }

  // Delete product
  deleteProduct(id: number): Observable<string> {
    return this.http.delete(`${this.apiUrl}/${id}`, {
      responseType: 'text'
    });
  }
}
