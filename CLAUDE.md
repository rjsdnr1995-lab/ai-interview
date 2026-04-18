# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 필수 참조 문서

작업을 시작하기 전에 아래 파일들을 반드시 읽으세요:

- **[prd.md](./prd.md)** — 전체 요구사항, 화면별 상세 스펙, API 연동 정보
- **[task.md](./task.md)** — Phase별 할 일 체크리스트. 작업 완료 시 해당 항목을 체크(`- [x]`)하여 진행 상황을 기록하세요.
- **[AGENTS.md](./AGENTS.md)** — AI 에이전트용 프레임워크 지침 (Next.js 버전 관련 주의사항)

## 프로젝트 개요

Next.js 기반 AI 음성 면접 서비스. 사용자 등록 → 음성 테스트 → 면접 준비 → AI 면접 진행 → 결과 웹훅 발송의 단방향 플로우로 구성됩니다.

## 개발 명령어

프로젝트가 초기화된 후 사용할 명령어입니다:

```bash
npm run dev       # 개발 서버 실행 (http://localhost:3000)
npm run build     # 프로덕션 빌드
npm run lint      # ESLint 실행
npm run start     # 프로덕션 서버 실행
```

## 기술 스택

- **Next.js** (App Router 기준)
- **Tailwind CSS**
- **OpenAI Whisper** — 음성 → 텍스트 (STT)
- **GPT Assistant API** — 면접 질문 생성 및 요약
- **Web Speech API / TTS** — AI 질문 음성 출력
- **localStorage** — 사용자 정보 및 면접 데이터 저장 (서버 DB 없음)

## 아키텍처

### 화면 전환 상태 머신

전체 서비스는 단일 상태값으로 화면을 제어합니다:

```
registration → voice-test → preparation → interview → complete
```

최상위 컴포넌트(예: `app/page.tsx`)에서 `step` 상태를 관리하고, 각 단계별 컴포넌트를 조건부 렌더링합니다.

### 주요 컴포넌트 구조 (권장)

```
app/
  page.tsx                  # 전체 step 상태 관리, 화면 전환 오케스트레이션
  layout.tsx
components/
  RegistrationForm.tsx      # 이메일 입력 + 전화번호 키패드
  VoiceTest.tsx             # 마이크 테스트 + Whisper 변환
  InterviewPrep.tsx         # 환경 체크리스트
  InterviewSession.tsx      # AI 질문-답변 반복 루프
  ui/
    PhoneKeypad.tsx          # 전화번호 키패드 UI
    Modal.tsx                # 공통 팝업 컴포넌트
lib/
  whisper.ts                # Whisper API 호출 유틸
  assistant.ts              # GPT Assistant API 연동
  tts.ts                    # TTS 음성 출력 유틸
  webhook.ts                # 면접 결과 웹훅 발송
  storage.ts                # localStorage 읽기/쓰기 헬퍼
```

### 핵심 구현 규칙

1. **녹음 버튼 비활성화:** TTS 재생 중(`isSpeaking === true`)에는 녹음 버튼을 반드시 `disabled` 처리해야 합니다. AI 음성과 사용자 녹음이 겹치는 것을 방지하는 핵심 로직입니다.

2. **로컬 스토리지 데이터 구조:**
   ```json
   {
     "user": { "email": "...", "phone": "..." },
     "interview": [{ "question": "...", "answer": "..." }]
   }
   ```

3. **API 라우트:** OpenAI API 키는 클라이언트에 노출되어서는 안 됩니다. Whisper 호출, Assistant 호출, 요약 생성은 반드시 `app/api/` 라우트를 통해 서버 사이드에서 처리하세요.

4. **웹훅 발송:** 면접 종료 시 `lib/webhook.ts`에서 면접 데이터 + GPT 요약본을 POST로 전송합니다. 실패 시 사용자에게 알림을 표시해야 합니다.

## 환경 변수

`.env.local`에 아래 값을 설정해야 합니다:

```
OPENAI_API_KEY=
OPENAI_ASSISTANT_ID=
WEBHOOK_URL=
```
