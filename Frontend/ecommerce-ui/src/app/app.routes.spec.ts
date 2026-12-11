import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { routes } from './app.routes';
import { Auth } from './services/auth';

describe('Admin Inventory Routing', () => {
  let router: Router;
  let loggedIn: boolean;
  let userRole: string | null;

  beforeEach(async () => {
    loggedIn = false;
    userRole = null;

    await TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(routes),
        {
          provide: Auth,
          useValue: {
            isLoggedIn: () => loggedIn,
            getUserRole: () => userRole
          }
        }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
  });

  it('allows Admin users to access /admin/inventory', async () => {
    loggedIn = true;
    userRole = 'Admin';

    await router.navigateByUrl('/admin/inventory');

    expect(router.url).toBe('/admin/inventory');
  });

  it('redirects Customer users away from /admin/inventory to /', async () => {
    loggedIn = true;
    userRole = 'Customer';

    await router.navigateByUrl('/admin/inventory');

    expect(router.url).toBe('/');
  });

  it('redirects unauthenticated users away from /admin/inventory to /login', async () => {
    loggedIn = false;
    userRole = null;

    await router.navigateByUrl('/admin/inventory');

    expect(router.url).toBe('/login');
  });

  it('allows Admin users to access /admin/products', async () => {
    loggedIn = true;
    userRole = 'Admin';

    await router.navigateByUrl('/admin/products');

    expect(router.url).toBe('/admin/products');
  });

  it('redirects Customer and unauthenticated users away from /admin/products', async () => {
    loggedIn = true;
    userRole = 'Customer';
    await router.navigateByUrl('/admin/products');
    expect(router.url).toBe('/');

    loggedIn = false;
    userRole = null;
    await router.navigateByUrl('/admin/products');
    expect(router.url).toBe('/login');
  });
});
