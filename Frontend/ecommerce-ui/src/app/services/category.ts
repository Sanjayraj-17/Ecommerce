
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';

// Category model
export interface Category {
  categoryId?: number;
  categoryName: string;
  description?: string;
}

@Injectable({
  providedIn: 'root'
})
export class CategoryService {

  private apiUrl = `${API_BASE_URL}/Categories`;

  constructor(private http: HttpClient) { }

  // Get all categories
  getCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(this.apiUrl);
  }

  // Get category by ID
  getCategoryById(id: number): Observable<Category> {
    return this.http.get<Category>(`${this.apiUrl}/${id}`);
  }

  // Add category
  addCategory(category: Category): Observable<string> {
    return this.http.post(this.apiUrl, category, {
      responseType: 'text'
    });
  }

  // Update category
  updateCategory(id: number, category: Category): Observable<string> {
    return this.http.put(`${this.apiUrl}/${id}`, category, {
      responseType: 'text'
    });
  }

  // Delete category
  deleteCategory(id: number): Observable<string> {
    return this.http.delete(`${this.apiUrl}/${id}`, {
      responseType: 'text'
    });
  }
}
