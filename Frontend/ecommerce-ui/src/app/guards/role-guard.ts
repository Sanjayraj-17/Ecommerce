
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../services/auth';

export const roleGuard: CanActivateFn = (route, state) => {

  const auth = inject(Auth);
  const router = inject(Router);

  // Check whether the user is logged in
  if (!auth.isLoggedIn()) {
    return router.createUrlTree(['/login']);
  }

  // Get the user's role
  const userRole = auth.getUserRole()?.trim().toLowerCase();

  // Get the required role from route configuration
  const requiredRole =
    typeof route.data?.['role'] === 'string'
      ? route.data['role'].trim().toLowerCase()
      : '';

  // Check whether the user has the required role
  if (userRole && requiredRole && userRole === requiredRole) {
    return true;
  }

  // Redirect unauthorized users to home
  return router.createUrlTree(['/']);
};
