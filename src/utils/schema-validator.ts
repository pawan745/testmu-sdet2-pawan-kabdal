import Ajv, { ErrorObject, JSONSchemaType } from 'ajv';
import addFormats from 'ajv-formats';

/**
 * Schema validation for API responses.
 *
 * Why this matters:
 * Asserting `response.status === 200` and `body.id !== undefined` is fragile.
 * The contract is the schema. If the API adds/removes/renames fields,
 * the schema fails fast with a clear diff, not "test passed but my assertion is wrong."
 */

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);

export interface ValidationResult {
  valid: boolean;
  errors: ErrorObject[] | null;
  errorMessage?: string;
}

export function validateSchema<T>(
  schema: object | JSONSchemaType<T>,
  data: unknown
): ValidationResult {
  const validate = ajv.compile(schema);
  const valid = validate(data);

  if (valid) {
    return { valid: true, errors: null };
  }

  const errors = validate.errors ?? [];
  const errorMessage = errors
    .map((e) => `  - ${e.instancePath || '<root>'}: ${e.message} (${JSON.stringify(e.params)})`)
    .join('\n');

  return {
    valid: false,
    errors,
    errorMessage: `Schema validation failed:\n${errorMessage}`,
  };
}
