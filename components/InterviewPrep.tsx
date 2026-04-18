"use client";

import { useState } from "react";

interface InterviewPrepProps {
  onComplete: () => void;
}

const checklistItems = [
  "주변 환경이 조용한가요?",
  "마이크가 정상적으로 작동하나요?",
  "면접 진행 중 자리를 비우지 않겠습니다.",
];

export default function InterviewPrep({ onComplete }: InterviewPrepProps) {
  const [checked, setChecked] = useState<boolean[]>(
    new Array(checklistItems.length).fill(false)
  );

  const allChecked = checked.every(Boolean);

  function toggle(index: number) {
    setChecked((prev) => prev.map((v, i) => (i === index ? !v : v)));
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-gray-100 p-8 flex flex-col gap-8">
        {/* 헤더 */}
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-gray-900">면접 준비</h1>
          <p className="text-sm text-gray-500">
            면접을 시작하기 전에 아래 항목을 확인해 주세요.
          </p>
        </div>

        {/* 체크리스트 */}
        <div className="flex flex-col gap-3">
          {checklistItems.map((label, index) => (
            <label
              key={index}
              className={`flex items-center gap-3 rounded-xl px-5 py-4 border cursor-pointer transition-colors ${
                checked[index]
                  ? "bg-blue-50 border-blue-200"
                  : "bg-gray-50 border-gray-100 hover:bg-gray-100"
              }`}
            >
              <input
                type="checkbox"
                checked={checked[index]}
                onChange={() => toggle(index)}
                className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 accent-blue-600 shrink-0"
              />
              <span
                className={`text-sm leading-snug ${
                  checked[index]
                    ? "text-blue-700 font-medium"
                    : "text-gray-700"
                }`}
              >
                {label}
              </span>
            </label>
          ))}
        </div>

        {/* 면접 시작 버튼 */}
        <button
          onClick={onComplete}
          disabled={!allChecked}
          className="w-full py-4 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 active:bg-blue-800 disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
        >
          면접 시작
        </button>
      </div>
    </div>
  );
}
