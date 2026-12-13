import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { authInterceptor } from '../../interceptors/auth.interceptor';
import { Auth } from '../../services/auth';
import { Header } from './header';

describe('Header', () => {
  let component: Header;
  let fixture: ComponentFixture<Header>;
  let httpMock: HttpTestingController;
  let auth: Auth;

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [Header],
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([{ path: 'login', component: Header }])
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(Auth);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should create and not trigger cart loading when logged out', async () => {
    fixture = TestBed.createComponent(Header);
    component = fixture.componentInstance;
    await fixture.whenStable();

    expect(component).toBeTruthy();
    httpMock.expectNone('http://localhost:5126/api/Cart');
    expect(component.cartCount).toBe(0);
  });

  it('loads cart count after login and resets it on logout', async () => {
    fixture = TestBed.createComponent(Header);
    component = fixture.componentInstance;
    await fixture.whenStable();

    httpMock.expectNone('http://localhost:5126/api/Cart');

    auth.login({ email: 'priya@example.com', password: 'Password123' }).subscribe();
    const loginReq = httpMock.expectOne('http://localhost:5126/api/Auth/login');
    loginReq.flush({
      userId: 2,
      fullName: 'Priya',
      email: 'priya@example.com',
      role: 'Customer',
      token: 'valid-token',
      expiresAt: '2026-12-12T12:00:00Z'
    });

    const cartReq = httpMock.expectOne('http://localhost:5126/api/Cart');
    expect(cartReq.request.headers.get('Authorization')).toBe('Bearer valid-token');
    cartReq.flush({
      cartId: 1,
      userId: 2,
      items: [],
      totalAmount: 500,
      totalItems: 3
    });

    expect(component.cartCount).toBe(3);

    component.logout();

    expect(component.cartCount).toBe(0);
    expect(localStorage.getItem('authToken')).toBeNull();
  });

  it('handles 401 cart response safely without crashing', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem('authToken', 'invalid-token');

    // Re-create Auth and Header so constructor sees existing token
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [Header],
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([])
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Header);
    component = fixture.componentInstance;
    fixture.detectChanges();

    const cartReq = httpMock.expectOne('http://localhost:5126/api/Cart');
    cartReq.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(component.cartCount).toBe(0);
    expect(localStorage.getItem('authToken')).toBeNull();
    consoleSpy.mockRestore();
  });

  it('navigates to /products with search query when submitting search', async () => {
    fixture = TestBed.createComponent(Header);
    component = fixture.componentInstance;
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    await fixture.whenStable();

    component.searchQuery = '  laptop  ';
    component.onSearch();

    expect(navigateSpy).toHaveBeenCalledWith(['/products'], {
      queryParams: { q: 'laptop' }
    });
  });
});
