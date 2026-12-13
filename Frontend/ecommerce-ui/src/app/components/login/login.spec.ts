
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { Login } from './login';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  let httpMock: HttpTestingController;
  let router: Router;
  let queryParams: Record<string, string>;

  beforeEach(async () => {
    queryParams = {};
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              get queryParams() {
                return queryParams;
              }
            }
          }
        }
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('redirects Admin users to /admin after successful login', () => {
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    component.loginForm.setValue({
      email: 'admin@example.com',
      password: 'Password123'
    });
    component.onSubmit();

    const req = httpMock.expectOne('http://localhost:5126/api/Auth/login');
    req.flush({
      userId: 1,
      fullName: 'Arun Kumar',
      email: 'admin@example.com',
      role: 'Admin',
      token: 'admin-jwt-token',
      expiresAt: '2026-12-12T12:00:00Z'
    });

    expect(localStorage.getItem('authToken')).toBe('admin-jwt-token');
    expect(localStorage.getItem('userRole')).toBe('Admin');
    expect(navigateSpy).toHaveBeenCalledWith('/admin');
  });

  it('redirects Customer users to / or returnUrl after successful login', () => {
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    component.loginForm.setValue({
      email: 'priya@example.com',
      password: 'Password123'
    });
    component.onSubmit();

    const req = httpMock.expectOne('http://localhost:5126/api/Auth/login');
    req.flush({
      userId: 2,
      fullName: 'Priya',
      email: 'priya@example.com',
      role: 'Customer',
      token: 'customer-jwt-token',
      expiresAt: '2026-12-12T12:00:00Z'
    });

    expect(navigateSpy).toHaveBeenCalledWith('/');
  });

  it('prevents empty submission and handles invalid credentials with friendly error', () => {
    component.onSubmit();
    expect(component.loginForm.invalid).toBe(true);
    httpMock.expectNone('http://localhost:5126/api/Auth/login');

    component.loginForm.setValue({
      email: '  priya@example.com  ',
      password: 'WrongPassword'
    });
    component.onSubmit();

    const req = httpMock.expectOne('http://localhost:5126/api/Auth/login');
    expect(req.request.body).toEqual({
      email: 'priya@example.com',
      password: 'WrongPassword'
    });
    req.flush({ message: 'Invalid email or password.' }, { status: 401, statusText: 'Unauthorized' });

    expect(component.isLoading).toBe(false);
    expect(component.errorMessage).toBe('Invalid email or password.');
  });

  it('ignores external returnUrl values and redirects safely', () => {
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    queryParams = { returnUrl: '//evil.example.com' };

    component.loginForm.setValue({
      email: 'priya@example.com',
      password: 'Password123'
    });
    component.onSubmit();

    httpMock.expectOne('http://localhost:5126/api/Auth/login').flush({
      userId: 2,
      fullName: 'Priya',
      email: 'priya@example.com',
      role: 'Customer',
      token: 'customer-jwt-token',
      expiresAt: '2026-12-12T12:00:00Z'
    });

    expect(navigateSpy).toHaveBeenCalledWith('/');
  });
});
