"use client";

import { useState } from "react";
import PhoneKeypad from "./ui/PhoneKeypad";
import Modal from "./ui/Modal";

interface RegistrationFormProps {
  onComplete: () => void;
}

function formatPhone(digits: string): string {
  const d = digits.replace(/\D/g, "");
  if (d.length <= 3) return d;
  if (d.length <= 7) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7, 11)}`;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPhone(digits: string): boolean {
  return digits.length >= 10 && digits.length <= 11;
}

export default function RegistrationForm({ onComplete }: RegistrationFormProps) {
  const [email, setEmail] = useState("");
  const [phoneDigits, setPhoneDigits] = useState("");
  const [emailError, setEmailError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(false);
  const [registered, setRegistered] = useState(false);

  const formattedPhone = formatPhone(phoneDigits);

  function handleKeyInput(key: string) {
    if (!/\d/.test(key)) return;
    if (phoneDigits.length >= 11) return;
    setPhoneDigits((prev) => prev + key);
  }

  function handleDelete() {
    setPhoneDigits((prev) => prev.slice(0, -1));
  }

  function handleEmailBlur() {
    if (email && !isValidEmail(email)) {
      setEmailError("올바른 이메일 형식을 입력해주세요.");
    } else {
      setEmailError("");
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setEmailError("올바른 이메일 형식을 입력해주세요.");
      return;
    }
    if (!isValidPhone(phoneDigits)) return;

    localStorage.setItem("user", JSON.stringify({ email, phone: formattedPhone }));
    setShowModal(true);
  }

  async function handleConfirm() {
    if (sending) return;
    setSendError(false);
    setSending(true);
    try {
      const res = await fetch("https://hook.eu1.make.com/doowd5n5usorbe198dismerfegy1eckr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, phone: formattedPhone }),
      });
      const data = await res.json();
      if (data?.result === "success") {
        setShowModal(false);
        setRegistered(true);
      } else {
        setSendError(true);
      }
    } catch {
      setSendError(true);
    } finally {
      setSending(false);
    }
  }

  const canSubmit = isValidEmail(email) && isValidPhone(phoneDigits);

  // 등록완료 화면
  if (registered) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-gray-100 p-10 flex flex-col items-center gap-6">
          <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center">
            <svg className="w-8 h-8 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div className="flex flex-col items-center gap-2">
            <h2 className="text-2xl font-bold text-gray-900">등록완료</h2>
            <p className="text-sm text-gray-500 text-center">음성 테스트를 시작합니다.</p>
          </div>
          <button
            onClick={onComplete}
            className="w-full py-4 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 active:bg-blue-800 transition-colors"
          >
            다음으로
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-gray-100 p-8 flex flex-col gap-8">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold text-gray-900">AI 음성 면접</h1>
            <p className="text-sm text-gray-500">면접 시작을 위해 정보를 입력해주세요.</p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-700" htmlFor="email">
                이메일
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError("");
                }}
                onBlur={handleEmailBlur}
                placeholder="example@email.com"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-gray-900 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              />
              {emailError && <p className="text-xs text-red-500">{emailError}</p>}
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-700">전화번호</label>
              <div className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-gray-900 text-sm min-h-[48px] flex items-center">
                {formattedPhone || <span className="text-gray-400">키패드로 입력해주세요</span>}
              </div>
              <div className="mt-2">
                <PhoneKeypad onInput={handleKeyInput} onDelete={handleDelete} />
              </div>
            </div>

            <button
              type="submit"
              disabled={!canSubmit}
              className="w-full py-4 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 active:bg-blue-800 disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
            >
              등록하기
            </button>
          </form>
        </div>
      </div>

      {showModal && (
        <Modal
          message={
            sendError
              ? "전송에 실패했습니다. 다시 시도해주세요."
              : sending
              ? "등록 중입니다..."
              : "입력하신 정보로 등록하시겠습니까?"
          }
          confirmLabel={sendError ? "다시 시도" : sending ? null : "확인"}
          onConfirm={handleConfirm}
        />
      )}
    </>
  );
}
