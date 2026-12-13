import { TestBed } from '@angular/core/testing';
import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { vi } from 'vitest';
import { getFriendlyErrorMessage } from '../utils/http-error';
import {
  errorInterceptor,
  resetErrorDeduplicationForTests
} from './error.interceptor';

describe('errorInterceptor and getFriendlyErrorMessage', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    resetErrorDeduplicationForTests();

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting()
      ]
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('maps HTTP 400, 401, 403, 404, 409, 500, and network 0 to safe messages', () => {
    expect(getFriendlyErrorMessage(new HttpErrorResponse({ status: 0 })))
      .toContain('Unable to connect');
    expect(getFriendlyErrorMessage(new HttpErrorResponse({ status: 400, error: { message: 'Invalid quantity.' } })))
      .toBe('Invalid quantity.');
    expect(getFriendlyErrorMessage(new HttpErrorResponse({ status: 401 })))
      .toContain('session has expired');
    expect(getFriendlyErrorMessage(new HttpErrorResponse({ status: 403 })))
      .toContain('permission');
    expect(getFriendlyErrorMessage(new HttpErrorResponse({ status: 404 })))
      .toContain('not found');
    expect(getFriendlyErrorMessage(new HttpErrorResponse({ status: 409, error: 'Already exists.' })))
      .toBe('Already exists.');
    expect(getFriendlyErrorMessage(new HttpErrorResponse({ status: 500, error: 'NullReferenceException at line 42' })))
      .toBe('A server error occurred. Please try again later.');
  });

  it('hides HTML error pages and raw Exception details', () => {
    const htmlError = new HttpErrorResponse({
      status: 500,
      error: '<!DOCTYPE html><html><body>Stack trace</body></html>'
    });
    expect(getFriendlyErrorMessage(htmlError))
      .toBe('A server error occurred. Please try again later.');

    const exceptionError = new HttpErrorResponse({
      status: 400,
      error: 'System.InvalidOperationException: Sensitive DB detail'
    });
    expect(getFriendlyErrorMessage(exceptionError))
      .toBe('Invalid request. Please check your details and try again.');
  });

  it('deduplicates identical rapid error logs and rethrows HttpErrorResponse', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const statuses: number[] = [];

    http.get('http://localhost:5126/api/Products').subscribe({
      error: (err: HttpErrorResponse) => statuses.push(err.status)
    });
    httpMock.expectOne('http://localhost:5126/api/Products')
      .flush('Server error', { status: 500, statusText: 'Server Error' });

    http.get('http://localhost:5126/api/Products').subscribe({
      error: (err: HttpErrorResponse) => statuses.push(err.status)
    });
    httpMock.expectOne('http://localhost:5126/api/Products')
      .flush('Server error', { status: 500, statusText: 'Server Error' });

    expect(statuses).toEqual([500, 500]);
    expect(consoleSpy).toHaveBeenCalledTimes(1);
    consoleSpy.mockRestore();
  });
});
