import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';

export interface InventoryProduct {
  productId: number;
  productName: string;
  price: number;
  imageUrl?: string | null;
  isActive?: boolean;
}

export interface Inventory {
  inventoryId: number;
  productId: number;
  availableStock: number;
  reorderLevel: number;
  lastUpdated: string;
  product?: InventoryProduct | null;
}

@Injectable({
  providedIn: 'root'
})
export class InventoryService {

  private apiUrl = `${API_BASE_URL}/Inventory`;

  constructor(private http: HttpClient) { }

  getInventory(): Observable<Inventory[]> {
    return this.http.get<Inventory[]>(this.apiUrl);
  }

  getInventoryById(id: number): Observable<Inventory> {
    return this.http.get<Inventory>(`${this.apiUrl}/${id}`);
  }

  getInventoryByProductId(productId: number): Observable<Inventory> {
    return this.http.get<Inventory>(`${this.apiUrl}/product/${productId}`);
  }

  adjustStock(productId: number, quantity: number): Observable<string> {
    return this.http.post(
      `${this.apiUrl}/adjust/${productId}`,
      null,
      {
        params: { quantity: quantity.toString() },
        responseType: 'text'
      }
    );
  }

  getLowStock(): Observable<Inventory[]> {
    return this.http.get<Inventory[]>(`${this.apiUrl}/low-stock`);
  }

  getOutOfStock(): Observable<Inventory[]> {
    return this.http.get<Inventory[]>(`${this.apiUrl}/out-of-stock`);
  }
}
