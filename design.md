# 암 위험 인포시트 (Im-ok) — 설계 및 개발 기록

> 나이·성별을 입력하면 국가암등록통계 기반으로 암 발생률·누적 위험·검진 가이드를 한눈에 보여주는 웹앱.
> 이 문서는 현재까지 구현된 기능/상태와 주요 수정 이력을 기록하며, **다른 PC·Cursor 세션에서도 일관되게 작업**하기 위한 참조용이다.

최종 업데이트: 2026-06-01 (RiskTab 파트 B·인쇄·GuideTab 위험인자 섹션 반영)  
GitHub: `https://github.com/drhyeyoon-svg/im-ok`

---

## 0. 다른 PC에서 이어서 작업하기

```bash
git clone https://github.com/drhyeyoon-svg/im-ok.git
cd im-ok
npm install
npm run build:data && npm run build:cumulative   # JSON 생성 (필수)
npm run dev
```

- Node.js 18+ 권장. 패키지 매니저: npm.
- **계산 엔진(`calculator.ts`, `lifeTable.ts`)은 함부로 수정하지 말 것.** UI·표시만 변경할 때는 탭 컴포넌트 위주로.
- shadcn/ui는 **Tailwind v3 클래식(Radix)** 버전만 사용. v4 `base-nova` 스타일 금지.
- 데이터 CSV 원본: `public/data/` (KOSIS). 파싱 결과 JSON: `src/lib/data/` (prebuild로 재생성).
- 검증 URL: `/result?age=52&sex=M`, `/result?age=76&sex=F`, `/result?age=102&sex=M`(99세+ 안내)

---

## 1. 기술 스택

| 구분 | 내용 |
|------|------|
| 프레임워크 | Next.js 14 (App Router) — `14.2.35` |
| 언어 | TypeScript 5 |
| 스타일 | Tailwind CSS 3.4 + CSS 변수 디자인 토큰 |
| UI 컴포넌트 | shadcn/ui (classic, Radix UI 기반) |
| 차트 | Canvas API(도넛 링) + Recharts 3(세로 막대그래프) |
| 데이터 파이프라인 | `tsx` 빌드타임 스크립트 + `papaparse` |
| 아이콘 | lucide-react |
| 폰트 | Pretendard (CDN) + Noto Sans KR (fallback) |
| 배포 | Vercel 예정 |

---

## 2. 디렉터리 구조

```
src/
├── app/
│   ├── page.tsx              # 메인 입력
│   ├── result/page.tsx       # 결과 (client, useSearchParams + Suspense)
│   └── layout.tsx
├── components/
│   ├── InputForm.tsx         # 나이(20세 이상)/성별 입력
│   ├── tabs/
│   │   ├── OverviewTab.tsx
│   │   ├── RiskTab.tsx
│   │   └── GuideTab.tsx
│   └── ui/                   # shadcn classic
├── lib/
│   ├── types.ts              # RiskFactor, CancerGuideEntry 등
│   ├── ageUtils.ts
│   ├── calculator.ts         # calcCumulativeRisk, getCumulativeRiskFromTable 등
│   ├── lifeTable.ts
│   ├── infosheet.ts          # buildInfosheet (OverviewTab 등)
│   ├── colors.ts
│   ├── parsers/
│   └── data/
│       ├── *.json            # prebuild 생성 + 정적 메타
│       ├── cancerGuide.json  # 암종별 확진 가이드 (정적)
│       ├── riskFactors.json  # 위험인자 메타 (정적, GuideTab)
│       └── index.ts
scripts/
├── parseData.ts
└── buildCumulativeTable.ts
public/data/                  # 원본 CSV
design.md                     # ← 이 문서 (작업 전 반드시 확인)
```

---

## 3. 데이터 파이프라인

```
public/data/*.csv ──(parseData.ts)──▶ incidence.json, survival.json, lifeTable.json
                                            │
                  (buildCumulativeTable.ts) ▼
                              cumulativeRiskTable.json
```

### package.json scripts
```jsonc
"build:data":       "tsx scripts/parseData.ts",
"build:cumulative": "tsx scripts/buildCumulativeTable.ts",
"prebuild":         "npm run build:data && npm run build:cumulative",
"build":            "next build"
```

### 주요 JSON
| 파일 | 용도 |
|------|------|
| `incidence.json` | 연령군별 조발생률 + 추세 |
| `survival.json` | 5년 생존율 |
| `lifeTable.json` | 생명표(5세 연령군) |
| `cumulativeRiskTable.json` | 0세~연령군 끝 **현재까지 누적** lookup (M/F × 20~89세 × 18암종) |
| `cancerGuide.json` | 암종별 검진/확진/포인트 (`CANCER_GUIDE`) |
| `riskFactors.json` | 위험인자 목록 (`RISK_FACTORS`) — icon, label, sexFilter, desc, cancerCodes |
| `cancers.json`, `screening.json` | 메타·검진 정적 데이터 |

> `cumulativeRiskTable.json`은 `.gitignore` 제외(커밋 포함). clone 후 `prebuild`로 재생성 가능.

### 정적 메타 타입 (`types.ts` / `data/index.ts`)
| export | 설명 |
|--------|------|
| `CANCER_GUIDE` | `CancerGuideMap` — 암종별 검진/확진/포인트 |
| `RISK_FACTORS` | `RiskFactor[]` — id, icon, label, sexFilter, desc, cancerCodes |

---

## 4. 핵심 계산 로직 (`calculator.ts`)

> ⚠️ `calcCumulativeRisk`, `calcResidualRisk` **수정 금지**(검증 기준). UI만 변경할 것.

| 함수 | 설명 |
|------|------|
| `calcCumulativeRisk` | 생명표 보정 IARC 누적 (%) |
| `calcResidualRisk` | `fromAge=currentAge`, 기본 `toAge=84` **잔여 누적** |
| `getCumulativeRiskFromTable` | 사전계산 **현재까지 누적**. `age>89` → 89 cap, `age>=85` → 89 cap |
| `getIncidenceByAge` | 현재 연령군 암종별 발생률(높은 순) |
| `getMortalityRanking` | 발생률×(1−생존율) 가중 순위 |

### 개념 구분 (혼동 금지)
- **현재까지 누적**: 0세 ~ (현재 나이 연령군 끝). `getCumulativeRiskFromTable` / `cumulativeRiskTable.json`
- **잔여 누적**: 현재 나이 ~ 84세. `calcResidualRisk`. **`age>=85`면 OverviewTab에서 "산출 기준 초과"**

### 85세·99세 이상 입력 정책
- 입력: **20세 이상**, 상한 없음(99세+ 허용).
- 통계 데이터: 85+ 연령군 **통합 구간** 값 사용.
- 99세 이상도 **85세 이상과 동일한 값**으로 계산·표시(lookup cap 89세).
- `result/page.tsx`: `age>=85` amber 배너. `age>=99` 추가 문구.

### 검증 앵커 (남성 ALL 누적)
- 84세: **39.57%** (공표 39.3% 근접)

---

## 5. 화면별 구현 상태 (현행)

### 5.1 입력 (`InputForm.tsx`)
- `MIN_AGE=20`, **상한 없음**. placeholder `20세 이상`.
- 99세 이상 입력 시 안내(회색): "99세 이상도 85세 이상과 동일한 값으로 계산됩니다."
- 성별 M/F 토글 → `/result?age=&sex=`

### 5.2 결과 (`result/page.tsx`)
- `isValid`: `age>=20`, 정수, `sex` M/F.
- 헤더 아래 **85세+ amber 배너** (`print:hidden`). 99세+ 추가 1줄.
- 탭 3개 + **PDF 저장** (`window.print()`).
  - 클릭 시 `alert`: 인쇄 설정에서 **배경 그래픽(배경 색상)** 켜야 색상 출력됨 안내.
- **인쇄용 블록** (`hidden print:block`): 탭 UI 숨기고 3탭 순서대로 출력.
  - `PrintSection`: `first` prop — 첫 섹션(전체 개요)은 `breakBefore: avoid` + `marginTop: 16px`, 2·3번째부터 `breakBefore: page`.
- ⓘ 앱 소개 모달, footer 면책·개발자 표기 (`print:hidden`).

### 5.2a 인쇄 CSS (`globals.css` `@media print`)
- 전 요소 `print-color-adjust: exact`, A4 `@page` (여백 16mm×12mm).
- 페이지 나눔: `tr`, `li`, 카드(`borderRadius` inline), Recharts/canvas, 리스트 항목 등 `break-inside: avoid`.
- **`section`에는 `break-inside: avoid` 미적용** — `PrintSection`의 `breakBefore`와 충돌 방지.
- 유틸: `.print:hidden`, `.print:block`.

### 5.3 OverviewTab
- 타일1: 전체 조발생률 `%` + "10만 명 중 N명"
- 타일2: **위** 현재까지 누적(링, `getCumulativeRiskFromTable`) / **아래** 잔여 누적(숫자, `#5DCAA5`). `over85` → 잔여 안내문
- 타일3: 1위 암종 `%` + N명/10만
- TOP5: `%` 메인 + `(rate/10만)` 보조
- 미니링: `getCumulativeRiskFromTable`, "0세~현재"

### 5.4 RiskTab — 사망위험 순위 표 (최신)

**컬럼 (5열):** `순위 | 암종 | 사망률↕ | 빈도↕ | 암부담↕`

| 열 | 내용 |
|----|------|
| 순위 | `text-right`, `tabular-nums` |
| 암종 | 암종명 **`text-center`**. 특성 뱃지는 **암부담 열 아래**로 이동 |
| 사망률 | `100−생존율`. 색: ≥70% coral / 40~69% amber / <40% teal. `text-right` |
| 빈도 | 바(`w-10`, `#9FE1CB`) + `%` + **`{반올림}명/10만명`** 2줄 (하단 정수 반올림) |
| 암부담 | `burden=rate×(1−생존율/100)`. 바+숫자+**특성 뱃지** |

- **헤더 전체 `text-center`**. 정렬 버튼: `inline-flex` (사망률만 th `text-right` + 버튼 `ml-auto`).
- **colgroup:** 28px | auto | 68px | 120px | 90px
- **정렬:** `SortKey = 'deathRate' | 'incidence' | 'burden'`. `asc` = 값 높은 순.
- **토글:** `[TOP 10] / [전체 보기]`. `filteredRows` → `sortedRows` → `displayedRows`.
- **maxBurden**은 `sortedRows` 전체 기준.
- 오른쪽 sticky: "이 나이 호발암 TOP5"

**파트 B — 암종별 연령대 발생 비중 (최신 UI)**

- **암종 pill 2줄 구조** (`selectedCancer` 상태, 성별 변경 시 `filteredTabs[0]`으로 초기화):
  - 1줄 **호발암**: `INCIDENCE_TOP5` = `CANCER_TABS_BASE` 성별 필터 후 앞 5개 → 선택 시 **teal**
  - 2줄 **암부담**: `BURDEN_TOP5` = `getIncidenceByAge` burden 내림차순 TOP5 → 선택 시 **coral**
- Recharts 세로 막대: 현재 연령 `#0F6E56` + "← 현재". 차트 데이터·색상·축 로직 유지.
- **툴팁 (`CustomTooltip`)**: `getCumulativeRiskFromTable` **사용 안 함**.
  - `chartData` → `chartDataWithCumul`에서 연령대 `value`(비중 %) 순차 합산 → `cumulShare`.
  - 문구: **이 연령대 비중** / **이 연령대까지 누적** (`payload[0].payload.cumulShare`).

### 5.5 GuideTab
- **2컬럼 상단**
  - 섹션1: 국가 권고 검진 (`GuideList` + 나이/성별 조건)
  - 섹션2: **위험인자별 연관 암종** (~~조건부 상담 목록~~ 교체)
    - `RISK_FACTORS` + `sexFilter` 필터 → pill 토글 (`selectedFactor`)
    - 선택 시: 설명 + 연관 암종 목록 (`factorCancers`)
    - 각 암종: 발생률(%), 암부담 수치, burden 비율 바 (색: ≥20 coral / ≥5 amber / else teal)
    - 데이터: `getIncidenceByAge` + `factor.cancerCodes` 매칭
- 섹션3: 검진 전 확인 포인트 (`CHECKPOINTS`)
- **섹션4 "암 부담 TOP 5 — 확진 가이드"**
  - `burdenTop5`: **`getIncidenceByAge` 전체** → `rate>0 && survival!=null` → burden 내림차순 TOP5  
    (~~`buildInfosheet.topRisks`~~ 사용 안 함)
  - `CANCER_GUIDE[cancerCode]`로 검진/확진/포인트 표시. 없으면 skip.

---

## 6. 디자인 토큰

```
--teal #0F6E56 / --teal-lt #E1F5EE
--coral #D85A30 / --amber #EF9F27 / --blue #378ADD
--surface #FFFFFF / --bg #F4F3EF
보조: #5DCAA5(잔여 누적), #9FE1CB(빈도 바), #92600A(85+ 배너 텍스트)
```

---

## 7. Changelog (전체)

| 세트 | 내용 |
|------|------|
| 초기 | Next.js 14 + Phase2 엔진 + CSV 파이프라인 + Canvas 도넛 |
| 1 | 나이 20~89, % 표기, RiskTab 2열, 잔여 누적 확인 |
| 2 | `cumulativeRiskTable.json`, 현재까지/잔여 누적 분리 |
| 3 | RiskTab TOP10/전체, Recharts 세로 막대 |
| 4 | `CANCER_TABS_BASE` 고정 pill |
| 5 | 사망률/빈도/암부담 컬럼, `SortKey` burden 추가 |
| 6 | 표 UI: 특성→암부담 아래, 헤더 중앙, 암종명 중앙, colgroup |
| 7 | 입력 20세+ 무상한, 85+/99+ 배너, GuideTab 섹션4 + `cancerGuide.json` |
| 8 | GuideTab `burdenTop5` → `getIncidenceByAge` 기준(RiskTab과 동일 소스) |
| 9 | RiskTab 파트 B: 호발암/암부담 2줄 pill, 툴팁 누적 비중(`chartDataWithCumul`) |
| 10 | RiskTab 빈도 하단 `{Math.round}명/10만명` 표기 |
| 11 | PDF/인쇄: `globals.css` print 규칙, `PrintSection`+`first`, 배경 그래픽 alert |
| 12 | `riskFactors.json` + `RiskFactor` 타입 + GuideTab 위험인자별 연관 암종 UI |

---

## 8. 알려진 이슈

- 결과 페이지는 클라이언트 렌더 → SSR HTML에 탭 내용 없음.
- 중간 연령 누적값은 공표 곡선보다 다소 높을 수 있음(엔진 미수정).
- `parseData.ts`는 `life_table.csv` 참조 — `public/data/` 파일명 확인.

---

## 9. 실행

```bash
npm install
npm run prebuild    # 또는 build:data && build:cumulative
npm run dev
npm run build && npm start
```
