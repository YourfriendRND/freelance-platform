import { applyKnownViewsCount } from '@freelance-platform/client-state';
import { createMockTaskResponse } from '@freelance-platform/shared-mock';

describe('applyKnownViewsCount function testing', () => {
  const listedTask = createMockTaskResponse({ viewsCount: 2 });
  const otherTask = createMockTaskResponse({
    id: '2c8e1a97-0a01-4b62-8d11-7e9f0a1b2c02',
    viewsCount: 4,
  });
  const tasks = [listedTask, otherTask];

  it('should replace a lower list count with the known count', () => {
    const result = applyKnownViewsCount(tasks, { [listedTask.id]: 7 });

    expect(result[0]?.viewsCount).toBe(7);
    expect(result[1]).toBe(otherTask);
  });

  it('should keep a higher list count', () => {
    const result = applyKnownViewsCount(tasks, { [listedTask.id]: 1 });

    expect(result).toEqual(tasks);
    expect(result[0]).toBe(listedTask);
  });

  it('should leave tasks unchanged when the id is absent from the dictionary', () => {
    const result = applyKnownViewsCount(tasks, {
      '9c8e1a97-0a01-4b62-8d11-7e9f0a1b2c09': 20,
    });

    expect(result).toEqual(tasks);
    expect(result[0]).toBe(listedTask);
    expect(result[1]).toBe(otherTask);
  });

  it('should leave tasks unchanged for an empty dictionary', () => {
    const result = applyKnownViewsCount(tasks, {});

    expect(result).toEqual(tasks);
    expect(result[0]).toBe(listedTask);
    expect(result[1]).toBe(otherTask);
  });
});
