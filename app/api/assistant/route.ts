import OpenAI from "openai";
import { NextRequest } from "next/server";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(request: NextRequest) {
  try {
    const { threadId, message } = await request.json();

    const assistantId = process.env.OPENAI_ASSISTANT_ID;
    if (!assistantId) {
      return Response.json({ error: "OPENAI_ASSISTANT_ID not set" }, { status: 500 });
    }

    // 새 스레드 생성 또는 기존 스레드 사용
    let currentThreadId = threadId;
    if (!currentThreadId) {
      const thread = await openai.beta.threads.create();
      currentThreadId = thread.id;
    }

    // 사용자 메시지 추가
    await openai.beta.threads.messages.create(currentThreadId, {
      role: "user",
      content: message || "면접을 시작합니다. 첫 번째 질문을 해주세요.",
    });

    // Assistant 실행
    const run = await openai.beta.threads.runs.createAndPoll(currentThreadId, {
      assistant_id: assistantId,
    });

    if (run.status !== "completed") {
      console.error("[Assistant Run Failed]", run.status, run.last_error);
      return Response.json({ error: "Assistant run failed", status: run.status }, { status: 500 });
    }

    // 최신 Assistant 메시지 가져오기
    const messages = await openai.beta.threads.messages.list(currentThreadId, {
      order: "desc",
      limit: 1,
    });

    const assistantMessage = messages.data[0];
    let text = "";
    if (assistantMessage && assistantMessage.content[0].type === "text") {
      text = assistantMessage.content[0].text.value;
    }

    return Response.json({ threadId: currentThreadId, text });
  } catch (err) {
    console.error("[Assistant API Error]", err);
    return Response.json({ error: "서버 오류", detail: String(err) }, { status: 500 });
  }
}
