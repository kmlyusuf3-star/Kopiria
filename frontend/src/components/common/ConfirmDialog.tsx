import { ReactNode } from "react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  children?: ReactNode;
  isLoading?: boolean;
  destructive?: boolean;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
  children,
  isLoading = false,
  destructive = false,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#160c07]/55 p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isLoading) onCancel();
      }}
    >
      <section
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="w-full max-w-md rounded-2xl border border-[#E5D7C6] bg-white p-6 shadow-2xl"
        role="dialog"
      >
        <h2 id="confirm-dialog-title" className="font-heading text-2xl font-bold text-[#24160F]">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#7C6A5E]">{description}</p>
        {children}
        <div className="mt-6 flex justify-end gap-3">
          <button
            className="h-10 rounded-full border border-[#E5D7C6] px-5 text-sm font-semibold text-[#5C341E] hover:bg-[#FAF4EB] disabled:opacity-50"
            disabled={isLoading}
            onClick={onCancel}
            type="button"
          >
            Kembali
          </button>
          <button
            className={`h-10 rounded-full px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${
              destructive ? "bg-red-700 hover:bg-red-800" : "bg-[#C85A17] hover:bg-[#B04C10]"
            }`}
            disabled={isLoading}
            onClick={() => void onConfirm()}
            type="button"
          >
            {isLoading ? "Menyimpan..." : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
