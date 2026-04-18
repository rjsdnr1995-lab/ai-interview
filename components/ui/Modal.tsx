"use client";

interface ModalProps {
  message: string;
  onConfirm: () => void;
  confirmLabel?: string | null;
}

export default function Modal({ message, onConfirm, confirmLabel = "확인" }: ModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-sm mx-4 flex flex-col items-center gap-6">
        <p className="text-center text-gray-800 text-base leading-relaxed">{message}</p>
        {confirmLabel && (
          <button
            onClick={onConfirm}
            className="w-full py-3 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 active:bg-blue-800 transition-colors"
          >
            {confirmLabel}
          </button>
        )}
      </div>
    </div>
  );
}
