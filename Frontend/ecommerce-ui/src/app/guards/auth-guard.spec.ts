import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree
} from '@angular/router';
import { Auth } from '../services/auth';
import { authGuard } from './auth-guard';

describe('authGuard', () => {
  let router: Router;
  let loggedIn: boolean;

  beforeEach(() => {
    loggedIn = false;

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: Auth,
          useValue: {
            isLoggedIn: () => loggedIn
          }
        }
      ]
    });

    router = TestBed.inject(Router);
  });

  function runGuard(url: string) {
    return TestBed.runInInjectionContext(() =>
      authGuard(
        {} as ActivatedRouteSnapshot,
        { url } as RouterStateSnapshot
      )
    );
  }

  it('allows authenticated users to access protected routes', () => {
    loggedIn = true;
    expect(runGuard('/cart')).toBe(true);
  });

  it('redirects logged-out users to login with returnUrl', () => {
    loggedIn = false;
    const result = runGuard('/cart') as UrlTree;
    expect(router.serializeUrl(result)).toBe('/login?returnUrl=%2Fcart');
  });
});
