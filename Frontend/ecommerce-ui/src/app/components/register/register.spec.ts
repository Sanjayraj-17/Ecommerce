import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { Register } from './register';

describe('Register', () => {
  let component: Register;
  let fixture: ComponentFixture<Register>;
  let httpMock: HttpTestingController;
  let router: Router;
  const registerUrl = 'http://localhost:5126/api/Auth/register';

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [Register],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(Register);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('validates registration form before submitting', () => {
    component.registerForm.setValue({
      fullName: 'Ab',
      email: 'invalid-email',
      password: '123'
    });
    component.onSubmit();

    expect(component.registerForm.invalid).toBe(true);
    httpMock.expectNone(registerUrl);
  });

  it('registers customer, stores token, and navigates to home', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component.registerForm.setValue({
      fullName: 'Priya Sharma',
      email: 'priya@example.com',
      password: 'Password@123'
    });
    component.onSubmit();
    expect(component.isLoading).toBe(true);

    const req = httpMock.expectOne(registerUrl);
    expect(req.request.method).toBe('POST');
    req.flush({
      userId: 5,
      fullName: 'Priya Sharma',
      email: 'priya@example.com',
      role: 'Customer',
      token: 'reg-jwt-token',
      expiresAt: '2026-12-13T12:00:00Z'
    });

    expect(component.isLoading).toBe(false);
    expect(localStorage.getItem('authToken')).toBe('reg-jwt-token');
    expect(localStorage.getItem('userRole')).toBe('Customer');
    expect(navigateSpy).toHaveBeenCalledWith(['/']);
  });

  it('displays conflict message when email is already registered', () => {
    component.registerForm.setValue({
      fullName: 'Priya Sharma',
      email: 'priya@example.com',
      password: 'Password@123'
    });
    component.onSubmit();

    httpMock.expectOne(registerUrl).flush(
      { message: 'Email is already registered.' },
      { status: 409, statusText: 'Conflict' }
    );

    expect(component.isLoading).toBe(false);
    expect(component.errorMessage).toBe('This email is already registered.');
  });

  it('rejects whitespace-only full name without calling registration API', () => {
    component.registerForm.setValue({
      fullName: '   ',
      email: 'priya@example.com',
      password: 'Password@123'
    });
    component.onSubmit();

    expect(component.registerForm.invalid).toBe(true);
    httpMock.expectNone(registerUrl);
  });
});
