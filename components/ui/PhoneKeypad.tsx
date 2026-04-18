"use client";

interface PhoneKeypadProps {
  onInput: (value: string) => void;
  onDelete: () => void;
}

const rows = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  ["*", "0", "#"],
];

export default function PhoneKeypad({ onInput, onDelete }: PhoneKeypadProps) {
  return (
    <div className="w-full max-w-xs mx-auto flex flex-col gap-3">
      {rows.map((row, i) => (
        <div key={i} className="grid grid-cols-3 gap-3">
          {row.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => onInput(key)}
              className="h-14 rounded-xl bg-gray-100 text-gray-800 text-xl font-medium hover:bg-gray-200 active:bg-gray-300 transition-colors"
            >
              {key}
            </button>
          ))}
        </div>
      ))}
      <button
        type="button"
        onClick={onDelete}
        className="h-14 rounded-xl bg-gray-100 text-gray-500 text-2xl font-medium hover:bg-gray-200 active:bg-gray-300 transition-colors"
      >
        ⌫
      </button>
    </div>
  );
}
