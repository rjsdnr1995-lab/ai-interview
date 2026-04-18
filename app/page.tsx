"use client";

import { useState, useEffect } from "react";
import RegistrationForm from "@/components/RegistrationForm";
import VoiceTest from "@/components/VoiceTest";
import InterviewPrep from "@/components/InterviewPrep";
import InterviewSession from "@/components/InterviewSession";
import InterviewResult from "@/components/InterviewResult";

type Step = "registration" | "voice-test" | "preparation" | "interview" | "complete";

function getInitialStep(): Step {
  if (typeof window === "undefined") return "registration";
  const saved = localStorage.getItem("currentStep") as Step | null;
  if (saved && ["registration", "voice-test", "preparation", "interview", "complete"].includes(saved)) {
    return saved;
  }
  return "registration";
}

export default function Home() {
  const [step, setStep] = useState<Step>("registration");
  const [mounted, setMounted] = useState(false);

  // 클라이언트 마운트 후 localStorage에서 step 복원
  useEffect(() => {
    setStep(getInitialStep());
    setMounted(true);
  }, []);

  // step 변경 시 localStorage에 저장
  useEffect(() => {
    if (mounted) {
      localStorage.setItem("currentStep", step);
    }
  }, [step, mounted]);

  function resetAll() {
    localStorage.removeItem("currentStep");
    localStorage.removeItem("interview");
    localStorage.removeItem("user");
    setStep("registration");
  }

  if (!mounted) return null;

  return (
    <>
      {/* 초기화 버튼 (등록 화면 제외) */}
      {step !== "registration" && (
        <button
          onClick={resetAll}
          className="fixed top-4 right-4 z-50 px-3 py-2 rounded-lg bg-white/80 backdrop-blur border border-gray-200 text-xs font-medium text-gray-500 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors shadow-sm"
        >
          처음으로
        </button>
      )}

      {step === "registration" && (
        <RegistrationForm onComplete={() => setStep("voice-test")} />
      )}
      {step === "voice-test" && (
        <VoiceTest onComplete={() => setStep("preparation")} />
      )}
      {step === "preparation" && (
        <InterviewPrep onComplete={() => setStep("interview")} />
      )}
      {step === "interview" && (
        <InterviewSession onComplete={() => setStep("complete")} />
      )}
      {step === "complete" && (
        <InterviewResult onReset={() => setStep("registration")} />
      )}
    </>
  );
}
