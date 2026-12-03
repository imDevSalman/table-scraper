import { TestBed } from '@angular/core/testing';
import { Scrapper } from './scrapper';

describe('Scrapper', () => {
  let service: Scrapper;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Scrapper);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
