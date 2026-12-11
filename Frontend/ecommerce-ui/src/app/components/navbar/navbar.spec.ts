import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Auth } from '../../services/auth';
import { Navbar } from './navbar';

@Component({ standalone: true, template: '' })
class DummyRouteComponent { }

describe('Navbar', () => {
  let httpMock: HttpTestingController;
  let auth: Auth;
  let router: Router;

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [Navbar],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: '', component: DummyRouteComponent },
          { path: 'products', component: DummyRouteComponent },
          { path: 'categories', component: DummyRouteComponent },
          { path: 'admin', component: DummyRouteComponent }
        ])
      ]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(Auth);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should create and preserve existing navigation links when logged out', () => {
    const fixture = TestBed.createComponent(Navbar);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(fixture.componentInstance).toBeTruthy();
    expect(text).toContain('Home');
    expect(text).toContain('Products');
    expect(text).toContain('Categories');
    expect(fixture.nativeElement.querySelector('a[href="/admin"]')).toBeNull();
  });

  it('hides Admin Dashboard link for Customer users', () => {
    localStorage.setItem('authToken', 'customer-jwt-token');
    localStorage.setItem('userRole', 'Customer');

    const fixture = TestBed.createComponent(Navbar);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('a[href="/admin"]')).toBeNull();
  });

  it('shows Admin Dashboard link for Admin users and navigates to /admin when clicked', async () => {
    localStorage.setItem('authToken', 'admin-jwt-token');
    localStorage.setItem('userRole', 'Admin');

    const fixture = TestBed.createComponent(Navbar);
    fixture.detectChanges();

    const adminLink = fixture.nativeElement.querySelector('a[href="/admin"]') as HTMLAnchorElement;
    expect(adminLink).toBeTruthy();
    expect(adminLink.textContent?.trim()).toBe('Admin Dashboard');

    adminLink.click();
    await fixture.whenStable();

    expect(router.url).toBe('/admin');
  });

  it('updates Admin Dashboard link reactively on Admin login and logout without page refresh', () => {
    const fixture = TestBed.createComponent(Navbar);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('a[href="/admin"]')).toBeNull();

    auth.login({ email: 'admin@example.com', password: 'Password123' }).subscribe();
    httpMock.expectOne('http://localhost:5126/api/Auth/login').flush({
      userId: 1,
      fullName: 'Arun Kumar',
      email: 'admin@example.com',
      role: 'Admin',
      token: 'admin-jwt-token',
      expiresAt: '2026-12-12T12:00:00Z'
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('a[href="/admin"]')).toBeTruthy();

    auth.logout();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('a[href="/admin"]')).toBeNull();
  });

});
