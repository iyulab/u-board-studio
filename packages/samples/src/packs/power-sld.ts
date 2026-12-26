// A plant's power distribution, drawn as a single-line diagram whose bands are as wide as the power they carry: the supply
// comes in as one band and splits over the bus into the feeders. One electric yellow is the power, on a ground nearly
// black; a tripped breaker leaves a gap and the only red. No public source carries a plant's feeders: example data.

import type { Board } from '@iyulab/u-board/domain';
import { CONDENSED, FIGURES, WORDS, drawing } from '../drawing-kit.js';
import type { SamplePack } from '../sample-pack.js';
import { snapshot } from '../snapshots/power-sld.js';

/** The supply's panel and the bus it feeds, one piece of yellow. */
const BUS = drawing('<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="1600" height="900" fill="#15161a"/><path d="M0 0H520V48H560V680H520V900H0Z" fill="#ffd21f"/></svg>');

const board: Board = {
  board: {
    theme: 'dark',
    accent: '#ffd21f',
    skin: {
      palette: { paper: '#15161a', ink: '#f7f5ec', muted: '#a5a498', rule: '#34353a', backdrop: '#15161a' },
      font: WORDS,
    },
    fonts: [CONDENSED],
  },
  statuses: {
    closed: { tone: 'accent', label: '투입' },
    open: { tone: 'idle', label: '개방' },
    tripped: { tone: 'alarm', label: '트립', emphasis: 'hatch' },
  },
  elements: {
    incoming: {
      template: '<section><h1>수배전 단선결선도</h1><p class="now"><b>{{kw | grouped:0}}</b><span>kW<br>지금 받는 전력</span></p><dl><div><dt>역률</dt><dd>{{pf | fixed:2}}</dd></div><div><dt>변압기 부하율</dt><dd>{{load}}<small>%</small></dd></div><div><dt>오늘 최대 / 계약</dt><dd>{{peak | fixed:1}}<small>%</small></dd></div></dl></section>',
      style: `section{height:100%;box-sizing:border-box;padding:40px 40px 36px;color:#15161a;font-family:${WORDS};display:grid;grid-template-rows:auto 1fr auto}h1{margin:0;font-size:30px;font-weight:700}.now{margin:0;align-self:center}.now b{display:block;font:600 208px/.8 ${FIGURES};letter-spacing:-.03em;margin:0 0 24px -6px}.now span{font-size:24px;font-weight:600;line-height:1.35}dl{margin:0}div{display:flex;justify-content:space-between;align-items:baseline;border-top:3px solid #15161a;padding:10px 0}dt{font-size:20px;font-weight:600}dd{margin:0;font:600 48px/1 ${FIGURES}}small{font-size:26px;margin-left:3px}`,
      props: { kw: 'number', pf: 'number', load: 'number', peak: 'number' },
    },
    feeder: {
      template: '<article class="{{state}}"><i class="in" style="height:calc(412px * {{kw}} / 1031)"></i><span class="brk"></span><i class="out" style="height:calc(412px * {{kw}} / 1031)"></i><div class="who"><h2>{{name}}</h2><p>{{key}} {{word}}</p></div><p class="kw"><b>{{kw}}</b> kW</p></article>',
      style: `article{height:100%;display:grid;grid-template-columns:230px 44px 150px 1fr 190px;align-items:center;color:#f7f5ec;font-family:${WORDS}}i{display:block;background:#ffd21f;min-height:3px}.brk{justify-self:center;width:32px;height:32px;box-sizing:border-box;background:#f7f5ec;border:4px solid #f7f5ec}.who{padding-left:28px}h2{margin:0;font-size:26px;font-weight:700;white-space:nowrap}p{margin:2px 0 0;font-size:18px;color:#a5a498}.kw{margin:0;text-align:right;font-size:22px}b{font:600 72px/1 ${FIGURES};color:#f7f5ec}.open i,.tripped i{background:#54555b}.open .brk{background:none;border-color:#8b8a80}.open b{color:#77766e}.tripped .brk{background:#ff4b3e;border-color:#ff4b3e;transform:rotate(45deg)}.tripped .out{background:repeating-linear-gradient(90deg,#ff4b3e 0 12px,transparent 12px 22px)}.tripped h2,.tripped .who p,.tripped b{color:#ff6a5e}`,
      props: { key: 'string', name: 'string', kw: 'number', state: 'string', word: 'string' },
    },
  },
  data: {
    incoming: { from: 'ems', path: '/ems/incoming', time: 'updatedAt', fresh: 60, fields: { kw: {}, pf: {}, transformerLoad: {}, peakOfContract: {} } },
    feeders: {
      from: 'ems',
      path: '/ems/feeders',
      list: '/value',
      key: 'id',
      time: 'updatedAt',
      fresh: 60,
      fields: { id: {}, breaker: { state: { closed: 'closed', open: 'open', tripped: 'tripped', '*': 'open' } }, kw: { unit: 'kW' }, name: {} },
    },
    demand: { from: 'ems', path: '/ems/demand', list: '/value', answerTime: '/updatedAt', fields: { kw: { label: '수요 전력' }, t: { format: 'time' } } },
  },
  parts: {
    incoming: { as: 'element', element: 'incoming', of: 'incoming', bind: { kw: 'kw', pf: 'pf', load: 'transformerLoad', peak: 'peakOfContract' } },
    feeders: { as: 'element', element: 'feeder', each: 'feeders', bind: { key: 'id', name: 'name', kw: 'kw', state: 'breaker.status', word: 'breaker' } },
    demand: {
      as: 'chart.area',
      frame: 'none',
      of: 'demand',
      title: '오늘의 수요 전력 (kW) — 계약 1,500',
      x: 't',
      y: 'kw',
      xFormat: 'time',
      legend: false,
      valueAxisZero: false,
      colors: ['#ffd21f'],
      referenceLines: [{ axis: 'y', value: 1500, label: '계약 전력', color: '#a5a498' }],
    },
  },
  layout: {
    kind: 'canvas',
    size: [1600, 900],
    background: BUS,
    place: {
      incoming: [0, 0, 520, 900],
      feeders: {
        F1: [560, 48, 992, 170],
        F2: [560, 234, 992, 132],
        F3: [560, 382, 992, 78],
        F4: [560, 468, 992, 78],
        F5: [560, 546, 992, 78],
        F6: [560, 624, 992, 78],
      },
      demand: [560, 716, 992, 164],
    },
  },
};

export const powerSld: SamplePack = {
  id: "power-sld",
  title: {
    "ko": "수배전 단선결선도",
    "en": "Power distribution single-line diagram"
  },
  field: {
    "ko": "에너지·전력",
    "en": "Energy & power"
  },
  kind: {
    "ko": "폭이 전력인 단선도",
    "en": "Single-line diagram, width as power"
  },
  domain: "energy",
  styles: [
    "control-room",
    "drawing"
  ],
  summary: {
    "ko": "수전에서 피더 여섯까지 전력이 갈라지는 단선도 — 띠의 폭이 그 피더로 가는 전력이라 어디로 얼마나 가는지가 한눈에 보이고, 트립한 피더는 띠가 끊겨 붉게 남습니다. 위에는 수전 전력과 역률 · 변압기 부하율, 아래에는 오늘의 수요. 예시 데이터입니다.",
    "en": "A single-line diagram in which the width of a band is the power it carries, from the supply to six feeders — where it goes and how much is seen at once, and the feeder whose breaker tripped is left as a broken red line. The incoming power, power factor and transformer load beside it, and today’s demand below. Example data."
  },
  connectors: [
    {
      "key": "ems",
      "name": "예시 전력 감시 API",
      "example": true,
      "attribution": {
        "text": "예시 데이터 — 실제 수배전반이 아닙니다"
      }
    }
  ],
  board,
  snapshot,
};
