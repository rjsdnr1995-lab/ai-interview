"use client";

import { useState, useEffect } from "react";

interface InterviewResultProps {
  onReset: () => void;
}

interface Category {
  name: string;
  score: number;
  comment: string;
}

interface Evaluation {
  overall_score: number;
  categories: Category[];
  strengths: string[];
  improvements: string[];
  tip: string;
}

function ScoreBar({ score, label }: { score: number; label: string }) {
  const color =
    score >= 80 ? "bg-green-500" : score >= 60 ? "bg-yellow-500" : "bg-red-500";
  const textColor =
    score >= 80 ? "text-green-700" : score >= 60 ? "text-yellow-700" : "text-red-700";

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-700">{label}</span>
        <span className={`text-sm font-bold ${textColor}`}>{score}점</span>
      </div>
      <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-1000 ${color}`}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}

function OverallScore({ score }: { score: number }) {
  const color =
    score >= 80
      ? "from-green-400 to-green-600"
      : score >= 60
        ? "from-yellow-400 to-yellow-600"
        : "from-red-400 to-red-600";
  const grade =
    score >= 90
      ? "A+"
      : score >= 80
        ? "A"
        : score >= 70
          ? "B+"
          : score >= 60
            ? "B"
            : score >= 50
              ? "C"
              : "D";

  return (
    <div className="flex flex-col items-center gap-2 py-4">
      <div
        className={`w-24 h-24 rounded-full bg-gradient-to-br ${color} flex items-center justify-center shadow-lg`}
      >
        <span className="text-3xl font-bold text-white">{grade}</span>
      </div>
      <p className="text-2xl font-bold text-gray-900">{score}점</p>
      <p className="text-sm text-gray-500">종합 평가</p>
    </div>
  );
}

export default function InterviewResult({ onReset }: InterviewResultProps) {
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchEvaluation() {
      try {
        const interviews: { question: string; answer: string }[] = JSON.parse(
          localStorage.getItem("interview") || "[]"
        );

        if (interviews.length === 0) {
          setError("면접 데이터가 없습니다.");
          setIsLoading(false);
          return;
        }

        const interviewlog = interviews
          .map((item) => `질문: ${item.question}\n답변: ${item.answer}`)
          .join("\n\n");

        const res = await fetch("/api/evaluate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ interviewlog }),
        });

        if (!res.ok) throw new Error("평가 생성 실패");
        const data = await res.json();
        setEvaluation(data);
      } catch {
        setError("평가를 불러오는 데 실패했습니다.");
      } finally {
        setIsLoading(false);
      }
    }

    fetchEvaluation();
  }, []);

  function handleReset() {
    localStorage.removeItem("interview");
    localStorage.removeItem("currentStep");
    onReset();
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-gray-100 p-8 flex flex-col items-center gap-6">
          <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
          <div className="flex flex-col items-center gap-2">
            <p className="text-lg font-semibold text-gray-900">면접 결과를 분석하고 있습니다</p>
            <p className="text-sm text-gray-500">잠시만 기다려주세요...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !evaluation) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-gray-100 p-8 flex flex-col gap-6">
          <div className="bg-red-50 rounded-xl px-5 py-4">
            <p className="text-sm text-red-600">{error || "알 수 없는 오류"}</p>
          </div>
          <button
            onClick={handleReset}
            className="w-full py-4 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 transition-colors"
          >
            처음으로 돌아가기
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-gray-100 p-8 flex flex-col gap-6">
        {/* 헤더 */}
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-gray-900">면접 결과</h1>
          <p className="text-sm text-gray-500">AI 면접관의 종합 평가입니다.</p>
        </div>

        {/* 종합 점수 */}
        <OverallScore score={evaluation.overall_score} />

        {/* 항목별 점수 */}
        <div className="flex flex-col gap-3">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
            항목별 평가
          </p>
          <div className="flex flex-col gap-4 bg-gray-50 rounded-xl px-5 py-4 border border-gray-100">
            {evaluation.categories.map((cat, i) => (
              <div key={i} className="flex flex-col gap-2">
                <ScoreBar score={cat.score} label={cat.name} />
                <p className="text-xs text-gray-500 leading-relaxed pl-1">{cat.comment}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 강점 */}
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium text-green-600 uppercase tracking-wide">
            잘한 점
          </p>
          <div className="bg-green-50 rounded-xl px-5 py-4 border border-green-100">
            <ul className="flex flex-col gap-2">
              {evaluation.strengths.map((s, i) => (
                <li key={i} className="text-sm text-green-800 leading-relaxed flex gap-2">
                  <span className="shrink-0">+</span>
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* 개선점 */}
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium text-orange-600 uppercase tracking-wide">
            개선할 점
          </p>
          <div className="bg-orange-50 rounded-xl px-5 py-4 border border-orange-100">
            <ul className="flex flex-col gap-2">
              {evaluation.improvements.map((s, i) => (
                <li key={i} className="text-sm text-orange-800 leading-relaxed flex gap-2">
                  <span className="shrink-0">-</span>
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* 한줄 팁 */}
        <div className="bg-blue-50 rounded-xl px-5 py-4 border border-blue-100">
          <p className="text-xs font-medium text-blue-600 uppercase tracking-wide mb-2">
            면접 코치의 조언
          </p>
          <p className="text-sm text-blue-800 leading-relaxed font-medium">
            {evaluation.tip}
          </p>
        </div>

        {/* 처음으로 */}
        <button
          onClick={handleReset}
          className="w-full py-4 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 active:bg-blue-800 transition-colors"
        >
          처음으로 돌아가기
        </button>
      </div>
    </div>
  );
}
