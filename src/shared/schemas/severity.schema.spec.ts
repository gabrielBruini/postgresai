import { SeveritySchema } from './severity.schema';

describe('SeveritySchema', () => {
  it('accepts canonical uppercase values', () => {
    expect(SeveritySchema.parse('HIGH')).toBe('HIGH');
    expect(SeveritySchema.parse('CRITICAL')).toBe('CRITICAL');
  });

  it('normalizes lowercase and surrounding whitespace', () => {
    expect(SeveritySchema.parse('high')).toBe('HIGH');
    expect(SeveritySchema.parse('  Medium ')).toBe('MEDIUM');
  });

  it('extracts the first level from pipe-delimited placeholder echoes', () => {
    expect(SeveritySchema.parse('MEDIUM|LOW')).toBe('MEDIUM');
    expect(SeveritySchema.parse('LOW|MEDIUM|HIGH|CRITICAL')).toBe('LOW');
  });

  it('strips trailing noise', () => {
    expect(SeveritySchema.parse('HIGH (500ms)')).toBe('HIGH');
  });

  it('falls back to MEDIUM for unknown or non-string values', () => {
    expect(SeveritySchema.parse('warning')).toBe('MEDIUM');
    expect(SeveritySchema.parse(42)).toBe('MEDIUM');
    expect(SeveritySchema.parse(null)).toBe('MEDIUM');
  });
});
