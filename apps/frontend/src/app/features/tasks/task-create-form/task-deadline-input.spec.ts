import { toTaskDeadlineInputValue } from './task-deadline-input';

describe('toTaskDeadlineInputValue function testing', () => {
  it('should keep the calendar date from an ISO string', () => {
    expect(toTaskDeadlineInputValue('2026-09-15T00:00:00.000Z')).toBe('2026-09-15');
    expect(toTaskDeadlineInputValue('2026-01-01T00:00:00.000Z')).toBe('2026-01-01');
  });

  it('should keep a date-only value', () => {
    expect(toTaskDeadlineInputValue('2026-09-15')).toBe('2026-09-15');
  });

  it('should ignore the time of day and keep the written date', () => {
    expect(toTaskDeadlineInputValue('2026-09-15T23:30:00.000Z')).toBe('2026-09-15');
  });

  it('should return an empty value for a date that does not exist', () => {
    expect(toTaskDeadlineInputValue('2026-02-31')).toBe('');
    expect(toTaskDeadlineInputValue('не дата')).toBe('');
  });
});
