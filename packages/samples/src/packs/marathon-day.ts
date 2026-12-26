// A race desk drawn like the race's own poster: the runners on the course as one figure, and the course as a ribbon out
// along the river and back, its aid stations where they stand. A weather card opens its public page only while it is
// under a warning — the trigger's condition is the state shown on the card.

import type { Board } from '@iyulab/u-board/domain';
import { CONDENSED, FIGURES, WORDS, drawing } from '../drawing-kit.js';
import type { SamplePack } from '../sample-pack.js';
import { snapshot } from '../snapshots/marathon-day.js';

const COURSE = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900"><rect width="1600" height="900" fill="#ffd60a"/>
<path d="M0 668C180 650 260 686 420 668S700 650 860 670 1120 684 1290 664" fill="none" stroke="#2f9fe0" stroke-width="34" stroke-linecap="round"/>
<path d="M0 556H1372A111 111 0 0 1 1372 778H40" fill="none" stroke="#14130c" stroke-width="58"/>
<path d="M0 556H1372A111 111 0 0 1 1372 778H40" fill="none" stroke="#ffd60a" stroke-width="3" stroke-dasharray="26 20"/>
<g transform="translate(30 749)"><rect width="58" height="58" fill="#fff"/><path d="M0 0h14.5v14.5H0ZM29 0h14.5v14.5H29ZM14.5 14.5H29V29H14.5ZM43.5 14.5H58V29H43.5ZM0 29h14.5v14.5H0ZM29 29h14.5v14.5H29ZM14.5 43.5H29V58H14.5ZM43.5 43.5H58V58H43.5Z" fill="#14130c"/></g></svg>`);

const board: Board = {
  board: {
    theme: 'light',
    accent: '#14130c',
    skin: { palette: { paper: '#ffd60a', ink: '#14130c', muted: '#5a4d00', rule: '#d9b400', backdrop: '#ffd60a' }, font: WORDS },
    fonts: [CONDENSED],
  },
  statuses: {
    ok: { tone: 'ok', label: '이상 없음' },
    warn: { tone: 'warn', label: '주의' },
    alarm: { tone: 'alarm', label: '경보' },
    open: { tone: 'ok', label: '운영 중' },
    busy: { tone: 'warn', label: '혼잡' },
    closed: { tone: 'alarm', label: '중단' },
  },
  elements: {
    race: {
      template: '<header><h1>{{name}}</h1><p>{{day}}</p></header>',
      style: `header{color:#14130c;font-family:${WORDS};display:flex;align-items:baseline;gap:22px;white-space:nowrap}h1{margin:0;font-size:44px;font-weight:700;letter-spacing:-.03em}p{margin:0;font-size:22px;font-weight:600}`,
      props: { name: 'string', day: 'string' },
    },
    runners: {
      template: '<p><b>{{n | grouped:0}}</b><span>명이<br>달리는 중</span></p>',
      style: `p{height:100%;margin:0;display:flex;align-items:flex-end;gap:22px;color:#14130c;font-family:${WORDS}}b{font:600 380px/.76 ${FIGURES};letter-spacing:-.045em;margin-left:-12px}span{font-size:36px;font-weight:700;line-height:1.2}`,
      props: { n: 'number' },
    },
    tally: {
      template: '<dl><div><dt>참가</dt><dd>{{entered | grouped:0}}</dd></div><div><dt>완주</dt><dd>{{finished | grouped:0}}</dd></div></dl>',
      style: `dl{height:100%;margin:0;display:grid;grid-template-columns:1fr 1fr;gap:20px;color:#14130c;font-family:${WORDS}}div{border-top:5px solid #14130c;padding-top:8px}dt{font-size:20px;font-weight:700}dd{margin:0;font:600 64px/1.05 ${FIGURES}}`,
      props: { entered: 'number', finished: 'number' },
    },
    condition: {
      template: '<article class="{{state}}"><h2>{{name}}</h2><p>{{note}}</p></article>',
      style: `article{height:100%;box-sizing:border-box;padding:0 20px;display:flex;flex-direction:column;justify-content:center;gap:4px;font-family:${WORDS};color:#14130c;background:#ffec80;white-space:nowrap}h2{margin:0;font-size:25px;line-height:1.1;font-weight:700}p{margin:0;font-size:18px;font-weight:600}.warn,.alarm{background:#fff;box-shadow:inset 0 0 0 6px #d92a17;color:#b81a0a}`,
      props: { name: 'string', note: 'string', state: 'string' },
    },
    station: {
      template: '<article class="{{state}}" style="--w:{{water}}"><div><b>{{water}}</b></div><h2>{{km}}<span>{{word}}</span></h2></article>',
      style: `article{height:100%;display:grid;grid-template-rows:116px 1fr;justify-items:center;font-family:${WORDS};color:#14130c}div{width:116px;height:116px;box-sizing:border-box;border:9px solid #14130c;border-radius:50%;display:grid;place-items:center;background:linear-gradient(0deg,#8bd3ff calc(1% * var(--w)),#fff 0)}b{font:600 56px/1 ${FIGURES}}h2{margin:0;font-size:20px;font-weight:700;white-space:nowrap;align-self:end;background:#ffd60a;padding:0 6px}span{margin-left:8px;font-weight:600}.busy div{border-color:#ff7a00}.closed div{background:#e6321e;color:#fff}.closed h2{color:#b81a0a}`,
      props: { km: 'string', water: 'number', state: 'string', word: 'string' },
    },
  },
  data: {
    race: { from: 'race', path: '/race/now', time: 'updatedAt', fields: { name: {}, day: {} } },
    totals: { from: 'race', path: '/race/totals', time: 'updatedAt', fields: { entered: {}, onCourse: {}, finished: {} } },
    conditions: { from: 'race', path: '/race/conditions', list: '/value', key: 'id', time: 'updatedAt', fields: { state: { state: 'raw', names: { ok: '이상 없음', warn: '주의보', alarm: '경보' } }, name: {}, note: {} } },
    stations: { from: 'race', path: '/race/stations', list: '/value', key: 'id', time: 'updatedAt', fields: { state: { state: 'raw', names: { open: '운영', busy: '혼잡', closed: '중단' } }, km: {}, water: { unit: '%' } } },
  },
  parts: {
    // A part that is pressed is named by its id to a screen reader, so these carry the words.
    race: { as: 'element', element: 'race', of: 'race', bind: { name: 'name', day: 'day' } },
    runners: { as: 'element', element: 'runners', of: 'totals', bind: { n: 'onCourse' } },
    tally: { as: 'element', element: 'tally', of: 'totals', bind: { entered: 'entered', finished: 'finished' } },
    폭염: { as: 'element', element: 'condition', of: 'conditions[heat]', bind: { name: 'name', note: 'note', state: 'state.status' } },
    heatState: { as: 'label', of: 'conditions[heat]', show: 'state', face: 'pill', scale: 'large' },
    강풍: { as: 'element', element: 'condition', of: 'conditions[wind]', bind: { name: 'name', note: 'note', state: 'state.status' } },
    windState: { as: 'label', of: 'conditions[wind]', show: 'state', face: 'pill', scale: 'large' },
    대기질: { as: 'element', element: 'condition', of: 'conditions[air]', bind: { name: 'name', note: 'note', state: 'state.status' } },
    airState: { as: 'label', of: 'conditions[air]', show: 'state', face: 'pill', scale: 'large' },
    station: { as: 'element', element: 'station', each: 'stations', bind: { km: 'km', water: 'water', state: 'state.status', word: 'state' } },
  },
  triggers: [
    { on: { event: 'click', part: '폭염' }, when: { part: 'heatState', field: 'state', status: ['warn', 'alarm'] }, do: [{ action: 'open-link', url: 'https://www.weather.go.kr/' }] },
    { on: { event: 'click', part: '강풍' }, when: { part: 'windState', field: 'state', status: ['warn', 'alarm'] }, do: [{ action: 'open-link', url: 'https://www.weather.go.kr/' }] },
    { on: { event: 'click', part: '대기질' }, when: { part: 'airState', field: 'state', status: ['warn', 'alarm'] }, do: [{ action: 'open-link', url: 'https://www.airkorea.or.kr/' }] },
  ],
  layout: {
    kind: 'canvas',
    size: [1600, 900],
    background: COURSE,
    place: {
      race: [48, 48, 900, 66],
      runners: [48, 126, 1040, 334],
      tally: [1152, 48, 400, 110],
      폭염: [1152, 188, 400, 80],
      heatState: [1420, 208, 112, 40],
      강풍: [1152, 284, 400, 80],
      windState: [1420, 304, 112, 40],
      대기질: [1152, 380, 400, 80],
      airState: [1420, 400, 112, 40],
      station: {
        s5: [172, 498, 160, 150], s10: [472, 498, 160, 150], s15: [772, 498, 160, 150], s20: [1072, 498, 160, 150],
        s25: [1072, 720, 160, 150], s30: [772, 720, 160, 150], s35: [472, 720, 160, 150], s40: [172, 720, 160, 150],
      },
    },
  },
};

export const marathonDay: SamplePack = {
  id: 'marathon-day',
  title: { ko: '시민 마라톤 대회 본부', en: 'City marathon race desk' },
  field: { ko: '대회 운영', en: 'Race operations' },
  kind: {
    "ko": "띠로 그린 코스",
    "en": "The course as a ribbon"
  },
  domain: 'leisure',
  styles: [
    "signage",
    "print"
  ],
  summary: {
    "ko": "시민 마라톤 대회 본부의 한 장 — 지금 달리는 사람 수가 포스터처럼 크고, 아래로 코스가 검은 띠로 강을 돌아옵니다. 급수대 여덟 곳은 띠 위에 남은 물로 서 있고, 멈춘 곳만 붉습니다. 특보가 걸린 조건(폭염)의 카드를 누르면 그 소식을 싣는 공공 누리집이 새 탭에서 열리고, 특보가 없는 카드는 눌러도 열리지 않습니다 — 트리거마다 그 카드의 상태가 조건입니다. 예시 데이터.",
    "en": "A city marathon’s race desk on one page — how many are running now, as large as on the poster, and under it the course as a black ribbon going round the river and back. The eight aid stations stand on it as the water they have left, and only a closed one is red. A card under a warning (the heat) opens the public page that carries it in a new tab; a card with none opens nothing — each trigger is guarded by its card’s state. Example data."
  },
  connectors: [
    {
      key: 'race',
      name: '예시 대회 운영',
      example: true,
      attribution: { text: '예시 데이터 — 실제 대회가 아닙니다' },
    },
  ],
  board,
  snapshot,
};
