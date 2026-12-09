import type { Id, Paged } from "@/types/api/common";
import { BaseService } from "../api/base-service";
import type {
  BalanceFilters,
  BalanceRow,
  FeeSchedule,
  FeeScheduleInput,
  FeesSummary,
  PaymentFilters,
  PaymentRow,
  Receipt,
  RecordPaymentInput,
  StudentFeeInput,
  StudentTermFee,
} from "@/types/api/fees";

/** Admin › Fees and payments. Needs the "fees" permission. All amounts are in pesewas. */
export class FeesService extends BaseService {
  async summary(termId?: Id): Promise<FeesSummary> {
    try {
      return await this.api.get<FeesSummary>("/admin/fees/summary", { query: { termId } });
    } catch (error) {
      throw this.fail(error, "Could not load the fees summary.");
    }
  }

  async balances(filters: BalanceFilters = {}): Promise<BalanceRow[]> {
    try {
      return await this.api.get<BalanceRow[]>("/admin/fees/balances", { query: { ...filters } });
    } catch (error) {
      throw this.fail(error, "Could not load the fee balances.");
    }
  }

  /** Set one learner's fee for the term, e.g. a discount. */
  async setStudentFee(studentId: Id, input: StudentFeeInput): Promise<StudentTermFee> {
    try {
      return await this.api.patch<StudentTermFee>(`/admin/fees/students/${studentId}`, input);
    } catch (error) {
      throw this.fail(error, "Could not save the learner's fee.");
    }
  }

  async schedule(termId?: Id): Promise<FeeSchedule> {
    try {
      return await this.api.get<FeeSchedule>("/admin/fees/schedule", { query: { termId } });
    } catch (error) {
      throw this.fail(error, "Could not load the fee schedule.");
    }
  }

  /** Set the fee per level. Learners without a discount are re-billed. */
  async saveSchedule(input: FeeScheduleInput): Promise<FeeSchedule> {
    try {
      return await this.api.put<FeeSchedule>("/admin/fees/schedule", input);
    } catch (error) {
      throw this.fail(error, "Could not save the fee schedule.");
    }
  }

  async payments(filters: PaymentFilters = {}): Promise<Paged<PaymentRow>> {
    try {
      return await this.api.get<Paged<PaymentRow>>("/admin/payments", { query: { ...filters } });
    } catch (error) {
      throw this.fail(error, "Could not load the payments.");
    }
  }

  /** Record a payment. Returns the receipt (with its RCT number). */
  async recordPayment(input: RecordPaymentInput): Promise<Receipt> {
    try {
      return await this.api.post<Receipt>("/admin/payments", input);
    } catch (error) {
      throw this.fail(error, "Could not record the payment.");
    }
  }

  async receipt(paymentId: Id): Promise<Receipt> {
    try {
      return await this.api.get<Receipt>(`/admin/payments/${paymentId}`);
    } catch (error) {
      throw this.fail(error, "Could not load the receipt.");
    }
  }

  /** Void a payment (it is never deleted). Administrators only, with a reason. */
  async voidPayment(paymentId: Id, reason: string): Promise<Receipt> {
    try {
      return await this.api.post<Receipt>(`/admin/payments/${paymentId}/void`, { reason });
    } catch (error) {
      throw this.fail(error, "Could not void the payment.");
    }
  }
}

export const feesService = new FeesService();
