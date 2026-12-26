// Seoul's 25 districts on a hexagon tile map, each with its PM10 now from AirKorea's stations: one tile a district, every
// tile the same size, so that a small district is as easy to read as a large one, with the river where it runs. The
// source lists roadside stations too; only the 25 named after a district are asked for.

import type { Board } from '@iyulab/u-board/domain';
import { CONDENSED, FIGURES, WORDS, drawing } from '../drawing-kit.js';
import type { SamplePack } from '../sample-pack.js';
import { snapshot } from '../snapshots/seoul-districts-air.js';

/** Where each district's tile stands: its row, and its place along the row (half steps, as hexagons pack). */
const TILES: readonly (readonly [string, number, number])[] = [
  ['강북구', 0, 3.5], ['도봉구', 0, 4.5], ['노원구', 0, 5.5],
  ['은평구', 1, 2], ['종로구', 1, 3], ['성북구', 1, 4], ['동대문구', 1, 5], ['중랑구', 1, 6],
  ['마포구', 2, 1.5], ['서대문구', 2, 2.5], ['중구', 2, 3.5], ['성동구', 2, 4.5], ['광진구', 2, 5.5],
  ['강서구', 3, 0], ['양천구', 3, 1], ['영등포구', 3, 2], ['용산구', 3, 3], ['강동구', 3, 6],
  ['구로구', 4, 1.5], ['동작구', 4, 2.5], ['서초구', 4, 3.5], ['강남구', 4, 4.5], ['송파구', 4, 5.5],
  ['금천구', 5, 2], ['관악구', 5, 3],
];
const at = (row: number, column: number): [number, number, number, number] => [48 + column * 142, 26 + row * 124, 136, 156];

const RIVER = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
<rect width="1600" height="900" fill="#101c33"/>
<path d="M-20 300 C120 340 180 400 300 410 S520 420 640 480 S830 500 930 440 S1010 320 1090 280" fill="none" stroke="#2b67b0" stroke-width="58" stroke-linecap="round"/>
<path d="M1120 0H1600V900H1120Z" fill="#0b1426"/></svg>`);

const board: Board = {
  board: {
    theme: 'dark',
    accent: '#63b3ff',
    skin: { palette: { paper: '#0b1426', ink: '#f3f7ff', muted: '#93a6c8', rule: '#223250', backdrop: '#101c33' }, font: WORDS },
    fonts: [CONDENSED],
  },
  statuses: {
    good: { tone: 'info', label: '좋음' },
    moderate: { tone: 'ok', label: '보통' },
    bad: { tone: 'warn', label: '나쁨' },
    'very-bad': { tone: 'alarm', label: '매우 나쁨' },
    none: { tone: 'off', label: '점검 중' },
  },
  elements: {
    tile: {
      template: '<article class="{{grade}}"><i></i><div><h2>{{name}}</h2><b>{{pm}}</b></div></article>',
      style: `article{position:relative;height:100%;display:grid;place-items:center;font-family:${WORDS};color:#071a33;text-align:center}i{position:absolute;inset:0;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);background:var(--c)}div{position:relative}h2{margin:0 0 4px;font-size:20px;font-weight:700;white-space:nowrap}b{font:600 62px/.9 ${FIGURES}}.good{--c:#6fbcff}.moderate{--c:#6fd39c}.bad{--c:#ffb347}.very-bad{--c:#ff6a55}.none{--c:#2a3b5c;color:#aebddb}`,
      props: { name: 'string', pm: 'string', grade: 'string' },
    },
    mean: {
      template: '<section><h1>서울 25개 구<br>미세먼지</h1><p><b>{{mean | fixed:0}}</b><span>µg/m³<br>평균 PM10</span></p></section>',
      style: `section{height:100%;display:flex;flex-direction:column;justify-content:space-between;color:#f3f7ff;font-family:${WORDS}}h1{margin:0;font-size:38px;line-height:1.25;font-weight:700;letter-spacing:-.02em}p{margin:0;display:flex;align-items:flex-end;gap:16px}b{font:600 210px/.78 ${FIGURES};letter-spacing:-.03em}span{font-size:21px;line-height:1.4;color:#93a6c8;font-weight:600}`,
      props: { mean: 'number' },
    },
    key: {
      template: '<ul><li class="a">좋음</li><li class="b">보통</li><li class="c">나쁨</li><li class="d">매우 나쁨</li><li class="e">점검</li></ul>',
      style: `ul{height:100%;margin:0;padding:0;list-style:none;display:flex;gap:14px;align-items:center;color:#c8d5ee;font:600 17px/1 ${WORDS}}li{white-space:nowrap}li::before{content:'';display:inline-block;width:15px;height:17px;margin-right:7px;vertical-align:-3px;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);background:var(--c)}.a{--c:#6fbcff}.b{--c:#6fd39c}.c{--c:#ffb347}.d{--c:#ff6a55}.e{--c:#4a5d83}`,
    },
  },
  data: {
    districts: {
      from: 'air-korea',
      path: '/getCtprvnRltmMesureDnsty?returnType=json&sidoName=%EC%84%9C%EC%9A%B8&numOfRows=100&pageNo=1&ver=1.0',
      list: '/response/body/items',
      key: 'stationName',
      where: { stationName: { in: TILES.map(([name]) => name) } },
      time: 'dataTime',
      zone: 'Asia/Seoul',
      fresh: 7200,
      fields: {
        stationName: {},
        pm10Value: { label: 'PM10' },
        pm10Grade: { state: { '1': 'good', '2': 'moderate', '3': 'bad', '4': 'very-bad', '*': 'none' } },
        mean: { derive: { op: 'avg', field: 'pm10Value' } },
      },
    },
  },
  parts: {
    tile: { as: 'element', element: 'tile', each: 'districts', bind: { name: 'stationName', pm: 'pm10Value', grade: 'pm10Grade.status' } },
    mean: { as: 'element', element: 'mean', of: 'districts', bind: { mean: 'mean' } },
    highest: { as: 'bar-list', of: 'districts', title: '높은 순서', frame: 'none', label: 'stationName', value: 'pm10Value', state: 'pm10Grade', sort: 'desc', maxItems: 7, max: 80 },
    key: { as: 'element', element: 'key' },
  },
  layout: {
    kind: 'canvas',
    size: [1600, 900],
    background: RIVER,
    place: {
      tile: Object.fromEntries(TILES.map(([name, row, column]) => [name, at(row, column)])),
      mean: [1168, 48, 384, 330],
      highest: [1168, 410, 384, 390],
      key: [1168, 818, 384, 34],
    },
  },
};

export const seoulDistrictsAir: SamplePack = {
  id: "seoul-districts-air",
  title: {
    "ko": "서울 25개 구 미세먼지",
    "en": "Fine dust in Seoul’s 25 districts"
  },
  field: {
    "ko": "환경·대기",
    "en": "Environment & air"
  },
  kind: {
    "ko": "육각 타일 지도",
    "en": "Hexagon tile map"
  },
  domain: "environment",
  styles: [
    "drawing",
    "control-room"
  ],
  summary: {
    "ko": "서울 25개 구를 육각 타일로 — 이웃한 구가 이웃한 칸에 놓이고, 한강이 그 사이를 흐릅니다. 타일마다 PM10과 등급 색, 측정을 쉬는 구는 비워 둡니다. 오른쪽은 스물다섯 구의 평균과 높은 순서. 원천이 이용자마다 키를 발급해, 설치본에서 만들 때 발급받은 키가 필요합니다.",
    "en": "Seoul’s 25 districts as hexagon tiles — neighbours stay neighbours, and the Han runs between them. Each tile has its PM10 in the colour of its grade; one whose station rests is left hollow. On the right, the mean of the twenty-five and the highest first. The source issues each user a key, so creating it in an installation needs one."
  },
  connectors: [
    {
      "key": "air-korea",
      "name": "에어코리아 대기오염정보",
      "baseUrl": "https://apis.data.go.kr/B552584/ArpltnInforInqireSvc",
      "authType": "query",
      "authParamName": "serviceKey",
      "ownKey": {
        "signUpUrl": "https://www.data.go.kr",
        "env": "DATA_GO_KR_KEY",
        "hint": "공공데이터포털이 주는 두 키 가운데 일반 인증키(Decoding)를 넣습니다."
      },
      "sourceError": {
        "path": "/response/header/resultCode",
        "ok": [
          "00"
        ],
        "messagePath": "/response/header/resultMsg"
      },
      "attribution": {
        "text": "한국환경공단 에어코리아 (공공데이터포털)",
        "url": "https://www.airkorea.or.kr"
      }
    }
  ],
  board,
  snapshot,
};
