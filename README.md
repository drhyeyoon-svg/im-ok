# I'm OK · 암 위험 인포시트

나이와 성별을 입력하면 주요 암종의 **발생률**, **누적 위험도**, **권장 검진 가이드**를 인포시트 형태로 보여주는 웹앱입니다.

> ⚠️ 본 서비스의 수치는 국가암등록통계를 참고해 단순화한 **예시 데이터**이며, 실제 개인의 위험도와 다를 수 있습니다. 의학적 진단을 대체하지 않습니다.

## 기술 스택

- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS** (v3)
- **shadcn/ui** (Radix 기반 컴포넌트)
- **Recharts** (차트)
- **Vercel** 배포 대상

## 시작하기

```bash
npm install
npm run dev      # 개발 서버 (http://localhost:3000)
npm run build    # 프로덕션 빌드
npm start        # 프로덕션 서버
```

## 폴더 구조

```
src/
├── app/
│   ├── page.tsx              # 메인 입력 페이지
│   ├── result/page.tsx       # 결과 인포시트 페이지 (searchParams 기반)
│   └── layout.tsx            # 루트 레이아웃 (Pretendard / Noto Sans KR)
├── components/
│   ├── InputForm.tsx         # 나이/성별 입력 폼
│   ├── ResultView.tsx        # 탭을 묶는 클라이언트 래퍼
│   ├── tabs/
│   │   ├── OverviewTab.tsx   # 탭1: 전체 발생률 + 누적 위험
│   │   ├── RiskTab.tsx       # 탭2: 암종별 위험도
│   │   └── GuideTab.tsx      # 탭3: 검진 가이드
│   └── ui/                   # shadcn/ui 공통 컴포넌트
├── lib/
│   ├── data/                 # CSV 파싱 결과 JSON + 로더
│   ├── calculator.ts         # 핵심 확률 계산 로직
│   ├── colors.ts             # 디자인 토큰 → 색상 매핑
│   └── types.ts              # TypeScript 타입 정의
public/
└── data/                     # 원본 CSV 파일 (incidence.csv, screening.csv)
```

## 디자인 시스템

`src/app/globals.css`의 `:root`에 디자인 토큰을 정의하고, `tailwind.config.ts`에서 색상으로 매핑했습니다.

| 토큰 | 값 | 용도 |
| --- | --- | --- |
| `--teal` | `#0F6E56` | 주요 강조색 (primary) |
| `--coral` | `#D85A30` | 위험/경고 (destructive) |
| `--blue` | `#378ADD` | 보조 강조 |
| `--amber` | `#EF9F27` | 보조 강조 |
| `--bg` | `#F4F3EF` | 페이지 배경 |
| `--surface` | `#FFFFFF` | 카드 표면 |

폰트는 **Pretendard**(CDN)를 우선 사용하고, 폴백으로 **Noto Sans KR**(`next/font/google`)을 적용합니다.

## 핵심 계산 로직 (`lib/calculator.ts`)

- **연간 발생률**: 연령구간 × 성별 기준 10만명당 발생률
- **누적 위험**: 각 나이의 `(1 - 연간발생확률)`을 곱해 구간 내 1회 이상 발생할 확률을 계산
  - 10년 위험, 84세까지의 평생 위험 제공
- 성별 한정 암종(유방·자궁경부·전립선)은 자동 필터링

## 데이터

- `public/data/*.csv` — 원본 CSV (사람이 읽고 편집하는 소스)
- `src/lib/data/*.json` — 앱에서 사용하는 파싱 결과 JSON

데이터를 갱신하려면 CSV를 수정한 뒤 동일 내용을 JSON에도 반영하세요.
