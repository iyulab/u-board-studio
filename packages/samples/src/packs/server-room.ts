// A server room as a thermal camera sees it from above: each rack takes its colour from its inlet temperature on one
// continuous scale, violet through red to yellow, so a hot spot is a place and not a number to look for. The figures
// are white on it; the failed cooling unit is the only outlined thing. Example data: no public source carries a room.

import type { Board } from '@iyulab/u-board/domain';
import { CONDENSED, FIGURES, WORDS } from '../drawing-kit.js';
import type { SamplePack } from '../sample-pack.js';
import { snapshot } from '../snapshots/server-room.js';

const rack = (row: string, y: number): Record<string, [number, number, number, number]> =>
  Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`${row}0${i + 1}`, [48 + i * 128, y, 124, 230]]));

const board: Board = {
  board: {
    theme: 'dark',
    accent: '#ff8a2a',
    skin: {
      palette: { paper: '#0b0616', ink: '#fbf6ff', muted: '#a99bc4', rule: '#2c2145', backdrop: '#0b0616' },
      font: WORDS,
    },
    fonts: [CONDENSED],
  },
  statuses: {
    cooling: { tone: 'info', label: '냉각 중' },
    fault: { tone: 'alarm', label: '고장', emphasis: 'invert' },
  },
  elements: {
    hot: {
      template: '<section><h1>서버실 열 지도</h1><p><b>{{temp | fixed:1}}</b><span>°C</span></p><h2>가장 더운 랙 {{rack}} — {{note}}</h2></section>',
      style: `section{height:100%;display:flex;flex-direction:column;justify-content:space-between;color:#fbf6ff;font-family:${WORDS}}h1{margin:0;font-size:30px;font-weight:700}p{margin:0;display:flex;align-items:flex-start}b{font:600 216px/.8 ${FIGURES};letter-spacing:-.03em;color:#ffd23c}span{font:600 60px/1 ${FIGURES};color:#ffd23c;margin-left:8px}h2{margin:0;font-size:22px;line-height:1.4;font-weight:600}`,
      props: { temp: 'number', rack: 'string', note: 'string' },
    },
    rack: {
      template: '<article style="--h:calc(({{t}} - 22) * 8.3%)"><h2>{{key}}</h2><p><b>{{t | fixed:1}}</b></p><small>{{kw | fixed:1}} kW</small></article>',
      style: `article{height:100%;box-sizing:border-box;padding:16px 14px;display:grid;grid-template-rows:auto 1fr auto;color:#fff;font-family:${WORDS};--a:color-mix(in oklab,#d3205f var(--h),#2b1467);--b:color-mix(in oklab,#ffd23c calc((var(--h) - 38%) * 1.7),var(--a));background:linear-gradient(180deg,var(--b),color-mix(in oklab,var(--b) 72%,#0b0616))}h2{margin:0;font-size:19px;font-weight:600}p{margin:0;align-self:center}b{font:600 60px/1 ${FIGURES};letter-spacing:-.02em;white-space:nowrap;margin-left:-3px;text-shadow:0 1px 8px rgba(11,6,22,.45)}small{font-size:18px;font-weight:600}`,
      props: { key: 'string', t: 'number', kw: 'number' },
    },
    crac: {
      template: '<article class="{{state}}"><h2>{{key}}</h2><span>{{word}}</span><b>{{c | fixed:1}} °C</b></article>',
      style: `article{height:100%;box-sizing:border-box;padding:0 20px;display:flex;align-items:center;gap:14px;background:#171030;color:#cfc4e6;font-family:${WORDS};font-size:20px}h2{margin:0;font-size:20px;font-weight:700}span{flex:1}b{font:600 34px/1 ${FIGURES}}.fault{background:#fff;color:#a30d3a}`,
      props: { key: 'string', state: 'string', word: 'string', c: 'number' },
    },
    totals: {
      template: '<dl><div><dt>PUE</dt><dd>{{pue | fixed:2}}</dd></div><div><dt>IT 부하</dt><dd>{{it | fixed:1}}<small>kW</small></dd></div><div><dt>27 °C를 넘은 랙</dt><dd>{{over}}<small>대</small></dd></div></dl>',
      style: `dl{height:100%;margin:0;display:grid;grid-template-columns:repeat(3,1fr);gap:32px;color:#fbf6ff;font-family:${WORDS}}div{display:flex;justify-content:space-between;align-items:center;border-top:2px solid #2c2145}dt{font-size:21px;font-weight:600;color:#a99bc4}dd{margin:0;font:600 58px/1 ${FIGURES}}small{font-size:26px;margin-left:6px}`,
      props: { pue: 'number', it: 'number', over: 'number' },
    },
    scale: {
      template: '<div><span>22</span><i></i><span>34 °C</span></div>',
      style: `div{height:100%;display:flex;align-items:center;gap:12px;color:#a99bc4;font:600 22px/1 ${FIGURES}}i{flex:1;height:10px;background:linear-gradient(90deg,#2b1467,#8a1a63 38%,#e9713c 72%,#ffd23c)}`,
    },
  },
  data: {
    room: {
      from: 'dcim',
      path: '/room/summary',
      time: 'updatedAt',
      fresh: 300,
      fields: { pue: {}, itKw: {}, racksOverRecommended: {}, hottest: {}, hottestC: {}, note: {} },
    },
    racks: { from: 'dcim', path: '/room/racks', list: '/value', key: 'id', time: 'updatedAt', fresh: 300, fields: { id: {}, inletC: { unit: '°C' }, kw: { unit: 'kW' } } },
    cooling: {
      from: 'dcim',
      path: '/room/cooling',
      list: '/value',
      key: 'id',
      time: 'updatedAt',
      fresh: 300,
      fields: { id: {}, state: { state: { cooling: 'cooling', fault: 'fault', '*': 'fault' } }, supplyC: {} },
    },
    history: { from: 'dcim', path: '/room/inlet-history', list: '/value', answerTime: '/updatedAt', fields: { maxInletC: { label: '가장 더운 랙' }, time: { format: 'time' } } },
  },
  parts: {
    hot: { as: 'element', element: 'hot', of: 'room', bind: { temp: 'hottestC', rack: 'hottest', note: 'note' } },
    racks: { as: 'element', element: 'rack', each: 'racks', bind: { key: 'id', t: 'inletC', kw: 'kw' } },
    cooling: { as: 'element', element: 'crac', each: 'cooling', bind: { key: 'id', state: 'state.status', word: 'state', c: 'supplyC' } },
    scale: { as: 'element', element: 'scale' },
    totals: { as: 'element', element: 'totals', of: 'room', bind: { pue: 'pue', it: 'itKw', over: 'racksOverRecommended' } },
    history: {
      as: 'chart.line',
      frame: 'none',
      of: 'history',
      title: '흡기 온도 (°C) — 권장 27 · 허용 32',
      x: 'time',
      y: 'maxInletC',
      xAxisType: 'time',
      xFormat: 'time',
      valueAxisZero: false,
      legend: false,
      colors: ['#ffd23c'],
      referenceLines: [{ axis: 'y', value: 27, color: '#a99bc4' }, { axis: 'y', value: 32, color: '#ff4d6d' }],
    },
  },
  layout: {
    kind: 'canvas',
    size: [1600, 900],
    place: {
      cooling: { 'CRAC-1': [48, 48, 508, 60], 'CRAC-2': [560, 48, 508, 60], 'CRAC-4': [48, 648, 508, 60], 'CRAC-3': [560, 648, 508, 60] },
      racks: { ...rack('A', 116), ...rack('B', 410) },
      scale: [48, 364, 1020, 28],
      hot: [1124, 48, 428, 330],
      totals: [48, 748, 1504, 104],
      history: [1124, 396, 428, 312],
    },
  },
};

export const serverRoom: SamplePack = {
  id: "server-room",
  title: {
    "ko": "서버실 열 지도",
    "en": "Server room thermal map"
  },
  field: {
    "ko": "데이터센터·에너지",
    "en": "Data center & energy"
  },
  kind: {
    "ko": "열화상 평면",
    "en": "Thermal plan"
  },
  domain: "it",
  styles: [
    "control-room"
  ],
  summary: {
    "ko": "열화상 카메라로 내려다본 서버실 — 랙 열여섯이 흡기 온도만큼 보라에서 노랑까지 달아오르고, 옆 벽의 항온항습기 가운데 멈춘 것이 어느 줄을 데우는지 보입니다. 가장 더운 랙의 온도와 아침부터의 흐름, PUE와 전력도 함께. 예시 데이터입니다.",
    "en": "A server room seen through a thermal camera from above — sixteen racks glow from violet to yellow by their inlet temperature, and which row the failed cooling unit on the wall is heating can be seen. With the hottest rack’s temperature and its course since the morning, the PUE and the power. Example data."
  },
  connectors: [
    {
      "key": "dcim",
      "name": "예시 DCIM API",
      "example": true,
      "attribution": {
        "text": "예시 데이터 — 실제 서버실이 아닙니다"
      }
    }
  ],
  board,
  snapshot,
};
