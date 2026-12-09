import type { z } from 'zod';
import type { feesTermQuery, listBalances, listPayments, recordPayment, setFeeSchedule, setStudentFee, voidPayment } from '../modules/admin/fees/fees.dto';

export type FeesTermQuery = z.infer<typeof feesTermQuery>;
export type ListBalances = z.infer<typeof listBalances>;
export type ListPayments = z.infer<typeof listPayments>;
export type RecordPayment = z.infer<typeof recordPayment>;
export type VoidPayment = z.infer<typeof voidPayment>;
export type SetFeeSchedule = z.infer<typeof setFeeSchedule>;
export type SetStudentFee = z.infer<typeof setStudentFee>;
