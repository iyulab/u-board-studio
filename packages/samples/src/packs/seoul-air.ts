// Fine dust in five districts of central Seoul, from the city's real-time air readings: each district is a column of air
// that fills with its PM10, coloured by the index's own four grades, against the two lines where the grades change. The
// city publishes a key anyone may try the source with, for five rows — which is why there are five.

import type { Board } from '@iyulab/u-board/domain';
import { CONDENSED, FIGURES, WORDS } from '../drawing-kit.js';
import type { SamplePack } from '../sample-pack.js';
import { snapshot } from '../snapshots/seoul-air.js';

const board: Board = {
  board: {
    theme: 'light',
    accent: '#12395b',
    skin: { palette: { paper: '#eaf3f8', ink: '#12395b', muted: '#5c7a90', rule: '#bfd3df', backdrop: '#eaf3f8' }, font: WORDS },
    fonts: [CONDENSED],
  },
  statuses: {
    good: { tone: 'info', label: '좋음' },
    moderate: { tone: 'ok', label: '보통' },
    bad: { tone: 'warn', label: '나쁨' },
    'very-bad': { tone: 'alarm', label: '매우 나쁨' },
  },
  elements: {
    worst: {
      template: '<section><h1>서울 도심의<br>미세먼지</h1><div><h2>다섯 구 가운데 가장 높은 PM10</h2><p><b>{{max}}</b><span>µg/m³</span></p></div><dl><div><dt>초미세먼지 평균</dt><dd>{{fine | fixed:0}}</dd></div><div><dt>오존 평균</dt><dd>{{ozone | fixed:3}}<small>ppm</small></dd></div></dl></section>',
      style: `section{height:100%;display:flex;flex-direction:column;justify-content:space-between;color:#12395b;font-family:${WORDS}}h1{margin:0;font-size:46px;line-height:1.2;font-weight:700;letter-spacing:-.03em}h2{margin:0 0 22px;font-size:21px;font-weight:600;color:#5c7a90}p{margin:0;display:flex;align-items:flex-end;gap:12px}b{font:600 260px/.76 ${FIGURES};letter-spacing:-.03em;margin-left:-8px}span{font-size:24px;font-weight:600}dl{margin:0}dl div{display:flex;justify-content:space-between;align-items:baseline;border-top:3px solid #12395b;padding:12px 0}dt{font-size:21px;font-weight:600}dd{margin:0;font:600 48px/1 ${FIGURES}}small{font-size:24px;margin-left:6px}`,
      props: { max: 'number', fine: 'number', ozone: 'number' },
    },
    column: {
      template: '<article class="{{grade}}"><i style="height:min(100%,calc(1% * {{pm}}))"></i><em class="l30">30</em><em class="l80">80</em><div style="bottom:min(74%,calc(1% * {{pm}}))"><b>{{pm}}</b></div><h2>{{name}}<span>{{word}}</span></h2></article>',
      style: `article{position:relative;height:100%;overflow:hidden;background:linear-gradient(#f9fcfe,#dcebf4);color:#12395b;font-family:${WORDS}}i{position:absolute;left:0;right:0;bottom:0;background:var(--c)}.good{--c:#4aa3df}.moderate{--c:#58b884}.bad{--c:#f0a03c}.very-bad{--c:#dd4b39}em{position:absolute;left:0;right:0;border-top:2px dashed rgba(18,57,91,.42);font:600 20px/1 ${FIGURES};padding:6px 0 0 14px;color:rgba(18,57,91,.75);text-align:right;padding-right:12px;box-sizing:border-box}.l30{bottom:calc(30% - 26px)}.l80{bottom:calc(80% - 26px)}div{position:absolute;left:18px;padding-bottom:14px}b{font:600 128px/.86 ${FIGURES};letter-spacing:-.02em}h2{position:absolute;left:18px;right:14px;bottom:18px;margin:0;font-size:28px;font-weight:700;color:#0b2338;line-height:1.25}h2 span{display:block;font-size:20px;font-weight:600}`,
      props: { name: 'string', pm: 'number', grade: 'string', word: 'string' },
    },
  },
  data: {
    districts: {
      from: 'seoul-air',
      path: '/json/RealtimeCityAir/1/5/',
      list: '/RealtimeCityAir/row',
      key: 'MSRSTN_NM',
      time: 'MSRMT_DT',
      zone: 'Asia/Seoul',
      fresh: 7200,
      answerTime: '/RealtimeCityAir/row/0/MSRMT_DT',
      fields: {
        MSRSTN_NM: {},
        PM: { unit: 'µg/m³' },
        grade: { at: '/PM', state: ['good', 31, 'moderate', 81, 'bad', 151, 'very-bad'], names: ['좋음', 31, '보통', 81, '나쁨', 151, '매우 나쁨'] },
        max: { derive: { op: 'max', field: 'PM' } },
        fine: { derive: { op: 'avg', field: 'FPM' } },
        ozone: { derive: { op: 'avg', field: 'OZON' } },
        FPM: {},
        OZON: {},
      },
    },
  },
  parts: {
    worst: { as: 'element', element: 'worst', of: 'districts', bind: { max: 'max', fine: 'fine', ozone: 'ozone' } },
    column: { as: 'element', element: 'column', each: 'districts', bind: { name: 'MSRSTN_NM', pm: 'PM', grade: 'grade.status', word: 'grade' } },
  },
  layout: {
    kind: 'canvas',
    size: [1600, 900],
    place: {
      worst: [48, 48, 400, 804],
      column: { 은평구: [500, 0, 216, 900], 서대문구: [721, 0, 216, 900], 종로구: [942, 0, 216, 900], 중구: [1163, 0, 216, 900], 용산구: [1384, 0, 216, 900] },
    },
  },
};

export const seoulAir: SamplePack = {
  id: "seoul-air",
  title: {
    "ko": "서울 도심 미세먼지",
    "en": "Fine dust in central Seoul"
  },
  field: {
    "ko": "환경·대기",
    "en": "Environment & air"
  },
  kind: {
    "ko": "공기 기둥 다섯",
    "en": "Five columns of air"
  },
  domain: "environment",
  styles: [
    "minimal"
  ],
  summary: {
    "ko": "도심 다섯 구의 공기를 기둥 다섯으로 — 미세먼지(PM10)만큼 차오르고, 색은 통합대기환경지수 단계입니다. 점선은 «좋음»과 «보통»이 끝나는 30과 80. 왼쪽은 다섯 구 가운데 가장 높은 값.",
    "en": "The air of five central districts as five columns — each filled as high as its fine dust (PM10), in the colour of its grade in Korea’s air quality index. The dashed lines are 30 and 80, where “good” and “moderate” end. On the left, the highest of the five."
  },
  connectors: [
    {
      "key": "seoul-air",
      "name": "서울시 실시간 대기환경",
      "baseUrl": "http://openapi.seoul.go.kr:8088/{key}",
      "authType": "path",
      "authValue": "sample",
      "sourceError": {
        "path": "/RESULT/CODE",
        "ok": [
          "INFO-000"
        ],
        "messagePath": "/RESULT/MESSAGE"
      },
      "attribution": {
        "text": "서울특별시 서울 열린데이터광장 (공공누리 제1유형)",
        "url": "https://data.seoul.go.kr"
      }
    }
  ],
  board,
  snapshot,
};
