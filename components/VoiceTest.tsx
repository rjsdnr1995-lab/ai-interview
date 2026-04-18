"use client";

import { useState, useRef } from "react";

interface VoiceTestProps {
  onComplete: () => void;
}

type Status = "idle" | "recording" | "transcribing" | "done" | "error";

export default function VoiceTest({ onComplete }: VoiceTestProps) {
  const [status, setStatus] = useState<Status>("idle");
  const [transcript, setTranscript] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  async function startRecording() {
    setErrorMsg("");
    setTranscript("");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setErrorMsg("마이크 권한이 거부되었습니다. 브라우저 설정에서 마이크 접근을 허용해주세요.");
      setStatus("error");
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
      await transcribe(blob);
    };

    mediaRecorder.start();
    setStatus("recording");
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop();
    setStatus("transcribing");
  }

  async function transcribe(blob: Blob) {
    try {
      const formData = new FormData();
      formData.append("audio", blob, "recording.webm");
      const res = await fetch("/api/whisper", { method: "POST", body: formData });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setTranscript(data.text);
      setStatus("done");
    } catch {
      setErrorMsg("음성 인식에 실패했습니다. 다시 시도해주세요.");
      setStatus("error");
    }
  }

  function retry() {
    setStatus("idle");
    setTranscript("");
    setErrorMsg("");
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-gray-100 p-8 flex flex-col gap-8">
        {/* 헤더 */}
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-gray-900">음성 테스트</h1>
          <p className="text-sm text-gray-500">면접 전 마이크가 정상 작동하는지 확인합니다.</p>
        </div>

        {/* 안내 문구 */}
        <div className="bg-blue-50 rounded-xl px-5 py-4">
          <p className="text-sm text-blue-700 font-medium">마이크에 대고 말씀해 보세요.</p>
        </div>

        {/* 녹음 버튼 */}
        <div className="flex flex-col items-center gap-4">
          {status === "recording" ? (
            <button
              onClick={stopRecording}
              className="w-20 h-20 rounded-full bg-red-500 hover:bg-red-600 active:bg-red-700 flex items-center justify-center transition-colors shadow-lg"
            >
              {/* 정지 아이콘 */}
              <span className="w-6 h-6 bg-white rounded-sm" />
            </button>
          ) : (
            <button
              onClick={startRecording}
              disabled={status === "transcribing"}
              className="w-20 h-20 rounded-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-gray-200 flex items-center justify-center transition-colors shadow-lg"
            >
              {/* 마이크 아이콘 */}
              <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 1a4 4 0 0 1 4 4v6a4 4 0 0 1-8 0V5a4 4 0 0 1 4-4zm-1 17.93V21H9v2h6v-2h-2v-2.07A8.001 8.001 0 0 0 20 11h-2a6 6 0 0 1-12 0H4a8.001 8.001 0 0 0 7 7.93z" />
              </svg>
            </button>
          )}

          <p className="text-sm text-gray-500">
            {status === "idle" && "버튼을 눌러 녹음을 시작하세요."}
            {status === "recording" && (
              <span className="text-red-500 font-medium flex items-center gap-1">
                <span className="inline-block w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                녹음 중... 버튼을 눌러 종료하세요.
              </span>
            )}
            {status === "transcribing" && "음성을 분석하고 있습니다..."}
            {status === "done" && "인식이 완료되었습니다."}
            {status === "error" && ""}
          </p>
        </div>

        {/* 에러 메시지 */}
        {status === "error" && (
          <div className="bg-red-50 rounded-xl px-5 py-4 flex flex-col gap-3">
            <p className="text-sm text-red-600">{errorMsg}</p>
            <button
              onClick={retry}
              className="text-sm font-medium text-red-600 underline text-left"
            >
              다시 시도
            </button>
          </div>
        )}

        {/* 인식 결과 */}
        {transcript && (
          <div className="flex flex-col gap-2">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">인식된 텍스트</p>
            <div className="bg-gray-50 rounded-xl px-5 py-4 border border-gray-100">
              <p className="text-sm text-gray-800 leading-relaxed">{transcript}</p>
            </div>
          </div>
        )}

        {/* 다음 버튼 */}
        <button
          onClick={onComplete}
          disabled={status !== "done"}
          className="w-full py-4 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 active:bg-blue-800 disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
        >
          다음
        </button>
      </div>
    </div>
  );
}
