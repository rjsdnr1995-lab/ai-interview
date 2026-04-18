import OpenAI from "openai";
import { NextRequest } from "next/server";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(request: NextRequest) {
  try {
    const { interviewlog } = await request.json();

    if (!interviewlog) {
      return Response.json({ error: "면접 데이터 없음" }, { status: 400 });
    }

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `당신은 10년 경력의 전문 면접관이자 커리어 코치입니다.
아래 면접 기록을 분석하여 실제 면접관의 관점에서 종합 평가를 작성해주세요.

반드시 아래 JSON 형식으로만 응답하세요. 다른 텍스트는 포함하지 마세요.

{
  "overall_score": 85,
  "categories": [
    {
      "name": "답변 내용의 질",
      "score": 80,
      "comment": "평가 코멘트"
    },
    {
      "name": "답변의 구조와 논리성",
      "score": 75,
      "comment": "평가 코멘트"
    },
    {
      "name": "구체성과 사례 활용",
      "score": 70,
      "comment": "평가 코멘트"
    },
    {
      "name": "의사소통 능력 (발화 명확성)",
      "score": 80,
      "comment": "평가 코멘트"
    },
    {
      "name": "면접 태도와 자세",
      "score": 85,
      "comment": "평가 코멘트"
    }
  ],
  "strengths": ["강점1", "강점2"],
  "improvements": ["개선점1", "개선점2"],
  "tip": "다음 면접을 위한 핵심 조언 한 줄"
}

평가 기준:
- **답변 내용의 질**: 질문의 의도를 정확히 파악했는지, 답변이 질문에 부합하는지
- **답변의 구조와 논리성**: 두괄식으로 핵심을 먼저 전달하는지, 논리적 흐름이 있는지
- **구체성과 사례 활용**: 추상적 답변이 아닌 구체적 경험/수치/사례를 활용했는지
- **의사소통 능력**: 음성 인식 결과를 기반으로 발화가 명확한지, 문장이 깔끔한지, 불필요한 추임새나 반복이 없는지
- **면접 태도와 자세**: 성실하게 답변했는지, 적절한 답변 길이인지, 질문을 회피하지 않았는지

점수는 0~100점이며, 강점과 개선점은 각각 2~3개, 구체적이고 실용적으로 작성하세요.`,
        },
        {
          role: "user",
          content: `다음은 AI 면접 기록입니다:\n\n${interviewlog}`,
        },
      ],
      temperature: 0.7,
    });

    const content = completion.choices[0].message.content || "";

    // JSON 파싱
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return Response.json({ error: "평가 생성 실패" }, { status: 500 });
    }

    const evaluation = JSON.parse(jsonMatch[0]);
    return Response.json(evaluation);
  } catch (err) {
    console.error("[Evaluate API Error]", err);
    return Response.json({ error: "서버 오류", detail: String(err) }, { status: 500 });
  }
}
