import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { Category, CategoryService } from './category';

describe('CategoryService', () => {
  let service: CategoryService;
  let httpMock: HttpTestingController;
  const apiUrl = 'http://localhost:5126/api/Categories';

  const sampleCategory: Category = {
    categoryId: 2,
    categoryName: 'Electronics',
    description: 'Electronic devices'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });

    service = TestBed.inject(CategoryService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('gets all categories', () => {
    service.getCategories().subscribe(res => expect(res).toEqual([sampleCategory]));
    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('GET');
    req.flush([sampleCategory]);
  });

  it('gets category by ID', () => {
    service.getCategoryById(2).subscribe(res => expect(res).toEqual(sampleCategory));
    const req = httpMock.expectOne(`${apiUrl}/2`);
    expect(req.request.method).toBe('GET');
    req.flush(sampleCategory);
  });

  it('adds, updates, and deletes a category', () => {
    service.addCategory(sampleCategory).subscribe(res => expect(res).toBe('Created'));
    const postReq = httpMock.expectOne(apiUrl);
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body).toEqual(sampleCategory);
    postReq.flush('Created');

    service.updateCategory(2, sampleCategory).subscribe(res => expect(res).toBe('Updated'));
    const putReq = httpMock.expectOne(`${apiUrl}/2`);
    expect(putReq.request.method).toBe('PUT');
    putReq.flush('Updated');

    service.deleteCategory(2).subscribe(res => expect(res).toBe('Deleted'));
    const delReq = httpMock.expectOne(`${apiUrl}/2`);
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush('Deleted');
  });
});
