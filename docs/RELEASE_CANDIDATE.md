# GIOON 2.0 출시 (2026-12-30)

브랜치 `gioon-2-engine`. 디자인은 [DESIGN.md](DESIGN.md), 계산 규칙과 출처는 [CALCULATION.md](CALCULATION.md).

## 실행

```bash
npm ci
npm test
npm run build
npm start
```

## 확인한 것

- 단위 테스트 68개: 만세력·대운은 `manseryeok`, 절기는 `astronomy-engine`, 자미두수는 `@orrery/core`와 대조.
- Chrome에서 iPhone 15 크기와 320×568: 가로 넘침 0, 44px 미만 버튼 0, 스크립트 오류 0.
- iPhone 18 Pro 시뮬레이터(iOS 27) Safari: 입력, 3D, 명반, 상담, 수집함, 카드 8장 공유 창.
- 3D를 못 쓰는 기기와 '동작 줄이기': 평면 그림과 정지 화면으로 대체.
- 이전 운영 버전이 저장한 프로필, 인물, 날짜 기록이 새 버전에서 그대로 열린다.
- 개인정보: 저장소에 실제 생년월일 없음. 외부 요청은 날씨뿐이며 위치만 보낸다. '모든 기록 지우기'는 위치와 날씨 임시 저장까지 지운다.
- 접근성(axe): 글자 대비 기준 4.5:1 충족. 첫 화면에 main 영역 표시가 없는 것과 낭독 문구가 화면 글자와 다른 버튼은 남아 있다.

## 확인하지 못한 것

- 실제 iPhone 기기의 속도, 발열, 사진첩 저장 완료.
- 해석 문장과 자미두수 잡성의 원전 대조, 해외 출생 사주의 다른 만세력 대조.
- `npm audit`의 cross-spawn 경고(Windows 전용 경로, 개발 도구)는 그대로 두었다.
