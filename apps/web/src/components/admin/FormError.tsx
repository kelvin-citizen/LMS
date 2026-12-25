import Icon from "@/components/ui/Icon";

/** The API's message for a failed save, shown above a form's buttons. */
export default function FormError({ message }: { message: string | null | undefined }) {
  if (!message) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 ring-1 ring-rose-200">
      <Icon name="x" className="mt-0.5 h-4 w-4 shrink-0" />
      {message}
    </p>
  );
}
