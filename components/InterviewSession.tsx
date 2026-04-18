"use client";

import { useState, useRef, useEffect, useCallback } from "react";

interface InterviewSessionProps {
  onComplete: () => void;
}

function AudioWave({ color = "blue" }: { color?: "blue" | "red" }) {
  const bars = 5;
  const base = color === "blue" ? "bg-blue-500" : "bg-red-500";
  return (
    <div className="flex items-center justify-center gap-[6px] h-16">
      {Array.from({ length: bars }).map((_, i) => (
        <span
          key={i}
          className={`w-1.5 rounded-full ${base}`}
          style={{
            animation: `wave 1.2s ease-in-out ${i * 0.12}s infinite`,
          }}
        />
      ))}
      <style jsx>{`
        @keyframes wave {
          0%, 100% { height: 10px; opacity: 0.35; }
          50% { height: 44px; opacity: 1; }
        }
      `}</style>
    </div>
  );
}

// Assistant 응답에서 면접 종료 여부 감지
function isInterviewEnd(text: string): boolean {
  const keywords = ["끝났습니다", "종료", "수고하셨습니다", "마치겠습니다", "마무리"];
  return keywords.some((kw) => text.includes(kw));
}

export default function InterviewSession({ onComplete }: InterviewSessionProps) {
  const [currentQuestion, setCurrentQuestion] = useState(1);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [questionText, setQuestionText] = useState("");
  const [answerText, setAnswerText] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [isAnswerConfirmed, setIsAnswerConfirmed] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [isSendingWebhook, setIsSendingWebhook] = useState(false);
  const [webhookSent, setWebhookSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const threadIdRef = useRef<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const fetchQuestion = useCallback(async (userMessage?: string) => {
    setIsLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          threadId: threadIdRef.current,
          message: userMessage,
        }),
      });
      if (!res.ok) throw new Error("Assistant API 오류");
      const data = await res.json();
      threadIdRef.current = data.threadId;
      return data.text as string;
    } catch {
      setErrorMsg("질문을 불러오는 데 실패했습니다. 페이지를 새로고침해주세요.");
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const speakText = useCallback(async (text: string) => {
    setIsSpeaking(true);
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) throw new Error("TTS 오류");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;

      await new Promise<void>((resolve) => {
        audio.onended = () => {
          URL.revokeObjectURL(url);
          resolve();
        };
        audio.onerror = () => {
          URL.revokeObjectURL(url);
          resolve();
        };
        audio.play();
      });
    } catch {
      // TTS 실패 시 텍스트만 표시
    } finally {
      setIsSpeaking(false);
    }
  }, []);

  // 첫 질문 로드
  useEffect(() => {
    let cancelled = false;
    async function init() {
      const text = await fetchQuestion("면접을 시작합니다. 첫 번째 질문을 해주세요.");
      if (cancelled || !text) return;
      setQuestionText(text);
      await speakText(text);
    }
    init();
    return () => { cancelled = true; };
  }, [fetchQuestion, speakText]);

  async function startRecording() {
    setErrorMsg("");
    setAnswerText("");
    setIsAnswerConfirmed(false);
    setIsEditing(false);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setErrorMsg("마이크 권한이 거부되었습니다.");
      return;
    }

    chunksRef.current = [];
    const mediaRecorder = new MediaRecorder(stream);
    mediaRecorderRef.current = mediaRecorder;

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };

    mediaRecorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunksRef.current, { type: "audio/webm" });
      await transcribeAnswer(blob);
    };

    mediaRecorder.start();
    setIsRecording(true);
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
  }

  async function transcribeAnswer(blob: Blob) {
    setIsTranscribing(true);
    setErrorMsg("");
    try {
      const formData = new FormData();
      formData.append("audio", blob, "recording.webm");
      const sttRes = await fetch("/api/whisper", { method: "POST", body: formData });
      if (!sttRes.ok) throw new Error("STT 오류");
      const sttData = await sttRes.json();
      setAnswerText(sttData.text);
    } catch {
      setErrorMsg("음성 인식에 실패했습니다. 다시 녹음해주세요.");
    } finally {
      setIsTranscribing(false);
    }
  }

  // 답변 확인 → localStorage 저장
  function confirmAnswer() {
    const stored = JSON.parse(localStorage.getItem("interview") || "[]");
    stored.push({ question: questionText, answer: answerText });
    localStorage.setItem("interview", JSON.stringify(stored));
    setIsAnswerConfirmed(true);
    setIsEditing(false);
  }

  // 다음 질문으로 이동 (Assistant가 흐름 주도)
  async function goToNextQuestion() {
    setIsLoading(true);
    const nextText = await fetchQuestion(answerText);
    if (!nextText) return;

    // Assistant가 면접 종료 응답을 했는지 확인
    if (isInterviewEnd(nextText)) {
      setQuestionText(nextText);
      setAnswerText("");
      setIsAnswerConfirmed(false);
      await speakText(nextText);
      setIsFinished(true);
      return;
    }

    setCurrentQuestion((prev) => prev + 1);
    setQuestionText(nextText);
    setAnswerText("");
    setIsAnswerConfirmed(false);
    setIsEditing(false);
    await speakText(nextText);
  }

  // 웹훅으로 면접 전체 내용 발송
  async function sendWebhook() {
    setIsSendingWebhook(true);
    setErrorMsg("");
    try {
      // localStorage에서 전체 면접 데이터 가져오기
      const interviews: { question: string; answer: string }[] = JSON.parse(
        localStorage.getItem("interview") || "[]"
      );

      // 텍스트 형태로 변환
      const interviewlog = interviews
        .map((item) => `질문: ${item.question}, 답변: ${item.answer}`)
        .join("\n");

      // localStorage에서 사용자 전화번호 가져오기
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      const phone = user.phone || "";

      const res = await fetch("/api/webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interviewlog, phone }),
      });

      if (!res.ok) throw new Error("웹훅 전송 실패");
      setWebhookSent(true);
    } catch {
      setErrorMsg("면접 결과 전송에 실패했습니다. 다시 시도해주세요.");
    } finally {
      setIsSendingWebhook(false);
    }
  }

  function startEditing() {
    setIsEditing(true);
    setTimeout(() => textareaRef.current?.focus(), 50);
  }

  const isButtonDisabled = isSpeaking || isTranscribing || isLoading;

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-gray-100 p-8 flex flex-col gap-6">
        {/* 헤더 + 진행 상태 */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">AI 면접</h1>
          <span className="text-sm font-medium text-gray-500">
            질문 {currentQuestion}
          </span>
        </div>

        {/* AI 발화 상태 + 웨이브 */}
        {isSpeaking && (
          <div className="flex flex-col items-center gap-2 bg-blue-50 rounded-xl px-5 py-4">
            <AudioWave color="blue" />
            <p className="text-sm font-medium text-blue-700">AI가 말하고 있습니다...</p>
          </div>
        )}
        {isLoading && !isSpeaking && (
          <div className="flex items-center gap-2 rounded-xl px-5 py-3 bg-yellow-50">
            <span className="inline-block w-2 h-2 rounded-full bg-yellow-500 animate-pulse" />
            <p className="text-sm font-medium text-yellow-700">질문을 준비하고 있습니다...</p>
          </div>
        )}
        {!isSpeaking && !isLoading && isTranscribing && (
          <div className="flex items-center gap-2 rounded-xl px-5 py-3 bg-gray-100">
            <span className="inline-block w-2 h-2 rounded-full bg-gray-400 animate-pulse" />
            <p className="text-sm font-medium text-gray-500">답변을 분석하고 있습니다...</p>
          </div>
        )}
        {!isSpeaking && !isLoading && !isTranscribing && !isRecording && (
          <div className="flex items-center gap-2 rounded-xl px-5 py-3 bg-gray-50">
            <span className="inline-block w-2 h-2 rounded-full bg-gray-300" />
            <p className="text-sm font-medium text-gray-500">AI 대기 중</p>
          </div>
        )}

        {/* 현재 질문 */}
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">질문</p>
          <div className="bg-blue-50 rounded-xl px-5 py-4 border border-blue-100">
            <p className="text-sm text-blue-800 leading-relaxed">
              {questionText || <span className="text-blue-400">질문을 불러오는 중...</span>}
            </p>
          </div>
        </div>

        {/* 녹음 중 웨이브 */}
        {isRecording && (
          <div className="flex flex-col items-center gap-2 bg-red-50 rounded-xl px-5 py-4">
            <AudioWave color="red" />
            <p className="text-sm font-medium text-red-500 flex items-center gap-1">
              <span className="inline-block w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              녹음 중... 버튼을 눌러 종료하세요.
            </p>
          </div>
        )}

        {/* 사용자 답변 */}
        {!isFinished && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">나의 답변</p>
              {answerText && !isAnswerConfirmed && !isEditing && !isTranscribing && (
                <button
                  onClick={startEditing}
                  className="text-xs text-blue-600 font-medium hover:underline"
                >
                  수정
                </button>
              )}
            </div>
            <div className="bg-gray-50 rounded-xl px-5 py-4 border border-gray-100 min-h-[60px]">
              {isEditing ? (
                <textarea
                  ref={textareaRef}
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  className="w-full text-sm text-gray-800 leading-relaxed bg-transparent resize-none outline-none min-h-[60px]"
                />
              ) : (
                <p className="text-sm text-gray-800 leading-relaxed">
                  {isTranscribing ? (
                    <span className="text-gray-400">음성을 분석하고 있습니다...</span>
                  ) : answerText ? (
                    answerText
                  ) : (
                    <span className="text-gray-400">녹음 버튼을 눌러 답변하세요.</span>
                  )}
                </p>
              )}
            </div>
          </div>
        )}

        {/* 에러 메시지 */}
        {errorMsg && (
          <div className="bg-red-50 rounded-xl px-5 py-4">
            <p className="text-sm text-red-600">{errorMsg}</p>
          </div>
        )}

        {/* 답변 확인 버튼 */}
        {answerText && !isAnswerConfirmed && !isRecording && !isTranscribing && !isFinished && (
          <button
            onClick={confirmAnswer}
            className="w-full py-4 rounded-xl bg-green-600 text-white font-semibold text-sm hover:bg-green-700 active:bg-green-800 transition-colors"
          >
            답변 확인
          </button>
        )}

        {/* 다음 질문 버튼 (답변 확인 후) */}
        {isAnswerConfirmed && !isFinished && (
          <button
            onClick={goToNextQuestion}
            disabled={isLoading}
            className="w-full py-4 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 active:bg-blue-800 disabled:bg-gray-200 disabled:text-gray-400 transition-colors"
          >
            다음 질문
          </button>
        )}

        {/* 녹음 버튼 (답변 확인 전에만 표시) */}
        {!isFinished && !isAnswerConfirmed && (
          <div className="flex flex-col items-center gap-3 py-2">
            {isRecording ? (
              <button
                onClick={stopRecording}
                className="w-20 h-20 rounded-full bg-red-500 hover:bg-red-600 active:bg-red-700 flex items-center justify-center transition-colors shadow-lg"
              >
                <span className="w-6 h-6 bg-white rounded-sm" />
              </button>
            ) : (
              <button
                onClick={startRecording}
                disabled={isButtonDisabled}
                className="w-20 h-20 rounded-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-gray-200 flex items-center justify-center transition-colors shadow-lg"
              >
                <svg
                  className={`w-8 h-8 ${isButtonDisabled ? "text-gray-400" : "text-white"}`}
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 1a4 4 0 0 1 4 4v6a4 4 0 0 1-8 0V5a4 4 0 0 1 4-4zm-1 17.93V21H9v2h6v-2h-2v-2.07A8.001 8.001 0 0 0 20 11h-2a6 6 0 0 1-12 0H4a8.001 8.001 0 0 0 7 7.93z" />
                </svg>
              </button>
            )}

            {!isRecording && (
              <p className="text-sm text-gray-500">
                {isSpeaking && "AI가 말하는 동안 녹음할 수 없습니다."}
                {isLoading && !isSpeaking && "질문을 준비 중입니다..."}
                {!isSpeaking && !isLoading && !isTranscribing && "버튼을 눌러 답변을 녹음하세요."}
                {isTranscribing && "답변을 처리하고 있습니다..."}
              </p>
            )}
          </div>
        )}

        {/* 면접 종료 → 웹훅 발송 */}
        {isFinished && !webhookSent && (
          <button
            onClick={sendWebhook}
            disabled={isSendingWebhook}
            className="w-full py-4 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 active:bg-blue-800 disabled:bg-gray-200 disabled:text-gray-400 transition-colors"
          >
            {isSendingWebhook ? "결과 전송 중..." : "면접 결과 제출"}
          </button>
        )}

        {/* 웹훅 전송 완료 */}
        {isFinished && webhookSent && (
          <div className="flex flex-col gap-4">
            <div className="bg-green-50 rounded-xl px-5 py-4 border border-green-100">
              <p className="text-sm text-green-700 font-medium">
                면접 결과가 성공적으로 전송되었습니다.
              </p>
            </div>
            <button
              onClick={onComplete}
              className="w-full py-4 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 active:bg-blue-800 transition-colors"
            >
              완료
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
