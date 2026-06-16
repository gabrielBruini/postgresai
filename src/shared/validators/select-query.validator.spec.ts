import { IsSelectQueryConstraint } from './select-query.validator';

describe('IsSelectQueryConstraint', () => {
  let constraint: IsSelectQueryConstraint;

  beforeEach(() => {
    constraint = new IsSelectQueryConstraint();
  });

  describe('valid queries', () => {
    it('should accept a simple SELECT', () => {
      expect(constraint.validate('SELECT * FROM users')).toBe(true);
    });

    it('should accept SELECT with WHERE clause', () => {
      expect(constraint.validate('SELECT id, name FROM users WHERE id = $1')).toBe(true);
    });

    it('should accept SELECT with JOIN', () => {
      expect(
        constraint.validate(
          'SELECT o.id FROM orders o JOIN users u ON o.user_id = u.id',
        ),
      ).toBe(true);
    });

    it('should accept a CTE (WITH)', () => {
      expect(
        constraint.validate(
          'WITH recent AS (SELECT * FROM orders WHERE created_at > NOW()) SELECT * FROM recent',
        ),
      ).toBe(true);
    });

    it('should accept SELECT with leading whitespace', () => {
      expect(constraint.validate('  SELECT 1')).toBe(true);
    });
  });

  describe('rejected queries', () => {
    it('should reject DROP TABLE', () => {
      expect(constraint.validate('DROP TABLE users')).toBe(false);
    });

    it('should reject INSERT', () => {
      expect(constraint.validate('INSERT INTO users VALUES (1)')).toBe(false);
    });

    it('should reject UPDATE', () => {
      expect(constraint.validate('UPDATE users SET name = $1')).toBe(false);
    });

    it('should reject DELETE', () => {
      expect(constraint.validate('DELETE FROM users')).toBe(false);
    });

    it('should reject multi-statement injection via semicolon', () => {
      expect(
        constraint.validate('SELECT * FROM users; DROP TABLE users'),
      ).toBe(false);
    });

    it('should reject inline injection attempt', () => {
      expect(
        constraint.validate("SELECT * FROM users WHERE id = 1; DELETE FROM users--"),
      ).toBe(false);
    });

    it('should reject non-string values', () => {
      expect(constraint.validate(null)).toBe(false);
      expect(constraint.validate(123)).toBe(false);
    });
  });
});
