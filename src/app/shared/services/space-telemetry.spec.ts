import { TestBed } from '@angular/core/testing';
import { SpaceTelemetry } from './space-telemetry';

describe('SpaceTelemetry', () => {
  let service: SpaceTelemetry;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SpaceTelemetry);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
