"use client";

import { useState } from "react";

const DUMMY_INTERVIEW = `질문: 자기소개를 해주세요., 답변: 안녕하세요, 저는 홍길동입니다. 3년간 프론트엔드 개발자로 근무했습니다.
질문: 지원 동기를 말씀해주세요., 답변: 귀사의 기술 스택과 비전에 매력을 느껴 지원하게 되었습니다.
질문: 본인의 강점과 약점을 말씀해주세요., 답변: 강점은 빠른 학습 능력이고, 약점은 가끔 완벽주의적 성향이 있다는 점입니다.
질문: 관련 경험을 말씀해주세요., 답변: 이전 회사에서 React 기반 대시보드를 개발한 경험이 있습니다.
질문: 마지막으로 하고 싶은 말이 있으신가요?, 답변: 좋은 기회를 주시면 열심히 하겠습니다. 감사합니다.`;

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

export default function TestWebhook() {
  const [webhookStatus, setWebhookStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [webhookResponse, setWebhookResponse] = useState("");

  const [evalStatus, setEvalStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [evalError, setEvalError] = useState("");

  // 웹훅 전송 테스트
  async function sendWebhook() {
    setWebhookStatus("sending");
    setWebhookResponse("");
    try {
      const res = await fetch("/api/webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interviewlog: DUMMY_INTERVIEW, phone: "010-7756-6666" }),
      });
      const data = await res.json();
      setWebhookResponse(JSON.stringify(data, null, 2));
      setWebhookStatus(res.ok ? "success" : "error");
    } catch (err) {
      setWebhookResponse(String(err));
      setWebhookStatus("error");
    }
  }

  // 평가 생성 테스트
  async function runEvaluation() {
    setEvalStatus("loading");
    setEvaluation(null);
    setEvalError("");
    try {
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interviewlog: DUMMY_INTERVIEW }),
      });
      if (!res.ok) throw new Error("평가 생성 실패");
      const data = await res.json();
      setEvaluation(data);
      setEvalStatus("done");
    } catch (err) {
      setEvalError(String(err));
      setEvalStatus("error");
    }
  }

  // 웹훅 + 평가 동시 테스트
  async function sendAll() {
    await Promise.all([sendWebhook(), runEvaluation()]);
  }

  const scoreColor = (score: number) =>
    score >= 80 ? "text-green-700" : score >= 60 ? "text-yellow-700" : "text-red-700";
  const barColor = (score: number) =>
    score >= 80 ? "bg-green-500" : score >= 60 ? "bg-yellow-500" : "bg-red-500";

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-gray-100 p-8 flex flex-col gap-6">
        <h1 className="text-2xl font-bold text-gray-900">통합 테스트</h1>
        <p className="text-sm text-gray-500">더미 면접 데이터로 웹훅 전송 + AI 평가를 테스트합니다.</p>

        {/* 더미 데이터 미리보기 */}
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">더미 면접 데이터</p>
          <pre className="bg-gray-50 rounded-xl px-5 py-4 border border-gray-100 text-xs text-gray-700 whitespace-pre-wrap leading-relaxed overflow-auto max-h-40">
            {DUMMY_INTERVIEW}
          </pre>
        </div>

        {/* 버튼들 */}
        <div className="flex flex-col gap-3">
          <button
            onClick={sendAll}
            disabled={webhookStatus === "sending" || evalStatus === "loading"}
            className="w-full py-4 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 active:bg-blue-800 disabled:bg-gray-200 disabled:text-gray-400 transition-colors"
          >
            {webhookStatus === "sending" || evalStatus === "loading"
              ? "처리 중..."
              : "웹훅 전송 + 평가 생성 (동시)"}
          </button>
          <div className="flex gap-3">
            <button
              onClick={sendWebhook}
              disabled={webhookStatus === "sending"}
              className="flex-1 py-3 rounded-xl bg-gray-100 text-gray-700 font-medium text-sm hover:bg-gray-200 disabled:text-gray-400 transition-colors"
            >
              {webhookStatus === "sending" ? "전송 중..." : "웹훅만"}
            </button>
            <button
              onClick={runEvaluation}
              disabled={evalStatus === "loading"}
              className="flex-1 py-3 rounded-xl bg-gray-100 text-gray-700 font-medium text-sm hover:bg-gray-200 disabled:text-gray-400 transition-colors"
            >
              {evalStatus === "loading" ? "분석 중..." : "평가만"}
            </button>
          </div>
        </div>

        {/* 웹훅 결과 */}
        {webhookStatus === "success" && (
          <div className="bg-green-50 rounded-xl px-5 py-4 border border-green-100">
            <p className="text-sm text-green-700 font-medium">웹훅 전송 성공</p>
            <pre className="text-xs text-green-600 mt-1">{webhookResponse}</pre>
          </div>
        )}
        {webhookStatus === "error" && (
          <div className="bg-red-50 rounded-xl px-5 py-4 border border-red-100">
            <p className="text-sm text-red-700 font-medium">웹훅 전송 실패</p>
            <pre className="text-xs text-red-600 mt-1">{webhookResponse}</pre>
          </div>
        )}

        {/* 평가 로딩 */}
        {evalStatus === "loading" && (
          <div className="flex items-center gap-3 bg-yellow-50 rounded-xl px-5 py-4 border border-yellow-100">
            <div className="w-5 h-5 border-2 border-yellow-300 border-t-yellow-600 rounded-full animate-spin shrink-0" />
            <p className="text-sm text-yellow-700 font-medium">AI가 면접 결과를 분석하고 있습니다...</p>
          </div>
        )}

        {/* 평가 에러 */}
        {evalStatus === "error" && (
          <div className="bg-red-50 rounded-xl px-5 py-4 border border-red-100">
            <p className="text-sm text-red-700 font-medium">평가 생성 실패</p>
            <pre className="text-xs text-red-600 mt-1">{evalError}</pre>
          </div>
        )}

        {/* 평가 결과 */}
        {evaluation && (
          <div className="flex flex-col gap-4">
            {/* 종합 점수 */}
            <div className="flex items-center gap-4 bg-gray-50 rounded-xl px-5 py-4 border border-gray-100">
              <div className={`text-3xl font-bold ${scoreColor(evaluation.overall_score)}`}>
                {evaluation.overall_score}점
              </div>
              <p className="text-sm text-gray-500">종합 평가</p>
            </div>

            {/* 항목별 */}
            <div className="flex flex-col gap-3 bg-gray-50 rounded-xl px-5 py-4 border border-gray-100">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">항목별 평가</p>
              {evaluation.categories.map((cat, i) => (
                <div key={i} className="flex flex-col gap-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-700">{cat.name}</span>
                    <span className={`font-bold ${scoreColor(cat.score)}`}>{cat.score}</span>
                  </div>
                  <div className="w-full h-1.5 bg-gray-200 rounded-full">
                    <div className={`h-full rounded-full ${barColor(cat.score)}`} style={{ width: `${cat.score}%` }} />
                  </div>
                  <p className="text-xs text-gray-500">{cat.comment}</p>
                </div>
              ))}
            </div>

            {/* 강점 */}
            <div className="bg-green-50 rounded-xl px-5 py-4 border border-green-100">
              <p className="text-xs font-medium text-green-600 uppercase tracking-wide mb-2">잘한 점</p>
              {evaluation.strengths.map((s, i) => (
                <p key={i} className="text-sm text-green-800 leading-relaxed">+ {s}</p>
              ))}
            </div>

            {/* 개선점 */}
            <div className="bg-orange-50 rounded-xl px-5 py-4 border border-orange-100">
              <p className="text-xs font-medium text-orange-600 uppercase tracking-wide mb-2">개선할 점</p>
              {evaluation.improvements.map((s, i) => (
                <p key={i} className="text-sm text-orange-800 leading-relaxed">- {s}</p>
              ))}
            </div>

            {/* 팁 */}
            <div className="bg-blue-50 rounded-xl px-5 py-4 border border-blue-100">
              <p className="text-xs font-medium text-blue-600 uppercase tracking-wide mb-1">조언</p>
              <p className="text-sm text-blue-800 font-medium">{evaluation.tip}</p>
            </div>
          </div>
        )}

        {/* 돌아가기 */}
        <a href="/" className="text-sm text-blue-600 font-medium hover:underline text-center">
          메인으로 돌아가기
        </a>
      </div>
    </div>
  );
}
