import * as zod from "zod";

export interface ValidationErrors {
  formErrors: string[];
  fieldErrors: Partial<Record<string, string[]>>;
}

export type ValidationResult<DataType> =
  | {
      success: true;
      data: DataType;
    }
  | {
      success: false;
      errors: ValidationErrors;
    };

export function ValidateSchema<SchemaType extends zod.ZodType>(
  schema: SchemaType,
  payload: unknown,
): ValidationResult<zod.infer<SchemaType>> {
  const parsed = schema.safeParse(payload);

  if (!parsed.success) {
    const flattened = zod.flattenError(parsed.error);

    return {
      success: false,
      errors: {
        formErrors: flattened.formErrors,
        fieldErrors: flattened.fieldErrors,
      },
    };
  }

  return {
    success: true,
    data: parsed.data,
  };
}
