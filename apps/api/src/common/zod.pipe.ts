import { BadRequestException, type PipeTransform } from '@nestjs/common';
import { z } from 'zod';

/**
 * Validate and convert a request body or query string with a zod schema:
 *   @Body(new ZodPipe(createStudent)) body: z.infer<typeof createStudent>
 * Invalid input → 400 with one message per field.
 */
export class ZodPipe<T extends z.ZodType> implements PipeTransform<unknown, z.infer<T>> {
  constructor(private readonly schema: T) {}

  transform(value: unknown): z.infer<T> {
    const result = this.schema.safeParse(value ?? {});
    if (result.success) return result.data;
    throw new BadRequestException({
      message: 'Please check the highlighted fields.',
      errors: result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
  }
}

// Reusable field rules.
export const id = z.uuid();
export const isoDate = z.iso.date(); // "2026-12-07"
export const isoDateTime = z.iso.datetime({ offset: true });
export const trimmed = (max = 500) => z.string().trim().max(max);
export const required = (max = 500) => z.string().trim().min(1, 'Required').max(max);
export const optionalText = (max = 2000) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === '' ? null : v))
    .nullish();
/** Query-string page number / size. */
export const page = z.coerce.number().int().min(1).default(1);
export const pageSize = z.coerce.number().int().min(1).max(200).default(25);
/** Money from forms is entered in cedis; stored as pesewas. */
export const pesewas = z.coerce.number().int().min(0).max(100_000_000);
