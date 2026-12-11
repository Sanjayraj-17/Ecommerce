import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { Auth } from '../services/auth';
import { roleGuard } from './role-guard';

describe('roleGuard', () => {
  let router: Router;
  let loggedIn: boolean;
  let userRole: string | null;

  beforeEach(() => {
    loggedIn = false;
    userRole = null;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: Auth,
          useValue: {
            isLoggedIn: () => loggedIn,
            getUserRole: () => userRole,
          },
        },
      ],
    });
    router = TestBed.inject(Router);
  });

  function checkRole(requiredRole: string) {
    return TestBed.runInInjectionContext(() => roleGuard(
      { data: { role: requiredRole } } as unknown as ActivatedRouteSnapshot,
      {} as RouterStateSnapshot,
    ));
  }

  it('redirects unauthenticated customers and admins to login', () => {
    expect(router.serializeUrl(checkRole('Customer') as UrlTree)).toBe('/login');
    expect(router.serializeUrl(checkRole('Admin') as UrlTree)).toBe('/login');
  });

  it('allows a customer on the customer route and redirects them from admin', () => {
    loggedIn = true;
    userRole = 'Customer';

    expect(checkRole('Customer')).toBe(true);
    expect(router.serializeUrl(checkRole('Admin') as UrlTree)).toBe('/');
  });

  it('allows an admin on the admin route and redirects them from customer', () => {
    loggedIn = true;
    userRole = 'Admin';

    expect(checkRole('Admin')).toBe(true);
    expect(router.serializeUrl(checkRole('Customer') as UrlTree)).toBe('/');
  });

  it('matches roles safely regardless of case and rejects missing roles', () => {
    loggedIn = true;
    userRole = 'admin';
    expect(checkRole('Admin')).toBe(true);

    userRole = null;
    expect(router.serializeUrl(checkRole('Admin') as UrlTree)).toBe('/');
  });
});
