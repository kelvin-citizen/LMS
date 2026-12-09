"use client";

import { Button } from "@/components/admin/ui";

/** Opens the browser's print dialog (save as PDF from there). */
export default function PrintButton({ label = "Print" }: { label?: string }) {
  return (
    <Button variant="outline" icon="download" onClick={() => window.print()} className="print:hidden">
      {label}
    </Button>
  );
}
