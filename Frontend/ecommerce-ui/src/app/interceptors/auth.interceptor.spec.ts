import { TestBed } from '@angular/core/testing';
import {
  HttpClient,
  HttpHeaders,
  provideHttpClient,
  withInterceptors
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()
      ]
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('adds Authorization Bearer token when a valid token exists', () => {
    localStorage.setItem('authToken', 'valid-jwt-token');

    http.get('http://localhost:5126/api/Cart').subscribe();

    const req = httpMock.expectOne('http://localhost:5126/api/Cart');
    expect(req.request.headers.get('Authorization')).toBe('Bearer valid-jwt-token');
    req.flush({});
  });

  it('does not add Authorization header for empty or invalid tokens', () => {
    localStorage.setItem('authToken', '   ');
    http.get('http://localhost:5126/api/Products').subscribe();
    const emptyReq = httpMock.expectOne('http://localhost:5126/api/Products');
    expect(emptyReq.request.headers.has('Authorization')).toBe(false);
    emptyReq.flush([]);

    localStorage.setItem('authToken', 'undefined');
    http.get('http://localhost:5126/api/Products').subscribe();
    const undefinedReq = httpMock.expectOne('http://localhost:5126/api/Products');
    expect(undefinedReq.request.headers.has('Authorization')).toBe(false);
    undefinedReq.flush([]);
  });

  it('preserves existing request headers when adding Authorization', () => {
    localStorage.setItem('authToken', 'valid-jwt-token');
    const headers = new HttpHeaders({
      'X-Custom-Header': 'ShopEase',
      Accept: 'application/json'
    });

    http.get('http://localhost:5126/api/Cart', { headers }).subscribe();

    const req = httpMock.expectOne('http://localhost:5126/api/Cart');
    expect(req.request.headers.get('Authorization')).toBe('Bearer valid-jwt-token');
    expect(req.request.headers.get('X-Custom-Header')).toBe('ShopEase');
    expect(req.request.headers.get('Accept')).toBe('application/json');
    req.flush({});
  });

  it('clears stored auth data and propagates 401 on protected endpoints', () => {
    localStorage.setItem('authToken', 'stale-jwt-token');
    localStorage.setItem('userRole', 'Customer');
    let receivedStatus: number | undefined;

    http.get('http://localhost:5126/api/Cart').subscribe({
      error: (err) => {
        receivedStatus = err.status;
      }
    });

    const req = httpMock.expectOne('http://localhost:5126/api/Cart');
    req.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(receivedStatus).toBe(401);
    expect(localStorage.getItem('authToken')).toBeNull();
    expect(localStorage.getItem('userRole')).toBeNull();
  });
});
