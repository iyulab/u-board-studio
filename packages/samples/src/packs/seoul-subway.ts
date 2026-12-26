// The next train each way at five stations around Seoul City Hall, from the city's real-time subway arrivals, drawn as the
// station's own signs: the two lines in their colours, as thick as on a platform wall, and a dark display for each way.
// The source publishes no key to try with: each user registers for one, and an installation creating this sample asks.

import type { Board, Part, Query } from '@iyulab/u-board/domain';
import { WORDS, drawing } from '../drawing-kit.js';
import type { SamplePack } from '../sample-pack.js';
import { snapshot } from '../snapshots/seoul-subway.js';

/** A station's arrivals on one line: where each way leads, and where its two displays stand. */
const STATIONS = [
  { id: 'jonggak', name: '%EC%A2%85%EA%B0%81', line: '1001', ways: [['상행', '종로3가'], ['하행', '시청']], at: [[866, 78], [866, 158]] },
  { id: 'city-hall-1', name: '%EC%8B%9C%EC%B2%AD', line: '1001', ways: [['상행', '종각'], ['하행', '서울역']], at: [[374, 262], [374, 342]] },
  { id: 'city-hall-2', name: '%EC%8B%9C%EC%B2%AD', line: '1002', ways: [['내선', '을지로입구'], ['외선', '충정로']], at: [[866, 524], [866, 604]] },
  { id: 'chungjeongno', name: '%EC%B6%A9%EC%A0%95%EB%A1%9C', line: '1002', ways: [['내선', '시청'], ['외선', '아현']], at: [[48, 524], [48, 604]] },
  { id: 'euljiro-1ga', name: '%EC%9D%84%EC%A7%80%EB%A1%9C%EC%9E%85%EA%B5%AC', line: '1002', ways: [['내선', '을지로3가'], ['외선', '시청']], at: [[1236, 524], [1236, 604]] },
  { id: 'seoul-station', name: '%EC%84%9C%EC%9A%B8', line: '1001', ways: [['상행', '시청'], ['하행', '남영']], at: [[866, 716], [866, 796]] },
] as const;

const read = (name: string, line: string): Query => ({
  from: 'seoul-subway',
  path: `/json/realtimeStationArrival/0/30/${name}`,
  list: '/realtimeArrivalList',
  key: 'updnLine',
  where: { subwayId: line },
  time: 'recptnDt',
  zone: 'Asia/Seoul',
  fresh: 600,
  fields: { arvlMsg2: {}, arvlCd: { state: { '0': 'here', '1': 'here', '2': 'near', '3': 'near', '4': 'near', '5': 'near', '*': 'far' } } },
});
const display = (of: string, to: string): Part => ({ as: 'element', element: 'display', of, props: { to }, bind: { where: 'arvlMsg2', state: 'arvlCd.status' } });
const each = <T,>(make: (s: (typeof STATIONS)[number], i: 0 | 1) => [string, T]) => Object.fromEntries(STATIONS.flatMap(s => [make(s, 0), make(s, 1)]));

const LINES = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
<rect width="1600" height="900" fill="#f3f1ea"/>
<path d="M0 480H1600" stroke="#00a84d" stroke-width="40"/><path d="M790 0V900" stroke="#0052a4" stroke-width="40"/>
<g fill="#fff" stroke="#14171b" stroke-width="9"><circle cx="790" cy="150" r="27"/><circle cx="206" cy="480" r="27"/><circle cx="1394" cy="480" r="27"/><circle cx="790" cy="790" r="27"/><circle cx="790" cy="480" r="42" stroke-width="13"/></g></svg>`);

const board: Board = {
  board: {
    theme: 'light',
    accent: '#0052a4',
    skin: { palette: { paper: '#f3f1ea', ink: '#14171b', muted: '#5f656c', rule: '#cfccc2', backdrop: '#f3f1ea' }, font: WORDS },
  },
  statuses: {
    here: { tone: 'ok', label: '진입 · 도착' },
    near: { tone: 'warn', label: '전역' },
    far: { tone: 'idle', label: '오는 중' },
  },
  elements: {
    display: {
      template: '<p class="{{state}}"><span>{{to}} 방면</span><b>{{where}}</b></p>',
      style: `p{height:100%;box-sizing:border-box;margin:0;padding:0 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;background:#14171b;color:#ffb52e;font-family:${WORDS};white-space:nowrap}span{font-size:18px;font-weight:600;color:#c9ccd0}b{font-size:27px;font-weight:700;letter-spacing:-.03em}.here b{color:#5dea8b}.far b{color:#f4f1e6}`,
      props: { to: 'string', where: 'string', state: 'string' },
    },
    title: {
      template: '<header><p><i>1</i><i class="two">2</i></p><h1>시청 일대<br>다음 열차</h1></header>',
      style: `header{color:#14171b;font-family:${WORDS}}p{margin:0 0 16px;display:flex;gap:10px}i{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;background:#0052a4;color:#fff;font:700 34px/1 ${WORDS}}.two{background:#00a84d}h1{margin:0;font-size:60px;line-height:1.15;font-weight:700;letter-spacing:-.04em}`,
    },
  },
  data: Object.fromEntries(STATIONS.map(s => [s.id, read(s.name, s.line)])),
  parts: {
    title: { as: 'element', element: 'title' },
    ...each<Part>((s, i) => [`${s.id}-${i + 1}`, display(`${s.id}[${s.ways[i][0]}]`, s.ways[i][1])]),
  },
  layout: {
    kind: 'canvas',
    size: [1600, 900],
    background: LINES,
    place: {
      title: [48, 48, 320, 220],
      ...each<[number, number, number, number]>((s, i) => [`${s.id}-${i + 1}`, [s.at[i][0], s.at[i][1], 316, 72]]),
    },
    shapes: {
      jonggak: { text: '종각', at: [640, 112], size: 46 },
      'city-hall': { text: '시청', at: [866, 402], size: 58 },
      chungjeongno: { text: '충정로', at: [48, 384], size: 46 },
      'euljiro-1ga': { text: '을지로입구', at: [1236, 384], size: 46 },
      'seoul-station': { text: '서울역', at: [596, 750], size: 46 },
    },
  },
};

export const seoulSubway: SamplePack = {
  id: "seoul-subway",
  title: {
    "ko": "시청 일대 지하철 실시간 도착",
    "en": "Subway arrivals around Seoul City Hall"
  },
  field: {
    "ko": "교통",
    "en": "Transport"
  },
  kind: {
    "ko": "승강장 안내 표지",
    "en": "Platform signs on a line diagram"
  },
  domain: "transport",
  styles: [
    "signage",
    "drawing"
  ],
  summary: {
    "ko": "1·2호선이 만나는 시청과 이웃한 네 역 — 굵은 노선 위에 역마다 승강장 전광판을 놓아, 방향마다 다음 열차가 어디에 있는지 보입니다. 들어오거나 도착한 열차는 초록 글자. 원천이 이용자마다 키를 발급해, 설치본에서 만들 때 발급받은 키가 필요합니다.",
    "en": "City Hall, where lines 1 and 2 cross, and four stations beside it — on the thick lines each station has its platform displays, saying where the next train is each way. A train arriving or just in is in green. The source issues each user a key, so creating it in an installation needs one."
  },
  connectors: [
    {
      "key": "seoul-subway",
      "name": "서울시 지하철 실시간 도착정보",
      "baseUrl": "http://swopenapi.seoul.go.kr/api/subway/{key}",
      "authType": "path",
      "ownKey": {
        "signUpUrl": "https://data.seoul.go.kr",
        "env": "SEOUL_SUBWAY_KEY"
      },
      "sourceError": {
        "path": "/code",
        "messagePath": "/message"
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
