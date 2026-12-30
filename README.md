# sinho

나루상가 사거리와 자라뫼 근처 신호등이 언제 바뀌는지 카카오맵 위에 실시간으로 보여주는 페이지입니다.
https://sinho.yoonjoonseo.site

고3 때 만든 [delboy11/since](https://github.com/delboy11/since)(신호를 영어로 잘못 친 이름)의 신호 계산을 그대로 가져와 버그를 고치고, 화면을 PC와 폰에 맞게 새로 만들었습니다.

## 원리

두 교차로 모두 170초 주기로 반복됩니다. 0시부터 지난 시간을 주기로 나눈 나머지로 지금 어느 구간인지 찾습니다.
주기와 구간 값은 `src/lib/signals.ts`의 `junctions`에 있고, 교차로를 늘리려면 여기에 항목을 추가하면 됩니다.

## 실행

    npm install
    npm run dev
    npm test         # 하루 86,400초를 전부 확인
    npm run build    # dist/ 생성

React, Tailwind CSS, shadcn/ui로 만들었습니다. 카카오맵은 카카오 개발자 콘솔에 등록한 주소에서만 뜨고, 다른 주소에서는 안내 문구가 대신 나옵니다.
화면 문구를 바꾸면 `npm run font`로 글꼴 파일을 다시 만들어야 합니다. `npm run build`에는 포함돼 있습니다.
