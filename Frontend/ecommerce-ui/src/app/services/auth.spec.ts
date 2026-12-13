
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';

import {
  Auth,
  LoginRequest,
  RegisterRequest,
  AuthResponse
} from './auth';

describe('Auth Service', () => {

  let service: Auth;
  let httpMock: HttpTestingController;

  const mockResponse: AuthResponse = {
    userId: 1,
    fullName: 'Test Customer',
    email: 'test@example.com',
    role: 'Customer',
    token: 'test-jwt-token',
    expiresAt: '2026-12-09T12:00:00'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(Auth);
    httpMock = TestBed.inject(HttpTestingController);

    localStorage.clear();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  // Test 1: Service creation
  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  // Test 2: Login API
  it('should login successfully', () => {
    const loginData: LoginRequest = {
      email: 'test@example.com',
      password: 'Password123'
    };

    service.login(loginData).subscribe(response => {
      expect(response).toEqual(mockResponse);
    });

    const req = httpMock.expectOne(
      'http://localhost:5126/api/Auth/login'
    );

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(loginData);

    req.flush(mockResponse);
  });

  // Test 3: Registration API
  it('should register successfully', () => {
    const registerData: RegisterRequest = {
      fullName: 'Test Customer',
      email: 'test@example.com',
      password: 'Password123'
    };

    service.register(registerData).subscribe(response => {
      expect(response).toEqual(mockResponse);
    });

    const req = httpMock.expectOne(
      'http://localhost:5126/api/Auth/register'
    );

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(registerData);

    req.flush(mockResponse);
  });

  // Test 4: JWT token storage
  it('should store JWT token after login', () => {
    service.login({
      email: 'test@example.com',
      password: 'Password123'
    }).subscribe();

    const req = httpMock.expectOne(
      'http://localhost:5126/api/Auth/login'
    );

    req.flush(mockResponse);

    expect(localStorage.getItem('authToken')).toBe('test-jwt-token');
  });

  // Test 5: User role storage
  it('should store user role after login', () => {
    service.login({
      email: 'test@example.com',
      password: 'Password123'
    }).subscribe();

    const req = httpMock.expectOne(
      'http://localhost:5126/api/Auth/login'
    );

    req.flush(mockResponse);

    expect(localStorage.getItem('userRole')).toBe('Customer');
  });

  // Test 6: Check login status
  it('should return true when token exists', () => {
    localStorage.setItem('authToken', 'test-jwt-token');

    expect(service.isLoggedIn()).toBe(true);
  });

  // Test 7: Check logged-out status
  it('should return false when token does not exist', () => {
    localStorage.removeItem('authToken');

    expect(service.isLoggedIn()).toBe(false);
  });

  // Test 8: Get user role
  it('should return the stored user role', () => {
    localStorage.setItem('userRole', 'Customer');

    expect(service.getUserRole()).toBe('Customer');
  });

  // Test 9: Logout
  it('should remove token and role during logout', () => {
    localStorage.setItem('authToken', 'test-jwt-token');
    localStorage.setItem('userRole', 'Customer');

    service.logout();

    expect(localStorage.getItem('authToken')).toBeNull();
    expect(localStorage.getItem('userRole')).toBeNull();
  });

  // Test 10: Admin role recognition
  it('should store and recognize Admin role after login', () => {
    const adminResponse: AuthResponse = {
      ...mockResponse,
      role: 'Admin',
      token: 'admin-jwt-token'
    };

    service.login({
      email: 'admin@example.com',
      password: 'Password123'
    }).subscribe();

    const req = httpMock.expectOne(
      'http://localhost:5126/api/Auth/login'
    );
    req.flush(adminResponse);

    expect(service.getUserRole()).toBe('Admin');
    expect(service.isLoggedIn()).toBe(true);
  });

  // Test 11: Reject blank, invalid, or expired JWT tokens
  it('should treat expired JWT or blank token as logged out', () => {
    localStorage.setItem('authToken', '   ');
    expect(service.isLoggedIn()).toBe(false);
    expect(service.getToken()).toBeNull();

    const expiredPayload = btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) - 60 }));
    localStorage.setItem('authToken', `header.${expiredPayload}.sig`);
    localStorage.setItem('userRole', 'Admin');

    expect(service.getToken()).toBeNull();
    expect(service.isLoggedIn()).toBe(false);
    expect(localStorage.getItem('authToken')).toBeNull();
    expect(localStorage.getItem('userRole')).toBeNull();
  });

  // Test 12: Emits logged-out observables when an active session expires
  it('should emit false/null on auth observables when stored JWT expires', () => {
    const loggedInStates: boolean[] = [];
    const roleStates: Array<string | null> = [];
    service.isLoggedIn$.subscribe(v => loggedInStates.push(v));
    service.userRole$.subscribe(v => roleStates.push(v));

    service.login({
      email: 'admin@example.com',
      password: 'Password123'
    }).subscribe();

    httpMock.expectOne('http://localhost:5126/api/Auth/login').flush({
      ...mockResponse,
      role: 'Admin',
      token: 'valid-token'
    });

    const expiredPayload = btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) - 10 }));
    localStorage.setItem('authToken', `header.${expiredPayload}.sig`);

    expect(service.isLoggedIn()).toBe(false);
    expect(loggedInStates[loggedInStates.length - 1]).toBe(false);
    expect(roleStates[roleStates.length - 1]).toBeNull();
  });

});
