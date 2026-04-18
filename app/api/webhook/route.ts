import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { interviewlog, phone } = await request.json();

    const webhookUrl = process.env.WEBHOOK_URL;
    if (!webhookUrl) {
      return Response.json({ error: "WEBHOOK_URL not set" }, { status: 500 });
    }

    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ interviewlog, phone }),
    });

    if (!res.ok) {
      console.error("[Webhook Error]", res.status, await res.text());
      return Response.json({ error: "웹훅 전송 실패" }, { status: 500 });
    }

    return Response.json({ success: true });
  } catch (err) {
    console.error("[Webhook API Error]", err);
    return Response.json({ error: "서버 오류", detail: String(err) }, { status: 500 });
  }
}
