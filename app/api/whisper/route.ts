import OpenAI from "openai";
import { NextRequest } from "next/server";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("audio") as File | null;

    if (!file) {
      return Response.json({ error: "audio file required" }, { status: 400 });
    }

    const transcription = await openai.audio.transcriptions.create({
      file,
      model: "whisper-1",
      language: "ko",
    });

    return Response.json({ text: transcription.text });
  } catch (err) {
    console.error("[Whisper API Error]", err);
    return Response.json(
      { error: "음성 인식 실패", detail: String(err) },
      { status: 500 }
    );
  }
}
