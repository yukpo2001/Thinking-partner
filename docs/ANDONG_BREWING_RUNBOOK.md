# 안동맥주 양조 정리 앱 운영 가이드

## 목적

안동맥주 월간 양조 정리 엑셀을 앱용 데이터로 변환하고, 현재 월 리포트와 월 비교 리포트를 한 번에 생성합니다. 운영에서 가장 효율적인 기본 흐름은 `run-andong-brewing-import.ps1` 하나로 변환, 앱 번들 갱신, PDF 생성, 아카이브 정리까지 처리하는 방식입니다.

## 권장 실행

```powershell
powershell -ExecutionPolicy Bypass -File apps\andong-brewing\tools\run-andong-brewing-import.ps1 `
  -InputXlsx ".tmp\2025-brew-summary-09.xlsx" `
  -GeneratePdfReport `
  -GenerateCurrentPdfReport `
  -ArchiveOutputs
```

이 명령이 수행하는 일:

- 엑셀을 앱용 JSON으로 변환합니다.
- `imports/latest-import.js`와 `imports/import-history.js`를 갱신합니다.
- 월 비교 PDF를 생성합니다.
- 현재 월 PDF를 생성합니다.
- `archive/<monthLabel>/` 아래에 JSON과 PDF 결과물을 정리합니다.

## 기본 실행

```powershell
powershell -ExecutionPolicy Bypass -File apps\andong-brewing\tools\run-andong-brewing-import.ps1
```

입력 파일을 지정하지 않으면 `Z:\HDD1\HDD1\aleian` 아래에서 `2025*9*.xlsx` 또는 `2025*09*.xlsx` 패턴의 최신 파일을 찾습니다.

## 산출물

- 앱 JSON: `apps/andong-brewing/imports/<source-name>.json`
- 최신 번들: `apps/andong-brewing/imports/latest-import.js`
- 히스토리 번들: `apps/andong-brewing/imports/import-history.js`
- 비교 PDF: `apps/andong-brewing/.tmp/<source-name>-comparison-report.pdf`
- 현재 월 PDF: `apps/andong-brewing/.tmp/<source-name>-current-report.pdf`
- 아카이브: `apps/andong-brewing/archive/<monthLabel>/`

## 앱 사용

앱은 [index.html](/D:/Codex/AI%20Agent/Thinking-partner/apps/andong-brewing/index.html)에서 바로 열 수 있습니다.

주요 흐름:

- `XLSX 불러오기`로 엑셀을 브라우저에서 직접 읽습니다.
- `최신 변환본` 또는 `월별 히스토리`에서 저장된 월 데이터를 불러옵니다.
- `월 비교`에서 비교 월 A/B를 고릅니다.
- 품목 증감 카드에서 상세 비교 품목을 선택합니다.
- `현재 월 HTML 저장`, `현재 월 인쇄 보기`, `HTML 리포트 저장`, `인쇄 보기`로 보고서를 저장하거나 출력합니다.
- `브라우저 백업 저장`으로 현재 상태와 브라우저 히스토리를 백업합니다.
- 백업 JSON을 다시 불러오면 현재 상태와 브라우저 히스토리가 복원됩니다.
- 브라우저 히스토리 항목은 `Pin/Unpin`, `Delete`, `Show pinned only`, `Clear unpinned browser history`로 관리합니다.

## 개별 PDF 생성

비교 리포트만 생성:

```powershell
node apps\andong-brewing\tools\export-comparison-report-pdf.mjs apps\andong-brewing\.tmp\comparison-report.pdf
```

현재 월 리포트만 생성:

```powershell
node apps\andong-brewing\tools\export-current-report-pdf.mjs apps\andong-brewing\.tmp\current-report.pdf
```

## 검증

계산 검증:

```powershell
node apps\andong-brewing\tools\verify-core.mjs
```

브라우저 통합 검증:

```powershell
node apps\andong-brewing\tools\browser-smoke-test.mjs
```

검증 범위:

- 엑셀 직접 업로드
- 계산 요약
- 월 비교
- 품목 상세 비교
- 브라우저 백업 저장
- 현재 월 HTML 저장
- 히스토리 Pin/Unpin
- 고정 항목 필터
- 히스토리 삭제
- 백업 JSON 복원

## 주의

- PDF 생성은 로컬 Chrome 또는 Edge가 필요합니다.
- `.tmp/`와 `archive/`는 실행 결과물이므로 필요할 때 다시 생성합니다.
- 커밋 대상은 앱 소스, 변환 도구, 검증 스크립트, 문서 중심으로 잡는 것이 가장 깔끔합니다.
