"use client";

import { useState } from "react";
import Drawer from "@/components/admin/Drawer";
import FormError from "@/components/admin/FormError";
import Toast from "@/components/admin/Toast";
import { Button, Field, inputCls } from "@/components/admin/ui";
import { useApiAction } from "@/components/admin/useApiAction";
import { feesService } from "@/services";

/** Void a recorded payment, with a reason. It stays on record, marked void. Administrators only. */
export default function VoidPaymentButton({ paymentId, receiptNo }: { paymentId: string; receiptNo: string }) {
  const [open, setOpen] = useState(false);
  const { run, pending, error, fieldErrors, toast, setToast, clearError } = useApiAction();

  return (
    <>
      <Button
        variant="outline"
        icon="x"
        onClick={() => {
          clearError();
          setOpen(true);
        }}
      >
        Void payment
      </Button>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title={`Void ${receiptNo}`}
        description="The payment stays on record, marked void, and the learner's balance goes back up."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="void-payment" disabled={pending}>
              {pending ? "Voiding…" : "Void payment"}
            </Button>
          </>
        }
      >
        <form
          id="void-payment"
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const reason = String(new FormData(e.currentTarget).get("reason") ?? "").trim();
            const done = await run(() => feesService.voidPayment(paymentId, reason), { success: "Payment voided" });
            if (done) setOpen(false);
          }}
        >
          <Field label="Reason" hint={fieldErrors.reason ?? "e.g. Entered twice, wrong learner, cheque bounced."}>
            <textarea required name="reason" rows={3} maxLength={300} className={inputCls} />
          </Field>
          <FormError message={error} />
        </form>
      </Drawer>
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
