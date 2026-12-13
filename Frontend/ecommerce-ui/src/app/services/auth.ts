
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  userId: number;
  fullName: string;
  email: string;
  role: string;
  token: string;
  expiresAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class Auth {

  private apiUrl = `${API_BASE_URL}/Auth`;
  private isLoggedInSubject = new BehaviorSubject<boolean>(false);
  private userRoleSubject = new BehaviorSubject<string | null>(null);
  readonly isLoggedIn$ = this.isLoggedInSubject.asObservable();
  readonly userRole$ = this.userRoleSubject.asObservable();

  constructor(private http: HttpClient) {
    this.syncAuthState();
  }

  // Register customer
  register(data: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(
      `${this.apiUrl}/register`,
      data
    ).pipe(
      tap(response => this.saveAuthData(response))
    );
  }

  // Login user
  login(data: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(
      `${this.apiUrl}/login`,
      data
    ).pipe(
      tap(response => this.saveAuthData(response))
    );
  }

  // Save JWT token and user role
  private saveAuthData(response: AuthResponse): void {
    const token = response?.token?.trim();
    const role = response?.role?.trim();

    if (token) {
      localStorage.setItem('authToken', token);
    } else {
      localStorage.removeItem('authToken');
    }

    if (role) {
      localStorage.setItem('userRole', role);
    } else {
      localStorage.removeItem('userRole');
    }

    this.syncAuthState();
  }

  // Get JWT token
  getToken(): string | null {
    const rawToken = localStorage.getItem('authToken');
    const token = rawToken?.trim();

    if (!token || token === 'null' || token === 'undefined') {
      return null;
    }

    if (this.isJwtExpired(token)) {
      this.clearAuthStorage();
      if (this.isLoggedInSubject.value || this.userRoleSubject.value !== null) {
        this.isLoggedInSubject.next(false);
        this.userRoleSubject.next(null);
      }
      return null;
    }

    return token;
  }

  // Get logged-in user's role
  getUserRole(): string | null {
    const rawRole = localStorage.getItem('userRole');
    const role = rawRole?.trim();

    if (!role || role === 'null' || role === 'undefined') {
      return null;
    }

    return role;
  }

  // Check login status
  isLoggedIn(): boolean {
    return this.hasValidToken();
  }

  // Check if current user is an authenticated Admin
  isAdmin(): boolean {
    return this.isLoggedIn() && this.getUserRole()?.trim().toLowerCase() === 'admin';
  }

  // Logout
  logout(): void {
    this.clearAuthStorage();
    this.isLoggedInSubject.next(false);
    this.userRoleSubject.next(null);
  }

  private syncAuthState(): void {
    const loggedIn = this.hasValidToken();
    this.isLoggedInSubject.next(loggedIn);
    this.userRoleSubject.next(loggedIn ? this.getUserRole() : null);
  }

  private hasValidToken(): boolean {
    return !!this.getToken();
  }

  private clearAuthStorage(): void {
    localStorage.removeItem('authToken');
    localStorage.removeItem('userRole');
  }

  private isJwtExpired(token: string): boolean {
    const parts = token.split('.');
    if (parts.length !== 3) {
      return false;
    }

    try {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
      const payload = JSON.parse(atob(padded)) as { exp?: unknown };

      if (typeof payload.exp === 'number') {
        return Date.now() >= payload.exp * 1000;
      }
    } catch {
      return true;
    }

    return false;
  }
}
