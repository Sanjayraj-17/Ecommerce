
import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { Auth } from '../services/auth';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth);
  const rawToken = auth.getToken();
  const token = rawToken?.trim();
  const hasValidToken = !!token && token !== 'null' && token !== 'undefined';

  const requestToSend = hasValidToken
    ? req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      })
    : req;

  return next(requestToSend).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        hasValidToken &&
        !req.url.includes('/api/Auth/')
      ) {
        auth.logout();
      }

      return throwError(() => error);
    })
  );
};
