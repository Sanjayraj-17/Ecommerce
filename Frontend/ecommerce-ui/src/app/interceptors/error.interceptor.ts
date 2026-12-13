import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { getFriendlyErrorMessage } from '../utils/http-error';

let lastLoggedErrorKey = '';
let lastLoggedAt = 0;
const DUPLICATE_ERROR_WINDOW_MS = 2000;

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        const key = `${req.method}:${req.url}:${error.status}`;
        const now = Date.now();

        if (key !== lastLoggedErrorKey || now - lastLoggedAt > DUPLICATE_ERROR_WINDOW_MS) {
          lastLoggedErrorKey = key;
          lastLoggedAt = now;
          console.error(
            `HTTP ${error.status} on ${req.method} ${req.url}: ${getFriendlyErrorMessage(error)}`
          );
        }
      }

      return throwError(() => error);
    })
  );
};

export function resetErrorDeduplicationForTests(): void {
  lastLoggedErrorKey = '';
  lastLoggedAt = 0;
}
