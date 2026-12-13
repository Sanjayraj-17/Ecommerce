import { HttpErrorResponse } from '@angular/common/http';

export function getFriendlyErrorMessage(
  error: unknown,
  fallbackMessage = 'Something went wrong. Please try again.'
): string {
  if (!(error instanceof HttpErrorResponse)) {
    return fallbackMessage;
  }

  if (error.status === 0) {
    return 'Unable to connect to the server. Please check your connection and try again.';
  }

  const serverMessage = extractSafeServerMessage(error);

  switch (error.status) {
    case 400:
      return serverMessage || 'Invalid request. Please check your details and try again.';
    case 401:
      return 'Your session has expired or your credentials are invalid. Please sign in again.';
    case 403:
      return 'You do not have permission to perform this action.';
    case 404:
      return serverMessage || 'The requested item was not found.';
    case 409:
      return serverMessage || 'This action conflicts with existing data.';
    default:
      if (error.status >= 500) {
        return 'A server error occurred. Please try again later.';
      }
      return serverMessage || fallbackMessage;
  }
}

function extractSafeServerMessage(error: HttpErrorResponse): string | null {
  const payload = error.error;
  let candidate: string | null = null;

  if (typeof payload === 'string') {
    candidate = payload.trim();
  } else if (payload && typeof payload === 'object' && typeof (payload as { message?: unknown }).message === 'string') {
    candidate = ((payload as { message: string }).message).trim();
  }

  if (!candidate || candidate.length > 200) {
    return null;
  }

  // Avoid exposing raw server stack traces or HTML error pages
  if (candidate.includes('Exception') || candidate.includes('<!DOCTYPE') || candidate.includes('<html')) {
    return null;
  }

  return candidate;
}
