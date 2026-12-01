# 시대의 모루 · Epoch Forge

8개 시대를 개척하는 한국어 모바일 방치형 RPG. React 18, Vite, TypeScript, Tailwind, Lucide를 사용한다. 전장과 모루는 자체 제작한 Canvas·SVG로 그리고, 오디오는 Web Audio로 합성한다.

## 실행

Node.js 22.13 이상을 권장한다.

```sh
npm install && npm run dev
npm test
npm run build
npm run preview
```

## 주요 파일

| 경로                       | 역할                                                 |
| -------------------------- | ---------------------------------------------------- |
| src/types/game.ts          | 저장 데이터, 전투, 장비 타입                         |
| src/data/gameData.ts       | 시대, 스킬·펫·탈것, 연구, 가이드, 확률               |
| src/engine/world.ts        | 초기 상태, 능력치, 진화, 세이브 검사                 |
| src/engine/forge.ts        | 단조, 비교, 판매, 증축                               |
| src/engine/growth.ts       | 소환, 편성, 연구, 던전, 리그, 디딤돌                 |
| src/engine/loop.ts         | 시간 경과, 오프라인 수익, 전투 판정                  |
| src/hooks/useGameEngine.ts | Context 상태, 5초 저장, JSON 이동, 이전 세이브 계승  |
| src/components/            | 전투 Canvas, 단조, 수집, 연구, 원정, 소환, 공용 모달 |
| src/utils/                 | 효과음과 숫자 포맷                                   |
| src/App.tsx                | 자원 HUD, 가이드, 탭, 설정, 보상 팝업                |
| src/styles.css             | 모바일 레이아웃, 시대별 색상과 타격 연출             |
| tests/progression.test.ts  | 초반 성장과 경제·전투 회귀 테스트                    |

## 첫 원정

시작 골드 100으로 대장간을 Lv.4까지 증축할 수 있다. 500젬 중 450젬으로 스킬 10회를 소환하고 원정대에서 편성한다. 7번째 단조는 영웅 이상을 보장한다. 1-4를 돌파하고 대장간 Lv.4를 달성하면 청동기 시대로 진화한다. 대장장이 숙련은 누적 EXP에 따라 공격과 체력을 올린다. 보스에 패배하면 이전 스테이지에서 파밍한 뒤 재도전할 수 있다.

설정에서 수동 저장, JSON 내보내기·불러오기와 초기화를 할 수 있다. 기존 잿불 대장간 세이브가 있으면 같은 브라우저에서 최초 실행 시 골드·장비·수집물을 전환하고 기존 스테이지와 연구를 연구점으로 보상한다. 이전 저장 키는 보존한다. 새 게임의 리그 상대는 로컬 AI다.

## Vercel

GitHub 저장소를 Vercel 프로젝트에 연결하고 프로덕션 브랜치를 main으로 선택한다. 루트 디렉터리는 저장소 최상위다. vercel.json이 Vite 빌드 명령과 dist 출력 경로를 지정한다. 환경 변수는 필요하지 않다.
