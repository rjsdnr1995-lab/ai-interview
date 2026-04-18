# Task 체크리스트

> 작업 시작 전 [prd.md](./prd.md)를 반드시 확인하세요.

---

## Phase 0. 프로젝트 초기 세팅

- [x] Next.js 프로젝트 생성 (`npx create-next-app@latest`)
- [x] Tailwind CSS 설정 확인
- [x] `.env.local` 파일 생성 및 환경 변수 입력 (`OPENAI_API_KEY`, `OPENAI_ASSISTANT_ID`, `WEBHOOK_URL`)
- [x] 폴더 구조 생성 (`components/`, `components/ui/`, `lib/`, `app/api/`)

---

## Phase 1. 공통 유틸 및 인프라

- [ ] `lib/storage.ts` — localStorage 읽기/쓰기 헬퍼 구현
- [ ] `lib/whisper.ts` — Whisper API 호출 함수 구현
- [ ] `lib/assistant.ts` — GPT Assistant API 연동 (질문 생성, 요약)
- [ ] `lib/tts.ts` — TTS 음성 출력 유틸 구현
- [ ] `lib/webhook.ts` — 웹훅 POST 발송 함수 구현
- [x] `app/api/whisper/route.ts` — Whisper 서버 라우트 구현
- [x] `app/api/assistant/route.ts` — Assistant 서버 라우트 구현
- [x] `app/api/tts/route.ts` — TTS 서버 라우트 구현
- [x] `app/api/webhook/route.ts` — 웹훅 발송 서버 라우트 구현
- [x] `components/ui/Modal.tsx` — 공통 팝업 컴포넌트 구현

---

## Phase 2. 사용자 등록 화면

- [x] `components/ui/PhoneKeypad.tsx` — 전화번호 키패드 UI 구현 (0~9, *, #, 백스페이스)
- [x] `components/RegistrationForm.tsx` — 이메일 입력 필드 구현
- [x] `components/RegistrationForm.tsx` — 전화번호 키패드 연동
- [x] 이메일 유효성 검사 구현
- [x] 전화번호 포맷 자동 적용 (010-1234-5678)
- [x] 등록 버튼 클릭 시 localStorage에 사용자 정보 저장
- [x] 등록 완료 팝업 구현 (Modal 컴포넌트 활용)

---

## Phase 3. 음성 테스트 화면

- [x] `components/VoiceTest.tsx` — 화면 기본 UI 구현
- [x] 브라우저 마이크 권한 요청 구현 (`getUserMedia`)
- [x] 마이크 권한 거부 시 안내 메시지 처리
- [x] 녹음 시작/종료 버튼 구현
- [x] 녹음 완료 후 Whisper API 호출하여 텍스트 변환
- [x] 변환된 텍스트 화면에 출력
- [x] 테스트 완료 후 다음 버튼 활성화

---

## Phase 4. 면접 준비 화면

- [x] `components/InterviewPrep.tsx` — 체크리스트 UI 구현
- [x] 체크박스 항목 구현 (조용한 환경, 마이크 상태, 자리 이탈 금지)
- [x] 모든 항목 체크 시 "면접 시작" 버튼 활성화 로직 구현

---

## Phase 5. AI 면접 화면

- [x] `components/InterviewSession.tsx` — 기본 UI 구현 (진행 상태, 질문/답변 영역)
- [x] GPT Assistant에서 첫 번째 질문 수신 및 TTS 재생
- [x] TTS 재생 중 녹음 버튼 비활성화 (`isSpeaking` 상태 관리)
- [x] TTS 재생 완료 후 녹음 버튼 활성화
- [x] 사용자 녹음 → Whisper 변환 → 답변 텍스트 화면 출력
- [x] 답변 텍스트를 localStorage의 interview 배열에 누적 저장
- [x] 다음 질문 요청 → TTS 재생 반복 루프 구현
- [x] 모든 질문 완료 시 "다음" 버튼 표시

---

## Phase 6. 면접 종료 처리

- [x] localStorage에서 전체 면접 데이터 수집
- [ ] GPT로 면접 내용 요약본 생성
- [x] 웹훅으로 면접 데이터 POST 발송 (`interviewlog` 키로 전체 내용 텍스트 전달)
- [x] 웹훅 실패 시 사용자 알림 처리
- [ ] 종료 안내 팝업 구현
- [ ] 팝업 확인 후 등록 화면으로 초기화

---

## Phase 7. 전체 통합 및 마무리

- [x] `app/page.tsx` — step 상태 머신으로 전체 화면 전환 연결
- [ ] 모바일/태블릿/데스크탑 반응형 확인
- [ ] 전체 플로우 E2E 테스트 (등록 → 음성 테스트 → 준비 → 면접 → 종료)
- [ ] 버튼 활성/비활성 상태 시각적 구분 확인
- [ ] 환경 변수 누락 시 에러 처리 확인
