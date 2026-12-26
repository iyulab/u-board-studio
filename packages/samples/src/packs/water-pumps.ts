// A water treatment plant's transfer system, drawn as the hydraulic section an engineer sketches first: the ground cut
// open, the plant low on the left and the two reservoirs up on the hill, so that why the pumps are there is in the
// picture. Water is one blue everywhere — in the tanks, in the pipes, in the flow's curve — and nothing else is; a pump
// that has tripped is the only red. No public source publishes a plant's SCADA values, so they are example data.

import type { Board } from '@iyulab/u-board/domain';
import { CONDENSED, FIGURES, WORDS, drawing } from '../drawing-kit.js';
import type { SamplePack } from '../sample-pack.js';
import { snapshot } from '../snapshots/water-pumps.js';

const GROUND = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c2530"/><stop offset="1" stop-color="#14414f"/></linearGradient></defs>
<rect width="1600" height="900" fill="url(#s)"/>
<path d="M0 500 H1010 C1090 500 1100 430 1150 420 C1200 410 1215 250 1290 240 H1600 V900 H0Z" fill="#0f2f3a"/>
<path d="M0 500 H1010 C1090 500 1100 430 1150 420 C1200 410 1215 250 1290 240 H1600" fill="none" stroke="#4f7a86" stroke-width="3"/>
<path d="M0 560 H1040 C1130 560 1140 500 1190 486 C1250 470 1260 330 1330 316 H1600 V900 H0Z" fill="#0c2831"/>
<path d="M0 622 H1080 C1180 622 1200 590 1250 580 C1320 566 1330 520 1390 508 H1600 V900 H0Z" fill="#0a2029"/>
<rect y="652" width="1600" height="248" fill="#081a21"/>
</svg>`);

const board: Board = {
  board: {
    theme: 'dark',
    accent: '#3cc4ea',
    skin: {
      palette: { paper: '#081a21', ink: '#eef7fa', muted: '#93b4bf', rule: '#24424d', backdrop: '#0c2530' },
      font: WORDS,
    },
    fonts: [CONDENSED],
  },
  statuses: {
    flowing: { tone: 'accent', label: '운전', emphasis: 'blink' },
    fault: { tone: 'alarm', label: '고장 정지', emphasis: 'hatch' },
    stopped: { tone: 'idle', label: '정지' },
  },
  elements: {
    masthead: {
      template: '<header><h1>정수장 송수 계통</h1><p><b>{{note}}</b></p><time>{{clock}}</time></header>',
      style: `header{height:100%;display:flex;align-items:center;gap:28px;color:#eef7fa;font-family:${WORDS}}h1{margin:0;font-size:38px;font-weight:700;letter-spacing:-.02em}p{margin:0;flex:1;font-size:20px}p b{font-weight:600;padding:8px 16px;background:#ff5a4e;color:#1c0603;border-radius:4px}time{font:600 60px/1 ${FIGURES};}`,
      props: { note: 'string', clock: 'string' },
    },
    tank: {
      template: '<section><div class="body"><i style="height:calc(1% * {{pct}})"></i><p><b>{{level}}</b>{{unit}}</p></div><h2>{{name}}</h2></section>',
      style: `section{height:100%;display:grid;grid-template-rows:1fr 40px;color:#eef7fa;font-family:${WORDS}}.body{position:relative;overflow:hidden;border:4px solid #cfe3ea;border-top:0;background:#0a222c}i{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(#3cc4ea,#1787b4);border-top:4px solid #b9efff;box-sizing:border-box}p{position:absolute;inset:auto 0 14px 18px;margin:0;font-size:24px;font-weight:600;text-shadow:0 1px 6px #06202b}b{font:600 76px/1 ${FIGURES};margin-right:6px}h2{margin:0;align-self:end;font-size:22px;font-weight:600;line-height:1.1}`,
      props: { name: 'string', level: 'number', unit: 'string', pct: 'number' },
    },
    pump: {
      template: '<article class="{{state}}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45"/><g><path d="M50 50C38 38 42 18 56 14 62 28 60 40 50 50Z"/><path d="M50 50C66 45 82 58 79 72 64 70 54 62 50 50Z"/><path d="M50 50C46 66 28 72 18 62 26 49 38 45 50 50Z"/></g></svg><div><h2>{{key}}</h2><p>{{^bar}}{{word}}{{/bar}}{{#bar}}<b>{{bar | fixed:1}}</b> bar{{/bar}}</p></div></article>',
      style: `article{height:100%;display:flex;align-items:center;gap:16px;color:#eef7fa;font-family:${WORDS}}svg{height:100%;flex:none}circle{fill:#0a222c;stroke:#cfe3ea;stroke-width:5}path{fill:#3cc4ea}.flowing g{transform-origin:50px 50px;animation:t 2.4s linear infinite}@keyframes t{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.flowing g{animation:none}}h2{margin:0;font-size:20px;font-weight:600;color:#a9c7d1}p{margin:2px 0 0;font-size:20px;white-space:nowrap}b{font:600 44px/1 ${FIGURES}}.fault circle{fill:#ff5a4e;stroke:#ff5a4e}.fault path{fill:#3a0803}.fault p{color:#ff8b82;font-size:26px;font-weight:700}`,
      props: { key: 'string', state: 'string', word: 'string', bar: 'number' },
    },
    flow: {
      template: '<section><h2>지금 송수 유량</h2><p><b>{{flow | grouped:0}}</b> m³/h</p></section>',
      style: `section{height:100%;overflow:hidden;color:#eef7fa;font-family:${WORDS};display:grid;align-content:space-between}h2{margin:0;font-size:22px;font-weight:600;color:#93b4bf}p{margin:0;font-size:30px;font-weight:600;white-space:nowrap}b{font:600 150px/.94 ${FIGURES};color:#5dd6f7;letter-spacing:-.02em}`,
      props: { flow: 'number' },
    },
    quality: {
      template: '<dl><div><dt>탁도</dt><dd><b>{{turbidity | fixed:2}}</b> NTU</dd></div><div><dt>잔류염소</dt><dd><b>{{chlorine | fixed:2}}</b> mg/L</dd></div></dl>',
      style: `dl{height:100%;margin:0;display:grid;grid-template-rows:1fr 1fr;color:#eef7fa;font-family:${WORDS}}div{border-top:2px solid #24424d;display:flex;justify-content:space-between;align-items:center}dt{font-size:22px;color:#93b4bf;font-weight:600}dd{margin:0;font-size:20px}b{font:600 60px/1 ${FIGURES}}`,
      props: { turbidity: 'number', chlorine: 'number' },
    },
  },
  data: {
    now: { from: 'scada', path: '/scada/now', fields: { note: {}, clock: {} } },
    pumps: {
      from: 'scada',
      path: '/scada/pumps',
      list: '/value',
      key: 'id',
      time: 'updatedAt',
      fresh: 60,
      fields: { id: {}, state: { state: { running: 'flowing', fault: 'fault', '*': 'stopped' } }, pressure: { unit: 'bar', digits: 1 } },
    },
    levels: {
      from: 'scada',
      path: '/scada/levels',
      time: 'updatedAt',
      fresh: 60,
      fields: { intake: { unit: 'm' }, intakePct: {}, clearWell: { unit: '%' }, reservoirA: { unit: '%' }, reservoirB: { unit: '%' } },
    },
    quality: {
      from: 'scada',
      path: '/scada/quality',
      time: 'updatedAt',
      fresh: 300,
      fields: { flow: { state: ['stopped', 1, 'flowing'] }, turbidity: {}, chlorine: {} },
    },
    trend: {
      from: 'scada',
      path: '/scada/flow-trend',
      list: '/value',
      answerTime: '/updatedAt',
      fields: { flow: { label: '송수 유량' }, t: { format: 'time' } },
    },
  },
  parts: {
    masthead: { as: 'element', element: 'masthead', of: 'now', bind: { note: 'note', clock: 'clock' } },
    intake: { as: 'element', element: 'tank', of: 'levels', props: { name: '착수정', unit: 'm' }, bind: { level: 'intake', pct: 'intakePct' } },
    pumps: { as: 'element', element: 'pump', each: 'pumps', bind: { key: 'id', state: 'state.status', word: 'state', bar: 'pressure' } },
    clearWell: { as: 'element', element: 'tank', of: 'levels', props: { name: '정수지', unit: '%' }, bind: { level: 'clearWell', pct: 'clearWell' } },
    reservoirA: { as: 'element', element: 'tank', of: 'levels', props: { name: '1배수지', unit: '%' }, bind: { level: 'reservoirA', pct: 'reservoirA' } },
    reservoirB: { as: 'element', element: 'tank', of: 'levels', props: { name: '2배수지', unit: '%' }, bind: { level: 'reservoirB', pct: 'reservoirB' } },
    flow: { as: 'element', element: 'flow', of: 'quality', bind: { flow: 'flow' } },
    trend: {
      as: 'chart.area',
      frame: 'none',
      of: 'trend',
      title: '여섯 시간의 송수 유량 (m³/h)',
      x: 't',
      y: 'flow',
      smooth: true,
      valueAxisZero: false,
      xFormat: 'time',
      legend: false,
      colors: ['#3cc4ea'],
    },
    quality: { as: 'element', element: 'quality', of: 'quality', bind: { turbidity: 'turbidity', chlorine: 'chlorine' } },
  },
  layout: {
    kind: 'canvas',
    size: [1600, 900],
    background: GROUND,
    place: {
      masthead: [48, 32, 1504, 72],
      intake: [48, 330, 210, 270],
      pumps: { 'P-101': [440, 170, 218, 104], 'P-102': [440, 326, 218, 104], 'P-103': [440, 482, 218, 104] },
      clearWell: [830, 290, 230, 310],
      reservoirA: [1310, 128, 242, 176],
      reservoirB: [1310, 400, 242, 200],
      flow: [48, 676, 500, 192],
      trend: [600, 676, 560, 200],
      quality: [1220, 676, 332, 192],
    },
    // The stopped pump's pipe first: where the three share a pipe, the water of the other two is what is seen in it.
    links: {
      in3: { from: 'intake', to: 'pumps/P-103', of: 'pumps[P-103]', show: 'state', route: 'orthogonal', width: 9 },
      out3: { from: 'pumps/P-103', to: 'clearWell', of: 'pumps[P-103]', show: 'state', route: 'orthogonal', width: 9 },
      in1: { from: 'intake', to: 'pumps/P-101', of: 'pumps[P-101]', show: 'state', route: 'orthogonal', width: 9 },
      in2: { from: 'intake', to: 'pumps/P-102', of: 'pumps[P-102]', show: 'state', route: 'orthogonal', width: 9 },
      out1: { from: 'pumps/P-101', to: 'clearWell', of: 'pumps[P-101]', show: 'state', route: 'orthogonal', width: 9 },
      out2: { from: 'pumps/P-102', to: 'clearWell', of: 'pumps[P-102]', show: 'state', route: 'orthogonal', width: 9 },
      up1: { from: 'clearWell', to: 'reservoirA', of: 'quality', show: 'flow', route: 'orthogonal', width: 9 },
      up2: { from: 'clearWell', to: 'reservoirB', of: 'quality', show: 'flow', route: 'orthogonal', width: 9 },
    },
  },
};

export const waterPumps: SamplePack = {
  id: "water-pumps",
  title: {
    "ko": "정수장 송수 계통",
    "en": "Water treatment transfer system"
  },
  field: {
    "ko": "상하수도·유틸리티",
    "en": "Water & utilities"
  },
  kind: {
    "ko": "수리 종단면",
    "en": "Hydraulic section"
  },
  domain: "energy",
  styles: [
    "control-room",
    "drawing"
  ],
  summary: {
    "ko": "정수장의 물이 언덕 위 배수지까지 올라가는 길을 땅의 단면 위에 — 착수정, 송수 펌프 셋, 정수지, 배수지 둘. 물이 가는 관에서만 점이 흐르고, 멈춘 펌프는 붉게 드러납니다. 아래에는 지금 송수 유량과 여섯 시간의 흐름, 수질. 예시 데이터입니다.",
    "en": "The way a treatment works lifts its water to the reservoirs on the hill, drawn on a section of the ground — the intake well, three transfer pumps, the clear well and two reservoirs. Dots travel only where water does, and the pump that stopped stands out in red. Below, the transfer flow now, its last six hours and the water’s quality. Example data."
  },
  connectors: [
    {
      "key": "scada",
      "name": "예시 SCADA API",
      "example": true,
      "attribution": {
        "text": "예시 데이터 — 실제 정수장이 아닙니다"
      }
    }
  ],
  board,
  snapshot,
};
