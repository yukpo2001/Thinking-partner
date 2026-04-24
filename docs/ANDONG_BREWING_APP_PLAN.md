# 안동맥주 양조 정리 앱 기능 계획서

## 목표

안동맥주 월간 양조 정리 엑셀을 기준으로 품목별 생산량, 원가, 매출, 마진을 계산하고 월별 비교와 리포트까지 한 화면에서 처리하는 운영 앱을 만든다.

## 원본 데이터 기준

- 기준 파일: `2025 양조 정리합 9월.xlsx`
- 운영 샘플: `.tmp\2025-brew-summary-09.xlsx`
- 주요 컬럼:
  - 품목명
  - 배치 사이즈
  - 패키지별 원가: 케그, 병, 캔
  - 채널별 단가: 도매, 직납
  - 채널별 발주 수량: 도매, 직납
  - 비고

## 계산 규칙

- 생산량 = 도매 수량 + 직납 수량
- 총원가 = 패키지별 생산량 x 패키지별 원가
- 총매출 = 채널별 단가 x 채널별 수량의 합
- 최종 마진 = 총매출 - 총원가
- 월 비교는 현재 월과 비교 월의 총매출, 총원가, 총마진 차이를 계산한다.
- 품목 상세 비교는 수량 효과, 단가 효과, 원가 효과로 매출 및 마진 변화를 나눠 보여준다.

## 완료된 MVP

- 품목별 입력 테이블
- 행 추가, 삭제, 복제
- 마진순 정렬
- 검색 필터
- 총매출, 총원가, 총마진 요약
- 상위 마진 품목
- 주의 품목
- 패키지별 생산 합계
- 채널별 매출 비중
- 패키지별 매출 비중
- JSON 내보내기와 불러오기
- 로컬 저장과 스냅샷 저장/복원

## 완료된 운영 기능

- 엑셀을 JSON으로 변환하는 Python 도구
- 앱 번들 `latest-import.js` 생성
- 월별 `import-history.js` 누적
- 운영 PowerShell 스크립트
- 월별 아카이브 생성
- 비교 리포트 HTML/PDF 생성
- 현재 월 리포트 HTML/PDF 생성
- 브라우저에서 `.xlsx` 직접 업로드
- 브라우저 업로드본을 최신 변환본과 히스토리에 반영
- 브라우저 백업 저장
- 백업 JSON 복원
- 브라우저 히스토리 Pin/Unpin
- 고정 항목만 보기
- 고정되지 않은 브라우저 히스토리 정리

## 앱 파일 구조

- `apps/andong-brewing/index.html`: 앱 화면
- `apps/andong-brewing/styles.css`: 스타일
- `apps/andong-brewing/app.js`: 화면 상태, 이벤트, 리포트 생성
- `apps/andong-brewing/core.js`: 계산 엔진
- `apps/andong-brewing/xlsx-import.js`: 브라우저 직접 XLSX 파서
- `apps/andong-brewing/sample-data.js`: 기본 샘플 데이터
- `apps/andong-brewing/sample-history.js`: 비교용 샘플 히스토리
- `apps/andong-brewing/imports/latest-import.js`: 최신 변환본
- `apps/andong-brewing/imports/import-history.js`: 월별 히스토리

## 도구 파일 구조

- `tools/extract_brewing_sheet.py`: 엑셀에서 앱 JSON 추출
- `tools/build_import_bundle.py`: JSON을 앱 번들로 변환
- `tools/update_import_history.py`: 히스토리 번들 갱신
- `tools/convert-xlsx-to-json.ps1`: 변환 도구 래퍼
- `tools/run-andong-brewing-import.ps1`: 권장 운영 실행 스크립트
- `tools/export-comparison-report-pdf.mjs`: 비교 PDF 생성
- `tools/export-current-report-pdf.mjs`: 현재 월 PDF 생성
- `tools/verify-core.mjs`: 계산 검증
- `tools/browser-smoke-test.mjs`: 브라우저 통합 검증

## 권장 운영 명령

```powershell
powershell -ExecutionPolicy Bypass -File apps\andong-brewing\tools\run-andong-brewing-import.ps1 `
  -InputXlsx ".tmp\2025-brew-summary-09.xlsx" `
  -GeneratePdfReport `
  -GenerateCurrentPdfReport `
  -ArchiveOutputs
```

이 명령 하나로 엑셀 변환, 앱 번들 갱신, 비교 PDF, 현재 월 PDF, 아카이브 정리까지 처리한다.

## 검증 기준

- `node --check`로 주요 JavaScript 파일 문법 검증
- `verify-core.mjs`로 계산 결과 검증
- `browser-smoke-test.mjs`로 실제 브라우저 흐름 검증
- 운영 스크립트로 PDF와 아카이브 생성 검증

## 남은 선택 확장

- 여러 거래처 양식 지원
- 히스토리 월별 검색
- 엑셀 내보내기
- 리포트 템플릿 브랜딩 강화
- 실제 운영 데이터 다월 누적
