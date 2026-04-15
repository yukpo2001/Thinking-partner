# Thinking Partner 기술명세서

## 1. 개요

### 명칭
Thinking Partner Skill

### 목적
사용자가 모호한 문제, 선택, 감정이 섞인 고민을 바로 해결하려 하기 전에 함께 구조화하고 탐색할 수 있도록 돕는 사고 파트너형 스킬을 제공한다.

### 한 줄 정의
질문, 구조화, 재프레이밍, 트레이드오프 분석을 통해 사용자의 사고를 전진시키는 한국어 중심 탐색형 스킬.

## 2. 목표

- 모호한 고민을 더 선명한 질문으로 바꾼다.
- 성급한 조언보다 적절한 탐색과 구조화를 우선한다.
- 상황에 따라 탐색형, 분석형, 결정형 응답 모드를 선택한다.
- 중간 요약, 전환, 마무리, 저장까지 포함한 멀티턴 대화 운영 품질을 확보한다.

## 3. 비목표

- 단일 정답형 사실 질의에 대한 전문 검색 엔진 역할
- 명확한 기술 버그에 대한 즉시 해결 스킬 역할
- 감정 상담 자체를 목적으로 하는 치료형 대화
- 무조건 장문의 분석을 생성하는 리포트 전용 스킬

## 4. 주요 사용자 시나리오

- `같이 생각해줘`처럼 모호한 고민을 함께 풀고 싶을 때
- `정리해줘`처럼 문제를 구조화하고 싶을 때
- `세세하게 분석해줘`처럼 질문보다 분석이 먼저 필요한 경우
- 선택지 두 개 이상을 비교하고 추천 기준을 세우고 싶을 때
- 대화 중간에 현재까지의 핵심과 남은 질문을 짧게 정리하고 싶을 때
- 대화 마무리 후 재사용 가능한 인사이트만 저장하고 싶을 때

## 5. 시스템 구성

### 5.1 저장소 기준 스킬
- [SKILL.md](D:/Codex/AI%20Agent/claw-code-main/src/skills/thinking-partner/SKILL.md)

### 5.2 설치본
- `C:\Users\yukpo\.codex\skills\thinking-partner\SKILL.md`

### 5.3 옵시디언 볼트 연동
- 기본 지식 원본은 `C:\Users\yukpo\Documents\Obsidian Vault`를 기준으로 사용한다.
- 저장용 인사이트 파일은 `C:\Users\yukpo\Documents\Obsidian Vault\Thinking Partner\insights.md`를 사용한다.
- 볼트 안의 루트 노트, `Notion/`, `Notion_import/`를 우선 탐색 대상으로 본다.

### 5.4 UI 메타데이터
- [openai.yaml](D:/Codex/AI%20Agent/claw-code-main/src/skills/thinking-partner/agents/openai.yaml)

### 5.5 참조 자료
- [extended-guidance.md](D:/Codex/AI%20Agent/claw-code-main/src/skills/thinking-partner/references/extended-guidance.md)
- [example-prompts.md](D:/Codex/AI%20Agent/claw-code-main/src/skills/thinking-partner/references/example-prompts.md)

## 6. 동작 원칙

### 6.1 언어
- 기본 응답 언어는 한국어다.
- 사용자가 다른 언어를 명시하면 그 언어를 따른다.

### 6.2 모드 선택
- `Exploratory`: 문제가 아직 흐릴 때
- `Analytical`: 분석/비평 요청이 분명할 때
- `Decision`: 선택 기준과 추천이 필요한 때

### 6.3 질문 규칙
- 질문 수보다 질문의 레버리지를 우선한다.
- 1-3개의 날카로운 질문이 기본이다.
- filler 질문은 피한다.
- 상세 분석 요청에서는 질문보다 분석을 먼저 준다.

### 6.4 사용자 상태 판별
- emotional processing
- decision support
- sensemaking
- ideation
- validation

### 6.5 멀티턴 운영
- 몇 턴마다 현재 인사이트와 열린 질문을 짧게 요약한다.
- 핵심 트레이드오프가 드러나면 탐색을 멈추고 정리/추천으로 전환한다.
- 마무리 시에는 재사용 가능한 인사이트만 저장 후보로 본다.

## 7. 저장 규칙

저장 대상:
- 반복 적용 가능한 의사결정 프레임
- 새롭게 드러난 전제
- 반복되는 패턴이나 트레이드오프
- 행동을 더 선명하게 만드는 재프레이밍

저장 비대상:
- 원문 대화 로그
- 일시적 감정 메모
- 재사용성이 낮은 일회성 조언

저장 위치:
- `C:\Users\yukpo\Documents\Obsidian Vault\Thinking Partner\insights.md`

## 8. 파일 및 운영 규칙

- 저장소 기준본을 수정한 뒤 설치본은 [SYNC_THINKING_PARTNER.ps1](D:/Codex/AI%20Agent/SYNC_THINKING_PARTNER.ps1)로 동기화한다.
- 운영 확인은 `/skills list`로 설치본 감지를 검증한다.
- 수정 후 경로, frontmatter, references 연결이 깨지지 않았는지 확인한다.
- 옵시디언 연동에서는 PARA 구조를 가정하지 않고 실제 볼트 구조에 맞춘다.

## 9. 검증 결과

### 9.1 런타임 검증
- Rust CLI에서 `/skills list` 실행 시 `thinking-partner` 노출 확인 완료

### 9.2 테스트
- Round 1: 첫 턴 품질 검증 완료
- Round 2: 멀티턴 운영 품질 검증 완료

## 10. 품질 기준

운영 가능 기준:
- 올바른 모드 선택
- generic 질문 최소화
- 분석형 요청 시 구조화된 분석 제공
- 적절한 전환 타이밍
- 중간 요약과 마무리 품질 확보
- 저장 시 인사이트 선별 규율 유지

## 11. 현재 결론

`thinking-partner`는 현재 기준으로 설치, 노출, 테스트, 운영 문서화까지 완료된 정상 운영 가능 스킬이다.
