import {
  registerDecorator,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

@ValidatorConstraint({ name: 'isSelectQuery', async: false })
export class IsSelectQueryConstraint implements ValidatorConstraintInterface {
  validate(query: unknown): boolean {
    if (typeof query !== 'string') return false;
    // Semicolons are never required in a single SELECT — reject to block multi-statement injection
    if (query.includes(';')) return false;
    return /^\s*(SELECT|WITH)\s/i.test(query);
  }

  defaultMessage(): string {
    return 'Only SELECT queries are supported. Semicolons and non-SELECT statements are not allowed';
  }
}

export function IsSelectQuery(options?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName,
      options,
      constraints: [],
      validator: IsSelectQueryConstraint,
    });
  };
}
