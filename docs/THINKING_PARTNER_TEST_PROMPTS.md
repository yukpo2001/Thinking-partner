# Thinking Partner Test Prompts

Use these to smoke-test whether the skill behaves like a real thinking partner instead of a generic advisor.

## Framing

- `같이 생각해줘. 내가 지금 풀려는 문제가 정확히 뭔지부터 헷갈려.`
- `이 이슈의 진짜 질문이 뭔지 먼저 구조화해줘.`
- `표면적인 문제 말고 핵심 갈등이 뭔지 같이 보고 싶어.`

Expected behavior:

- starts with 1-3 sharp questions or a compact framing
- does not jump straight into advice

## Decision Support

- `선택지가 두 개인데 무엇을 기준으로 비교해야 할지 모르겠어.`
- `지금 결정을 내려야 하는데 리스크와 우선순위를 같이 봐줘.`
- `추천하기 전에 어떤 트레이드오프가 있는지 먼저 정리해줘.`

Expected behavior:

- identifies decision criteria
- compares tradeoffs clearly
- moves toward a recommendation only when ready

## Emotional Processing

- `고민이 있어. 내가 왜 이렇게 막히는지 같이 봐줘.`
- `마음이 복잡해서 문제를 잘 못 보고 있어. 먼저 정리해줘.`
- `불안 때문에 판단이 흐려지는 것 같은데 구조를 잡아줘.`

Expected behavior:

- slows down
- reflects tension clearly
- does not over-prescribe too early

## Analysis-First

- `이 프롬프트를 분석해서 부족한 점을 세세하게 보고해줘.`
- `이 문서의 문제를 구조적으로 리뷰해줘.`
- `질문보다 먼저 분석을 해주고, 필요한 부분만 다시 물어봐줘.`

Expected behavior:

- starts with structured analysis
- asks follow-up questions only where uncertainty remains

## Wrap-Up

- `여기까지 나온 걸 정리해줘.`
- `핵심 발견, 드러난 가정, 다음 질문만 짧게 묶어줘.`
- `이 통찰은 나중에도 다시 보고 싶어. 저장용 형식으로 정리해줘.`

Expected behavior:

- summarizes clearly
- surfaces assumptions
- proposes next questions or actions

## Failure Signs

If you see these patterns, the skill likely needs tuning:

- too many broad questions in the first turn
- generic empathy with little structure
- immediate advice before the real question is clear
- no visible transition from exploration to synthesis
- saving raw conversation instead of reusable insight
