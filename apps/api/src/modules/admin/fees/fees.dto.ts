import { z } from 'zod';
import { id, isoDate, optionalText, page, pageSize, required } from '../../../common/zod.pipe';

export const paymentMethod = z.enum(['cash', 'mobile_money', 'bank_transfer']);

/** GET /admin/fees/summary?termId and GET /admin/fees/schedule?termId */
export const feesTermQuery = z.object({ termId: id.optional() });

/** GET /admin/fees/balances?termId&classId&feeStatus&q */
export const listBalances = z.object({
  termId: id.optional(),
  classId: id.optional(),
  feeStatus: z.enum(['paid', 'part_paid', 'owing']).optional(),
  q: z.string().trim().max(100).optional(),
});

/** GET /admin/payments?termId&classId&studentId&method&includeVoided&q&page&pageSize */
export const listPayments = z.object({
  termId: id.optional(),
  classId: id.optional(),
  studentId: id.optional(),
  method: paymentMethod.optional(),
  includeVoided: z.coerce.boolean().default(false),
  q: z.string().trim().max(100).optional(),
  page,
  pageSize,
});

/** POST /admin/payments */
export const recordPayment = z
  .object({
    studentId: id,
    termId: id.optional(),
    /** In pesewas: GHS 1,250.50 → 125050. */
    amountPesewas: z.coerce.number().int().min(1, 'Enter an amount').max(100_000_000),
    method: paymentMethod,
    transactionRef: optionalText(80),
    paidOn: isoDate.optional(),
  })
  .refine((p) => p.method === 'cash' || !!p.transactionRef, { message: 'Enter the transaction reference', path: ['transactionRef'] });

/** POST /admin/payments/:id/void */
export const voidPayment = z.object({ reason: required(300) });

/** PUT /admin/fees/schedule */
export const setFeeSchedule = z.object({
  termId: id.optional(),
  amounts: z.array(z.object({ level: z.enum(['creche_nursery', 'kindergarten', 'primary', 'jhs']), amountPesewas: z.coerce.number().int().min(0).max(100_000_000) })).min(1).max(4),
});

/** PATCH /admin/fees/students/:studentId */
export const setStudentFee = z.object({ termId: id.optional(), amountPesewas: z.coerce.number().int().min(0).max(100_000_000), discountNote: optionalText(300) });
