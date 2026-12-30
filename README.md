# GIOON

**서비스 주소: https://gioon.vercel.app**

사주·오행으로 오늘의 운세, 필요한 기운, 행운 컬러(메인·보조·포인트), 추천 양말을 보여 주는 모바일 우선 웹앱.

## 실행

```bash
npm install
npm run dev        # http://localhost:3000
npx vitest run     # 사주 계산·운세 일관성 테스트
npm run build
```

## 구조

| 경로 | 역할 |
| --- | --- |
| `src/lib/saju/` | 네 기둥(`calc.ts`), 십이운성·공망·합충형파해·대운·세운·월운(`detail.ts`), 오행 분석, 신살. 기준은 [docs/CALCULATION.md](docs/CALCULATION.md) |
| `src/lib/fortune/` | 일진 기반 하루 운세와 근거, 행운 컬러·아이템 (날짜+프로필로 결정적), 일·주·월·연 8개 분야 흐름(`flow.ts`), 궁합(`compat.ts`) |
| `src/lib/cards.ts`, `cardDraw.ts` | 공유 카드 8장의 글과 그림(canvas). 이름은 사용자가 켤 때만 |
| `src/lib/consult.ts` | 상담. 질문을 규칙으로 읽어 계산 결과로만 답한다. 외부 호출 없음 |
| `src/lib/life.ts`, `src/lib/insight.ts`, `src/lib/ziwei/` | 인생 타임라인, 영역별 분석, 자미두수 명반 |
| `src/lib/store.ts` | localStorage 저장 (프로필·인물·사건·기록·설정) |
| `src/lib/weather.ts` | 오늘 날씨 (Open-Meteo, 키 불필요). 기본 서울, '내 위치'는 좌표를 약 1km 단위로 반올림해 기기에만 저장 |
| `src/three/` | 단일 WebGL 캔버스(drei View 공유), 오행 마스코트, 양말·선물 상자 |
| `src/components/` | 화면(오늘, 명반, 인연, 흐름, 나와 그 안의 수집함·설정), 온보딩, 바텀시트. 디자인 규칙은 `docs/DESIGN.md` |

## 알려진 한계

- 균시차(진태양시) 미반영, 음력 입력은 2050년까지
- 목록에 없는 해외 도시는 직접 고른 시차와 표준 자오선으로 계산
- 자미두수 잡성과 해석 문장은 독립 자료와 대조하지 않음

## 테스트 자료 원칙

실제 사용자·지인의 이름과 출생 정보는 코드, 테스트, 문서, 로그에 넣지 않는다. 필요한 인물은 `src/lib/fictional.ts`의 `fictionalPerson(번호)`로 만든다.

운세는 전통 명리학에 따른 상징적 해석이며 확률적 예측이 아닙니다.
