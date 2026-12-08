import { escapeLikePattern } from './escape-like-pattern';

describe('escapeLikePattern testing', () => {
  it('should keep plain text unchanged', () => {
    expect(escapeLikePattern('лендинг')).toBe('лендинг');
  });

  it('should escape percent, underscore and backslash', () => {
    expect(escapeLikePattern('100%')).toBe('100\\%');
    expect(escapeLikePattern('a_b')).toBe('a\\_b');
    expect(escapeLikePattern('a\\b')).toBe('a\\\\b');
    expect(escapeLikePattern('%_\\')).toBe('\\%\\_\\\\');
  });
});
