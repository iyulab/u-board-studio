// Gwanghwamun now, from Seoul's real-time city data: one question first — is it crowded? — answered by a field of colour
// that takes a third of the board, so it is read from across a room. Then the plan with the bikes left at each station
// where it stands, and what is coming. One answer of the source carries all of it, under a key anyone may try it with.

import type { Board, Query } from '@iyulab/u-board/domain';
import { CONDENSED, FIGURES, WORDS, drawing } from '../drawing-kit.js';
import type { SamplePack } from '../sample-pack.js';
import { snapshot } from '../snapshots/gwanghwamun.js';

const CITY = '/json/citydata/1/5/%EA%B4%91%ED%99%94%EB%AC%B8%C2%B7%EB%8D%95%EC%88%98%EA%B6%81';
const read = (more: Partial<Query>): Query => ({ from: 'seoul-city-data', path: CITY, zone: 'Asia/Seoul', ...more });

const PLAN = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
<rect width="1600" height="900" fill="#fbfaf5"/><rect x="540" width="660" height="900" fill="#ebe8dc"/>
<g fill="#cfe0bd"><path d="M735 0H1030V74H735Z"/><rect x="696" y="664" width="138" height="124"/><rect x="850" y="124" width="44" height="250"/><ellipse cx="940" cy="745" rx="24" ry="19"/></g>
<g fill="none" stroke="#fff" stroke-width="22" stroke-linejoin="round"><path d="M540 93H1200M872 93L896 683 818 900M540 440H872M890 447H1200M921 707H1200"/></g>
<path d="M926 509L1078 521 1200 527" fill="none" stroke="#7db9dc" stroke-width="10"/>
<g font-family="'Noto Sans KR','Malgun Gothic',sans-serif" font-size="17" font-weight="600" fill="#6d6a5a" text-anchor="middle"><text x="882" y="42" fill="#55703f" font-size="21">경복궁</text><text x="765" y="732" fill="#55703f" font-size="21">덕수궁</text><text x="600" y="78">사직로</text><text x="600" y="425">새문안로</text><text x="1150" y="432">종로</text><text x="1150" y="692">을지로</text><text x="1120" y="505" fill="#2f7fa8">청계천</text><text x="1008" y="668">서울시청</text><text x="1036" y="262">종로구청</text></g></svg>`);

/** Where each bicycle station stands on the plan (its centre). */
const BIKES: Record<string, [number, number]> = {
  'ST-119': [776, 350], 'ST-1611': [958, 478], 'ST-121': [990, 318], 'ST-977': [668, 822], 'ST-3297': [916, 756], 'ST-3090': [1072, 120],
};

const board: Board = {
  board: {
    theme: 'light',
    accent: '#23231d',
    skin: { palette: { paper: '#fbfaf5', ink: '#23231d', muted: '#6d6a5a', rule: '#d9d5c5', backdrop: '#fbfaf5' }, font: WORDS },
    fonts: [CONDENSED],
  },
  statuses: {
    calm: { tone: 'ok', label: '여유' },
    usual: { tone: 'info', label: '보통' },
    busy: { tone: 'warn', label: '약간 붐빔' },
    packed: { tone: 'alarm', label: '붐빔' },
    plenty: { tone: 'ok', label: '넉넉' },
    few: { tone: 'warn', label: '한두 대' },
    none: { tone: 'alarm', label: '없음' },
  },
  elements: {
    crowd: {
      template: '<section class="{{state}}"><h1>광화문 · 덕수궁,<br>지금</h1><p class="word">{{word}}</p><p class="n">많아야 <b>{{people | grouped:0}}</b>명</p><time>{{at}} 기준</time></section>',
      style: `section{height:100%;box-sizing:border-box;padding:48px;display:flex;flex-direction:column;background:var(--c);color:var(--i);font-family:${WORDS}}.calm{--c:#1f8a5b;--i:#fff}.usual{--c:#2f6fb5;--i:#fff}.busy{--c:#f2a93b;--i:#23231d}.packed{--c:#d43d2f;--i:#fff}h1{margin:0;font-size:38px;font-weight:700;line-height:1.3;letter-spacing:-.02em}.word{margin:auto 0;font-size:214px;font-weight:700;line-height:.95;letter-spacing:-.08em;margin-left:-14px;word-break:keep-all}.busy .word{font-size:170px}.n{margin:0 0 14px;font-size:28px;font-weight:600}b{font:600 76px/1 ${FIGURES};margin:0 6px}time{font-size:18px;font-weight:600;opacity:.85}`,
      props: { state: 'string', word: 'string', people: 'number', at: 'string' },
    },
    bikes: {
      template: '<article class="{{state}}"><b>{{n}}</b><span>{{name}}</span></article>',
      style: `article{height:100%;display:grid;justify-items:center;grid-template-rows:70px 1fr;color:#23231d;font-family:${WORDS}}b{width:70px;height:70px;box-sizing:border-box;display:grid;place-items:center;border-radius:50%;border:5px solid #fff;background:var(--c);color:var(--i);font:600 42px/1 ${FIGURES};box-shadow:0 3px 10px rgba(35,35,29,.28)}span{margin-top:4px;font-size:15px;font-weight:600;white-space:nowrap;background:rgba(251,250,245,.86);padding:1px 6px;align-self:start}.plenty{--c:#1f8a5b;--i:#fff}.few{--c:#f2a93b;--i:#23231d}.none{--c:#d43d2f;--i:#fff}`,
      props: { n: 'number', state: 'string', name: 'string' },
    },
    road: {
      template: '<section><h2>도로 소통</h2><p class="{{state}}"><b>{{speed}}</b> km/h<em>{{word}}</em></p></section>',
      style: `section{height:100%;border-top:3px solid #23231d;color:#23231d;font-family:${WORDS}}h2{margin:12px 0 4px;font-size:19px;font-weight:700}p{margin:0;font-size:20px;display:flex;align-items:baseline;gap:6px}b{font:600 88px/1 ${FIGURES}}em{margin-left:auto;font-style:normal;font-size:24px;font-weight:700;color:#1f8a5b}.busy em{color:#a86400}.packed em{color:#c02a1d}`,
      props: { speed: 'number', word: 'string', state: 'string' },
    },
    weather: {
      template: '<dl><div><dt>기온</dt><dd>{{t | fixed:1}}°</dd></div><div><dt>습도</dt><dd>{{h}}%</dd></div><div><dt>미세먼지</dt><dd class="w">{{dust}}</dd></div></dl>',
      style: `dl{height:100%;margin:0;border-top:3px solid #23231d;color:#23231d;font-family:${WORDS};display:grid;grid-template-rows:repeat(3,1fr)}div{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #d9d5c5}dt{font-size:19px;font-weight:700}dd{margin:0;font:600 46px/1 ${FIGURES}}.w{font:700 25px/1 ${WORDS}}`,
      props: { t: 'number', h: 'number', dust: 'string' },
    },
  },
  data: {
    bikes: read({
      list: '/CITYDATA/SBIKE_STTS',
      key: 'SBIKE_SPOT_ID',
      where: { SBIKE_SPOT_ID: { in: Object.keys(BIKES) } },
      fields: { SBIKE_SPOT_NM: {}, SBIKE_PARKING_CNT: { state: ['none', 1, 'few', 3, 'plenty'] } },
    }),
    crowd: read({
      time: 'PPLTN_TIME',
      fresh: 3600,
      fields: {
        PPLTN_TIME: { at: '/CITYDATA/LIVE_PPLTN_STTS/0/PPLTN_TIME' },
        AREA_CONGEST_LVL: { at: '/CITYDATA/LIVE_PPLTN_STTS/0/AREA_CONGEST_LVL', state: { 여유: 'calm', 보통: 'usual', '약간 붐빔': 'busy', 붐빔: 'packed', '*': 'usual' } },
        AREA_PPLTN_MAX: { at: '/CITYDATA/LIVE_PPLTN_STTS/0/AREA_PPLTN_MAX', unit: '명' },
      },
    }),
    forecast: read({
      list: '/CITYDATA/LIVE_PPLTN_STTS/0/FCST_PPLTN',
      answerTime: '/CITYDATA/LIVE_PPLTN_STTS/0/PPLTN_TIME',
      fresh: 3600,
      fields: { FCST_TIME: { format: 'time' }, FCST_PPLTN_MAX: { label: '예측 인구' } },
    }),
    road: read({
      time: 'ROAD_TRAFFIC_TIME',
      fresh: 1200,
      fields: {
        ROAD_TRAFFIC_TIME: { at: '/CITYDATA/ROAD_TRAFFIC_STTS/AVG_ROAD_DATA/ROAD_TRAFFIC_TIME' },
        ROAD_TRAFFIC_IDX: { at: '/CITYDATA/ROAD_TRAFFIC_STTS/AVG_ROAD_DATA/ROAD_TRAFFIC_IDX', state: { 원활: 'calm', 서행: 'busy', 정체: 'packed', '*': 'usual' } },
        ROAD_TRAFFIC_SPD: { at: '/CITYDATA/ROAD_TRAFFIC_STTS/AVG_ROAD_DATA/ROAD_TRAFFIC_SPD', unit: 'km/h' },
      },
    }),
    weather: read({
      time: 'WEATHER_TIME',
      fresh: 1800,
      fields: {
        WEATHER_TIME: { at: '/CITYDATA/WEATHER_STTS/0/WEATHER_TIME' },
        TEMP: { at: '/CITYDATA/WEATHER_STTS/0/TEMP' },
        HUMIDITY: { at: '/CITYDATA/WEATHER_STTS/0/HUMIDITY' },
        PM10_INDEX: { at: '/CITYDATA/WEATHER_STTS/0/PM10_INDEX' },
      },
    }),
  },
  parts: {
    crowd: { as: 'element', element: 'crowd', of: 'crowd', bind: { state: 'AREA_CONGEST_LVL.status', word: 'AREA_CONGEST_LVL', people: 'AREA_PPLTN_MAX', at: 'PPLTN_TIME' } },
    bike: { as: 'element', element: 'bikes', each: 'bikes', bind: { n: 'SBIKE_PARKING_CNT', state: 'SBIKE_PARKING_CNT.status', name: 'SBIKE_SPOT_NM' } },
    forecast: { as: 'chart.bar', of: 'forecast', title: '열두 시간의 인구 예측 (명)', frame: 'none', x: 'FCST_TIME', y: 'FCST_PPLTN_MAX', xFormat: 'time', legend: false, colors: ['#23231d'] },
    road: { as: 'element', element: 'road', of: 'road', bind: { speed: 'ROAD_TRAFFIC_SPD', word: 'ROAD_TRAFFIC_IDX', state: 'ROAD_TRAFFIC_IDX.status' } },
    weather: { as: 'element', element: 'weather', of: 'weather', bind: { t: 'TEMP', h: 'HUMIDITY', dust: 'PM10_INDEX' } },
  },
  layout: {
    kind: 'canvas',
    size: [1600, 900],
    background: PLAN,
    place: {
      crowd: [0, 0, 540, 900],
      bike: Object.fromEntries(Object.entries(BIKES).map(([id, [x, y]]) => [id, [x - 100, y - 35, 200, 100]])),
      forecast: [1236, 48, 320, 320],
      road: [1236, 402, 320, 160],
      weather: [1236, 612, 320, 240],
    },
    shapes: { bikes: { text: '남은 따릉이', at: [564, 24], size: 20 } },
  },
};

export const gwanghwamun: SamplePack = {
  id: "gwanghwamun",
  title: {
    "ko": "광화문·덕수궁 실시간",
    "en": "Gwanghwamun, live"
  },
  field: {
    "ko": "도시·인파",
    "en": "City & crowds"
  },
  kind: {
    "ko": "혼잡도 색면 + 지역 약도",
    "en": "A field of the crowd's colour beside the area plan"
  },
  domain: "public",
  styles: [
    "signage",
    "drawing"
  ],
  summary: {
    "ko": "광화문 일대가 지금 붐비는지를 색면 하나로 — 왼쪽이 통째로 혼잡도의 색과 낱말입니다. 가운데 약도에는 대여소마다 남은 따릉이가 서 있는 자리에, 오른쪽에는 앞으로 열두 시간의 인구 예측과 도로 소통, 날씨.",
    "en": "Whether Gwanghwamun is crowded now, as one field of colour — the whole left side is the crowd’s level, its colour and its word. On the plan the bikes left at each station stand where they are; on the right the crowd forecast for twelve hours, the roads and the weather."
  },
  connectors: [
    {
      "key": "seoul-city-data",
      "name": "서울 실시간 도시데이터",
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
