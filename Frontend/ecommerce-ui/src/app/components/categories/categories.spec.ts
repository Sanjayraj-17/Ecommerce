import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { authInterceptor } from '../../interceptors/auth.interceptor';
import { Auth } from '../../services/auth';
import { Categories } from './categories';

describe('Categories', () => {
  let component: Categories;
  let fixture: ComponentFixture<Categories>;
  let httpMock: HttpTestingController;
  let auth: Auth;

  const categoriesUrl = 'http://localhost:5126/api/Categories';

  const mockCategories = [
    { categoryId: 2, categoryName: 'Electronics', description: 'Electronic gadgets' },
    { categoryId: 3, categoryName: 'Fashion', description: 'Apparel and accessories' }
  ];

  async function setupComponent(token?: string, role?: string) {
    localStorage.clear();
    if (token) {
      localStorage.setItem('authToken', token);
    }
    if (role) {
      localStorage.setItem('userRole', role);
    }

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [Categories],
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()
      ]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(Auth);
    fixture = TestBed.createComponent(Categories);
    component = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne(categoriesUrl).flush(mockCategories);
    fixture.detectChanges();
  }

  afterEach(() => {
    httpMock?.verify();
    localStorage.clear();
  });

  it('allows Customer users to view categories but hides Add, Edit, and Delete controls', async () => {
    await setupComponent('customer-jwt-token', 'Customer');

    expect(component.isAdmin()).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Electronics');
    expect(fixture.nativeElement.textContent).toContain('Fashion');

    expect(fixture.nativeElement.querySelector('.category-form')).toBeNull();
    expect(fixture.nativeElement.querySelector('.actions')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Add Category');

    // Defensive check: programmatic calls must not invoke mutation endpoints for Customer
    component.categoryName.set('Blocked');
    component.addCategory();
    component.editCategory(mockCategories[0]);
    component.deleteCategory(2);
    httpMock.expectNone(req => req.method !== 'GET');
  });

  it('allows Admin users to see and use Add, Edit, and Delete category controls', async () => {
    await setupComponent('admin-jwt-token', 'Admin');

    expect(component.isAdmin()).toBe(true);
    expect(fixture.nativeElement.querySelector('.category-form')).toBeTruthy();
    expect(fixture.nativeElement.querySelectorAll('.actions').length).toBe(2);

    // Add category
    component.categoryName.set('Home Appliances');
    component.description.set('Kitchen and home');
    component.addCategory();

    const postReq = httpMock.expectOne(categoriesUrl);
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.headers.get('Authorization')).toBe('Bearer admin-jwt-token');
    postReq.flush('Created');

    httpMock.expectOne(categoriesUrl).flush(mockCategories);
    fixture.detectChanges();
    expect(component.successMessage()).toContain('added successfully');

    // Edit category
    component.editCategory(mockCategories[0]);
    expect(component.editingCategoryId()).toBe(2);
    component.categoryName.set('Consumer Electronics');
    component.addCategory();

    const putReq = httpMock.expectOne(`${categoriesUrl}/2`);
    expect(putReq.request.method).toBe('PUT');
    putReq.flush('Category updated successfully.');

    httpMock.expectOne(categoriesUrl).flush(mockCategories);
    fixture.detectChanges();
    expect(component.successMessage()).toContain('updated successfully');

    // Delete category
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    component.deleteCategory(3);

    const deleteReq = httpMock.expectOne(`${categoriesUrl}/3`);
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush('Category deleted successfully.');

    httpMock.expectOne(categoriesUrl).flush(mockCategories);
    fixture.detectChanges();
    expect(component.successMessage()).toContain('deleted successfully');
    confirmSpy.mockRestore();
  });

  it('updates Category management visibility immediately on login and logout without refresh', async () => {
    await setupComponent('customer-jwt-token', 'Customer');
    expect(fixture.nativeElement.querySelector('.category-form')).toBeNull();

    auth.logout();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.category-form')).toBeNull();

    auth.login({ email: 'admin@example.com', password: 'Password123' }).subscribe();
    httpMock.expectOne('http://localhost:5126/api/Auth/login').flush({
      userId: 1,
      fullName: 'Admin',
      email: 'admin@example.com',
      role: 'Admin',
      token: 'admin-jwt-token',
      expiresAt: '2026-12-12T12:00:00Z'
    });
    fixture.detectChanges();

    expect(component.isAdmin()).toBe(true);
    expect(fixture.nativeElement.querySelector('.category-form')).toBeTruthy();

    auth.logout();
    fixture.detectChanges();

    expect(component.isAdmin()).toBe(false);
    expect(fixture.nativeElement.querySelector('.category-form')).toBeNull();
  });

  it('validates minimum category name length before submitting', async () => {
    await setupComponent('admin-jwt-token', 'Admin');

    component.categoryName.set('A');
    component.addCategory();

    expect(component.errorMessage()).toContain('at least 2 characters');
    httpMock.expectNone(req => req.method === 'POST');
  });
});
