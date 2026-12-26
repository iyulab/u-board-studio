// A plant floor as blocks seen from above at an angle: one element draws a block from three clipped faces, and its state
// colours all three. Running machines sink into the floor's own teal; a stopped one is the only red on the board.

import type { Board } from '@iyulab/u-board/domain';
import { CONDENSED, FIGURES, WORDS, drawing } from '../drawing-kit.js';
import type { SamplePack } from '../sample-pack.js';
import { snapshot } from '../snapshots/factory-floor.js';

/** Where the block of a line's nth machine stands; a line runs down to the right, the next line lies down to the left. */
const spot = (line: number, n: number): [number, number, number, number] => [494 + n * 178 - line * 196, 40 + n * 89 + line * 158, 176, 186];
const LINES = [['PR-01', 'PR-02', 'CN-01', 'CN-02'], ['WR-01', 'WR-02', 'AS-01', 'SC-01'], ['VI-01', 'LT-01', 'PK-01', 'PL-01']];

const belt = (line: number) => {
  const [x, y] = spot(line, 0), [u, v] = spot(line, 3);
  const a = [x + 88 - 150, y + 132 - 75], b = [u + 88 + 130, v + 132 + 65];
  return `<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="#0b3a43" stroke-width="86"/><path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="#1f6470" stroke-width="3" stroke-dasharray="14 12"/>`;
};
const FLOOR = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900"><defs><pattern id="g" width="80" height="40" patternUnits="userSpaceOnUse"><path d="M0 20L40 0 80 20 40 40Z" fill="none" stroke="#154c57" stroke-width="1.5"/></pattern></defs>
<rect width="1600" height="900" fill="#0f424c"/><rect width="1600" height="900" fill="url(#g)"/>${belt(0)}${belt(1)}${belt(2)}<rect x="1200" width="400" height="900" fill="#08282f"/></svg>`);

const board: Board = {
  board: {
    theme: 'dark',
    accent: '#7fd3d6',
    skin: { palette: { paper: '#08282f', ink: '#f2fbfb', muted: '#9cc4c8', rule: '#1b4b54', backdrop: '#0f424c' }, font: WORDS },
    fonts: [CONDENSED],
  },
  statuses: {
    running: { tone: 'ok', label: '가동' },
    idle: { tone: 'idle', label: '대기' },
    down: { tone: 'alarm', label: '정지' },
    maintenance: { tone: 'warn', label: '점검' },
  },
  elements: {
    block: {
      template: '<article class="{{state}}"><i class="t"></i><i class="l"></i><i class="r"></i><p><b>{{name}}</b><span>{{word}}</span></p></article>',
      style: `article{position:relative;height:100%;font-family:${WORDS};--t:#4a9a9e;--l:#256f76;--r:#1a5a62;--i:#fff}i{position:absolute;left:0;right:0;top:0;height:176px}.t{background:var(--t);clip-path:polygon(50% 0,100% 25%,50% 50%,0 25%)}.l{background:var(--l);clip-path:polygon(0 25%,50% 50%,50% 100%,0 75%)}.r{background:var(--r);clip-path:polygon(100% 25%,50% 50%,50% 100%,100% 75%)}p{position:absolute;left:0;right:0;top:66px;margin:0;display:grid;justify-items:center;gap:4px;color:var(--i)}b{font-size:19px;font-weight:700;white-space:nowrap}span{font-size:16px;font-weight:600}.idle{--t:#7d9aa0;--l:#4b676e;--r:#3a5359}.down{--t:#ff6a55;--l:#e0311f;--r:#b82214}.maintenance{--t:#ffdc62;--l:#f5b71c;--r:#d99a08;--i:#1c1500}`,
      props: { name: 'string', word: 'string', state: 'string' },
    },
    line: {
      template: '<article><h2>{{name}} 라인</h2><p><b>{{oee | fixed:1}}</b>% OEE</p><p class="o">{{output | grouped:0}}개</p></article>',
      style: `article{height:100%;color:#f2fbfb;font-family:${WORDS}}h2{margin:0 0 2px;font-size:20px;font-weight:700;color:#9cc4c8}p{margin:0;font-size:18px;font-weight:600}b{font:600 58px/1 ${FIGURES};margin-right:4px}.o{color:#9cc4c8}`,
      props: { name: 'string', oee: 'number', output: 'number' },
    },
    plant: {
      template: '<section><h1>공장 가동률</h1><p><b>{{value | fixed:1}}</b>%</p><dl><div><dt>미결 작업</dt><dd>{{open}}</dd></div><div class="late"><dt>기한 지난 작업</dt><dd>{{late}}</dd></div></dl></section>',
      style: `section{height:100%;display:flex;flex-direction:column;color:#f2fbfb;font-family:${WORDS}}h1{margin:0 0 26px;font-size:32px;font-weight:700}p{margin:0 0 auto;display:flex;align-items:flex-end;font:600 56px/.8 ${FIGURES}}b{font:600 190px/.76 ${FIGURES};letter-spacing:-.04em;margin-left:-6px}dl{margin:0;display:grid;grid-template-columns:1fr 1fr;gap:20px}dl div{border-top:3px solid #7fd3d6;padding-top:10px}dt{font-size:18px;font-weight:600;color:#9cc4c8}dd{margin:0;font:600 72px/1 ${FIGURES}}.late{border-color:#ff6a55}.late dd{color:#ff8b7a}`,
      props: { value: 'number', open: 'number', late: 'number' },
    },
  },
  data: {
    equipment: {
      from: 'plant', path: '/plant/equipment', list: '/value', key: 'id', time: 'updatedAt', fresh: 60,
      fields: { name: {}, state: { names: { running: '가동', idle: '대기', down: '정지', maintenance: '점검', '*': '알 수 없음' }, state: { running: 'running', idle: 'idle', down: 'down', maintenance: 'maintenance', '*': 'idle' } } },
    },
    lines: { from: 'plant', path: '/plant/lines', list: '/value', key: 'id', time: 'updatedAt', fresh: 60, fields: { name: {}, oee: { unit: '%' }, output: { unit: '개' } } },
    summary: { from: 'plant', path: '/plant/summary', time: 'updatedAt', fresh: 60, fields: { openWorkOrders: {}, overdueWorkOrders: {}, availability: { unit: '%' } } },
    output: { from: 'plant', path: '/plant/output', list: '/value', fresh: 60, answerTime: '/updatedAt', fields: { hour: { format: 'time' }, count: { label: '생산' } } },
  },
  parts: {
    line: { as: 'element', element: 'line', each: 'lines', bind: { name: 'name', oee: 'oee', output: 'output' } },
    block: { as: 'element', element: 'block', each: 'equipment', bind: { name: 'name', state: 'state.status', word: 'state' } },
    plant: { as: 'element', element: 'plant', of: 'summary', bind: { value: 'availability', open: 'openWorkOrders', late: 'overdueWorkOrders' } },
    output: { as: 'chart.bar', of: 'output', title: '시간대별 생산 (개)', frame: 'none', x: 'hour', y: 'count', xFormat: 'time', legend: false, colors: ['#7fd3d6'] },
  },
  layout: {
    kind: 'canvas',
    size: [1600, 900],
    background: FLOOR,
    place: {
      line: { L1: [232, 36, 210, 124], L2: [40, 170, 210, 124], L3: [40, 640, 210, 124] },
      block: Object.fromEntries(LINES.flatMap((ids, line) => ids.map((id, n) => [id, spot(line, n)]))),
      plant: [1240, 48, 312, 430],
      output: [1232, 520, 328, 332],
    },
  },
};

export const factoryFloor: SamplePack = {
  id: "factory-floor",
  title: {
    "ko": "공장 설비 상태판",
    "en": "Plant floor"
  },
  field: {
    "ko": "제조·설비보전",
    "en": "Manufacturing & maintenance"
  },
  kind: {
    "ko": "비스듬히 내려다본 공장",
    "en": "The floor seen from above, at an angle"
  },
  domain: "manufacturing",
  styles: [
    "drawing",
    "control-room"
  ],
  summary: {
    "ko": "세 라인의 설비 열두 대를 비스듬히 내려다본 덩어리로 — 도는 설비는 가라앉은 청록, 멈춘 것과 점검 중인 것만 빨강과 노랑으로 튀어나옵니다. 라인마다 OEE와 실적, 오른쪽에 공장 가동률과 시간대별 생산. 예시 데이터입니다.",
    "en": "Twelve machines on three lines as solid blocks seen from above — the running ones a quiet teal, only the stopped and the serviced standing out in red and yellow. Each line’s OEE and output at its head; the plant’s availability and hourly output on the right. Example data."
  },
  connectors: [
    {
      "key": "plant",
      "name": "예시 공장 API",
      "example": true,
      "attribution": {
        "text": "예시 데이터 — 실제 설비가 아닙니다"
      }
    }
  ],
  board,
  snapshot,
};
