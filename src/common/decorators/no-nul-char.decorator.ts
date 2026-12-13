import type { ValidationOptions } from 'class-validator';

import { buildMessage, ValidateBy } from 'class-validator';

const NO_NUL_CHAR = 'noNulChar';

/**
 * Rejects strings containing a NUL (`\u0000`) character, which PostgreSQL text
 * columns cannot store. Non-string values pass so `@IsString()` reports type errors.
 */
export const NoNulChar = (validationOptions?: ValidationOptions): PropertyDecorator =>
  ValidateBy(
    {
      name: NO_NUL_CHAR,
      validator: {
        defaultMessage: buildMessage(
          (eachPrefix) => `${eachPrefix}$property must not contain a NUL character`,
          validationOptions,
        ),
        validate: (value: unknown): boolean => typeof value !== 'string' || !value.includes('\u0000'),
      },
    },
    validationOptions,
  );
