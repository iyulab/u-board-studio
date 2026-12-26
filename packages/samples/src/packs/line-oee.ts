// An assembly line's overall equipment effectiveness, as the board at the end of the line shows it. The figure is one
// field of safety orange; what is worth a drawing is where the rest went — each bar is cut from the one above it by a
// loss: stoppages, then slow running, then rejects. The bars compute themselves from the three factors in their CSS.

import type { Board } from '@iyulab/u-board/domain';
import { CONDENSED, FIGURES, WORDS } from '../drawing-kit.js';
import type { SamplePack } from '../sample-pack.js';
import { snapshot } from '../snapshots/line-oee.js';

const board: Board = {
  board: {
    theme: 'light',
    accent: '#17181a',
    skin: { palette: { paper: '#f4f3ef', ink: '#17181a', muted: '#66675f', rule: '#cfcec6', backdrop: '#f4f3ef' }, font: WORDS },
    fonts: [CONDENSED],
  },
  statuses: {
    running: { tone: 'ok', label: '가동' },
    idle: { tone: 'idle', label: '대기' },
    down: { tone: 'alarm', label: '정지' },
    maintenance: { tone: 'warn', label: '점검' },
  },
  elements: {
    oee: {
      template: '<section><h1>조립 라인<br>종합 효율</h1><p><b>{{oee | fixed:1}}</b><span>%</span></p></section>',
      style: `section{height:100%;box-sizing:border-box;padding:44px 48px 48px;display:flex;flex-direction:column;justify-content:space-between;background:#ff6b0f;color:#17181a;font-family:${WORDS}}h1{margin:0;font-size:46px;line-height:1.18;font-weight:700;letter-spacing:-.03em}p{margin:0 0 0 -10px;display:flex;align-items:flex-end}b{font:600 330px/.74 ${FIGURES};letter-spacing:-.045em}span{font:600 90px/.8 ${FIGURES}}`,
      props: { oee: 'number' },
    },
    losses: {
      template: '<ol style="--x:{{a}};--y:{{p}};--z:{{q}}"><li><i></i><span>계획한 시간</span><b>100</b></li><li class="a"><i></i><s></s><span>멈춘 시간을 빼면</span><b>× {{a | fixed:1}}</b></li><li class="p"><i></i><s></s><span>느려진 만큼 빼면</span><b>× {{p | fixed:1}}</b></li><li class="q"><i></i><s></s><span>불량을 빼면</span><b>× {{q | fixed:1}}</b></li></ol>',
      style: `ol{--a:calc(1% * var(--x));--p:calc(1% * var(--x) * var(--y) / 100);--q:calc(1% * var(--x) * var(--y) * var(--z) / 10000);height:100%;margin:0;padding:0;list-style:none;display:grid;grid-template-rows:repeat(4,1fr);gap:8px;font-family:${WORDS};color:#fff}li{position:relative;display:flex;align-items:center;justify-content:space-between;padding:0 24px}i,s{position:absolute;top:0;bottom:0;left:0}i{width:100%;background:#17181a}.a i{width:var(--a)}.p i{width:var(--p)}.q i{width:var(--q);background:#ff6b0f}s{background:repeating-linear-gradient(135deg,#17181a 0 3px,transparent 3px 11px);opacity:.55}.a s{left:var(--a);width:calc(100% - var(--a))}.p s{left:var(--p);width:calc(var(--a) - var(--p))}.q s{left:var(--q);width:calc(var(--p) - var(--q))}span,b{position:relative}span{font-size:24px;font-weight:700}b{position:absolute;left:62%;font:600 46px/1 ${FIGURES}}.q{color:#17181a}`,
      props: { a: 'number', p: 'number', q: 'number' },
    },
    machine: {
      template: '<article class="{{state}}"><h2>{{name}}</h2><p>{{word}}</p></article>',
      style: `article{height:100%;box-sizing:border-box;padding:14px 18px;display:flex;justify-content:space-between;align-items:center;background:#e4e3dc;color:#17181a;font-family:${WORDS}}h2,p{margin:0;font-size:22px;font-weight:700;white-space:nowrap}p{font-weight:600}.running{border-left:14px solid #2b8a5a}.idle{border-left:14px solid #9a9b92}.down{background:#d3261b;color:#fff;border-left:14px solid #d3261b}.maintenance{background:#ffc42e;border-left:14px solid #ffc42e}`,
      props: { name: 'string', state: 'string', word: 'string' },
    },
    order: {
      template: '<article style="--d:{{done}};--n:{{planned}}"><h2>{{item}}</h2><p><b>{{done | grouped:0}}</b> / {{planned | grouped:0}}</p><time>{{due}}</time><i></i></article>',
      style: `article{position:relative;height:100%;display:grid;grid-template-columns:1fr 150px 76px;align-items:center;font-family:${WORDS};color:#17181a;padding-bottom:8px;box-sizing:border-box}h2{margin:0;font-size:21px;font-weight:700}p{margin:0;font-size:18px;color:#66675f}b{font:600 32px/1 ${FIGURES};color:#17181a}time{text-align:right;font:600 26px/1 ${FIGURES}}i{position:absolute;left:0;right:0;bottom:0;height:7px;background:linear-gradient(#17181a,#17181a) 0/calc(100% * var(--d) / var(--n)) 100% no-repeat #d8d7cf}`,
      props: { item: 'string', done: 'number', planned: 'number', due: 'string' },
    },
  },
  data: {
    summary: { from: 'mes', path: '/line/summary', time: 'updatedAt', fresh: 300, fields: { oee: { unit: '%' }, availability: { unit: '%' }, performance: { unit: '%' }, quality: { unit: '%' } } },
    hourly: { from: 'mes', path: '/line/hourly', list: '/value', fresh: 5400, answerTime: '/updatedAt', fields: { hour: { format: 'time' }, output: { label: '생산' } } },
    machines: { from: 'mes', path: '/line/machines', list: '/value', key: 'id', time: 'updatedAt', fresh: 300, fields: { name: {}, state: { names: { running: '가동', idle: '대기', down: '정지', maintenance: '점검', '*': '알 수 없음' }, state: { running: 'running', idle: 'idle', down: 'down', maintenance: 'maintenance', '*': 'idle' } } } },
    downtime: { from: 'mes', path: '/line/downtime', list: '/value', fresh: 300, answerTime: '/updatedAt', fields: { minutes: { unit: '분' } } },
    orders: { from: 'mes', path: '/line/orders', list: '/value', key: 'order', fresh: 300, answerTime: '/updatedAt' },
  },
  parts: {
    oee: { as: 'element', element: 'oee', of: 'summary', bind: { oee: 'oee' } },
    losses: { as: 'element', element: 'losses', of: 'summary', bind: { a: 'availability', p: 'performance', q: 'quality' } },
    machines: { as: 'element', element: 'machine', each: 'machines', bind: { name: 'name', state: 'state.status', word: 'state' } },
    hourly: { as: 'chart.bar', of: 'hourly', title: '시간대별 생산 — 목표 120개', frame: 'none', x: 'hour', y: 'output', xFormat: 'time', legend: false, showLabel: true, colors: ['#17181a'], referenceLines: [{ axis: 'y', value: 120, color: '#ff6b0f' }] },
    downtime: { as: 'bar-list', of: 'downtime', title: '왜 멈췄나 (분)', frame: 'none', label: 'reason', value: 'minutes' },
    orders: { as: 'element', element: 'order', each: 'orders', bind: { item: 'item', done: 'done', planned: 'planned', due: 'due' } },
  },
  layout: {
    kind: 'canvas',
    size: [1600, 900],
    place: {
      oee: [0, 0, 640, 520],
      losses: [688, 48, 864, 424],
      machines: { 'PR-11': [0, 520, 320, 76], 'WR-11': [320, 520, 320, 76], 'SC-11': [640, 520, 320, 76], 'VI-11': [960, 520, 320, 76], 'PK-11': [1280, 520, 320, 76] },
      hourly: [48, 624, 560, 240],
      downtime: [656, 624, 400, 240],
      orders: { 'WO-1015-21': [1104, 624, 448, 54], 'WO-1015-22': [1104, 686, 448, 54], 'WO-1015-23': [1104, 748, 448, 54], 'WO-1015-24': [1104, 810, 448, 54] },
    },
  },
};

export const lineOee: SamplePack = {
  id: "line-oee",
  title: {
    "ko": "조립 라인 OEE 현황",
    "en": "Assembly line OEE"
  },
  field: {
    "ko": "제조·생산",
    "en": "Manufacturing & production"
  },
  kind: {
    "ko": "손실이 깎여 나가는 막대",
    "en": "Losses cut away, bar by bar"
  },
  domain: "manufacturing",
  styles: [
    "signage",
    "print"
  ],
  summary: {
    "ko": "안전색 주황 한 면에 라인의 OEE를 멀리서도 읽히게 — 옆에는 100%에서 멈춘 시간, 느려진 시간, 불량이 차례로 깎여 나가 그 숫자가 되는 막대 넷. 아래에 시간대별 생산과 목표선, 비가동 사유, 설비 상태, 작업 지시. 예시 데이터입니다.",
    "en": "The line’s OEE on a field of safety orange, read from across the floor — beside it four bars showing how stoppages, slow running and rejects cut 100% down to that figure. Below, output by the hour against the target line, why the line stood still, the machines and the work orders. Example data."
  },
  connectors: [
    {
      "key": "mes",
      "name": "예시 MES API",
      "example": true,
      "attribution": {
        "text": "예시 데이터 — 실제 라인이 아닙니다"
      }
    }
  ],
  board,
  snapshot,
};
