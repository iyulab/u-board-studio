// Gap and flush around a car body, in the dark bay where they are measured: the outline is one line of light, each point
// a small lamp on it, and the one out of tolerance is the only red. The side leads with how much of its tolerance the
// worst point has used, since 100 % is where a body is sent back.

import type { Board } from '@iyulab/u-board/domain';
import { CONDENSED, FIGURES, WORDS, drawing } from '../drawing-kit.js';
import type { SamplePack } from '../sample-pack.js';
import { snapshot } from '../snapshots/body-gap.js';

const CAR = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900"><defs>
<radialGradient id="f" cx=".36" cy=".56" r=".62"><stop offset="0" stop-color="#2c3440"/><stop offset="1" stop-color="#0c0f14"/></radialGradient>
<linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4554"/><stop offset=".45" stop-color="#1a2028"/><stop offset="1" stop-color="#10141a"/></linearGradient>
<linearGradient id="s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#cfe6ff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
<rect width="1600" height="900" fill="url(#f)"/><rect y="628" width="1600" height="272" fill="#090b0f" opacity=".6"/><ellipse cx="572" cy="632" rx="500" ry="22" fill="#000" opacity=".7"/>
<path id="o" d="M84 566C72 540 70 500 84 474 98 452 140 440 196 428L330 404C392 340 470 292 566 282 690 270 790 292 868 352L930 398C1000 404 1046 416 1058 440 1068 470 1072 520 1060 556 1056 570 1044 576 1026 576H944A78 78 0 0 0 788 576H354A78 78 0 0 0 198 576H104C94 576 88 574 84 566Z" fill="url(#b)" stroke="#d9ecff" stroke-width="4"/>
<path d="M84 566C72 540 70 500 84 474 98 452 140 440 196 428L330 404C392 340 470 292 566 282 690 270 790 292 868 352L930 398C1000 404 1046 416 1058 440" fill="none" stroke="#8fc4ff" stroke-width="14" opacity=".18"/>
<path d="M384 398C430 348 488 316 560 308L584 306 588 396ZM610 305C700 300 772 316 834 362L858 392 612 396Z" fill="#0a0d12" stroke="#8ba0b8" stroke-width="2.5"/>
<path d="M100 474C360 430 760 424 1052 452L1052 462C760 440 360 446 100 486Z" fill="url(#s)"/>
<g fill="none" stroke="#7e92a9" stroke-width="2.5"><path d="M330 404C352 424 356 470 354 548M378 400C372 470 376 530 384 574M600 398L604 574M868 396C860 440 826 470 800 512M930 398L1010 424 1058 440M118 462C124 500 122 540 116 574"/><path d="M548 438h34M818 432h30" stroke-width="6" stroke-linecap="round"/></g>
<path d="M92 480l64-18 6 16-66 20ZM1056 446l-52-12-4 16 58 18Z" fill="#eaf5ff"/>
<g><circle cx="276" cy="578" r="66" fill="#07090c"/><circle cx="866" cy="578" r="66" fill="#07090c"/><g fill="none" stroke="#91a5bc" stroke-width="3"><circle cx="276" cy="578" r="44"/><circle cx="866" cy="578" r="44"/><path d="M276 534V622M232 578H320M245 547L307 609M307 547L245 609M866 534V622M822 578H910M835 547L897 609M897 547L835 609" stroke-width="5"/></g></g>
<rect x="1152" width="448" height="900" fill="#e9edf1"/></svg>`);

/** Each measuring point on the outline, and the corner its reading stands at. */
const POINTS: Record<string, [number, number, number, number]> = {
  P1: [342, 408, 48, 150], P3: [602, 470, 484, 60], P5: [930, 400, 860, 150], P6: [118, 510, 48, 730], P2: [376, 480, 424, 730], P4: [846, 470, 800, 730],
};

const board: Board = {
  board: {
    theme: 'dark',
    accent: '#8fc4ff',
    skin: { palette: { paper: '#12161c', ink: '#f1f6fb', muted: '#9db0c5', rule: '#2b3542', backdrop: '#0c0f14' }, font: WORDS },
    fonts: [CONDENSED],
  },
  statuses: {
    ok: { tone: 'info', label: '여유' },
    watch: { tone: 'warn', label: '주의' },
    out: { tone: 'alarm', label: '공차 초과' },
  },
  elements: {
    lamp: {
      template: '<i class="{{band}}"></i>',
      style: `i{display:block;position:absolute;inset:10px;border-radius:50%;background:var(--c);box-shadow:0 0 0 4px #0c0f14,0 0 0 7px var(--c),0 0 var(--g) var(--g2) var(--c)}.ok{--c:#8fc4ff;--g:16px;--g2:1px}.watch{--c:#ffbf47;--g:26px;--g2:4px}.out{--c:#ff3b30;--g:60px;--g2:18px}`,
      props: { band: 'string' },
    },
    reading: {
      template: '<article class="{{band}}"><h2>{{name}}</h2><p><b>{{gap | fixed:2}}</b> mm<span>단차 {{flush | fixed:2}}</span></p></article>',
      style: `article{height:100%;box-sizing:border-box;border-top:4px solid var(--c);padding-top:10px;color:#f1f6fb;font-family:${WORDS}}.ok{--c:#56718f}.watch{--c:#ffbf47}.out{--c:#ff3b30}h2{margin:0 0 4px;font-size:20px;font-weight:700}p{margin:0;font-size:17px;font-weight:600;color:#9db0c5;white-space:nowrap}b{font:600 58px/1 ${FIGURES};color:#f1f6fb}.out b{color:#ff7a70}.watch b{color:#ffd27d}span{margin-left:14px}`,
      props: { name: 'string', band: 'string', gap: 'number', flush: 'number' },
    },
    worst: {
      template: '<section><h1>가장 많이 쓴 공차</h1><p><b>{{worst}}</b>%</p><h2>{{out}}곳이 공차를 넘었습니다</h2></section>',
      style: `section{height:100%;color:#14181d;font-family:${WORDS}}h1{margin:0 0 30px;font-size:30px;font-weight:700;letter-spacing:-.02em}p{margin:0;display:flex;align-items:flex-end;font:600 70px/.8 ${FIGURES};color:#d3261b}b{font:600 256px/.76 ${FIGURES};letter-spacing:-.05em;margin-left:-14px}h2{margin:26px 0 0;font-size:23px;font-weight:700}`,
      props: { worst: 'number', out: 'number' },
    },
    use: {
      template: '<article class="{{band}}"><h2>{{name}}</h2><b>{{use}}</b><i><s style="width:min(100%,calc(1% * {{use}} / 1.3))"></s></i></article>',
      style: `article{position:relative;height:100%;display:flex;justify-content:space-between;align-items:center;padding-bottom:10px;box-sizing:border-box;font-family:${WORDS};color:#14181d}h2{margin:0;font-size:19px;font-weight:600}b{font:600 30px/1 ${FIGURES}}i{position:absolute;left:0;right:0;bottom:0;height:9px;background:linear-gradient(90deg,#cdd5dd 76.9%,#e9edf1 76.9%)}s{display:block;height:100%;background:var(--c)}.ok{--c:#4c6b8c}.watch{--c:#e79a12}.out{--c:#d3261b}.out b{color:#d3261b}`,
      props: { name: 'string', use: 'number', band: 'string' },
    },
    body: {
      template: '<dl><dt>이번 차체</dt><dd>{{no}}</dd></dl>',
      style: `dl{height:100%;margin:0;border-top:3px solid #14181d;color:#14181d;font-family:${WORDS};padding-top:10px;box-sizing:border-box}dt{font-size:18px;font-weight:600;color:#4f5b67}dd{margin:2px 0 0;font:600 38px/1 ${FIGURES}}`,
      props: { no: 'string' },
    },
  },
  data: {
    points: {
      from: 'qms', path: '/body/latest', list: '/points', key: 'id', time: 'measuredAt', fresh: 1800, answerTime: '/measuredAt',
      fields: { name: {}, gapMm: {}, flushMm: {}, usagePct: { state: ['ok', 75, 'watch', 100, 'out'] }, worst: { derive: { op: 'max', field: 'usagePct' } } },
    },
    body: { from: 'qms', path: '/body/latest', time: 'measuredAt', fresh: 1800, fields: { bodyNo: {}, pointsOut: {}, worstPct: {} } },
  },
  parts: {
    lamp: { as: 'element', element: 'lamp', each: 'points', bind: { band: 'usagePct.status' } },
    reading: { as: 'element', element: 'reading', each: 'points', bind: { name: 'name', band: 'usagePct.status', gap: 'gapMm', flush: 'flushMm' } },
    worst: { as: 'element', element: 'worst', of: 'body', bind: { worst: 'worstPct', out: 'pointsOut' } },
    use: { as: 'element', element: 'use', each: 'points', bind: { name: 'name', use: 'usagePct', band: 'usagePct.status' } },
    body: { as: 'element', element: 'body', of: 'body', bind: { no: 'bodyNo' } },
  },
  layout: {
    kind: 'canvas',
    size: [1600, 900],
    background: CAR,
    place: {
      lamp: Object.fromEntries(Object.entries(POINTS).map(([id, [px, py]]) => [id, [px - 18, py - 18, 36, 36]])),
      reading: Object.fromEntries(Object.entries(POINTS).map(([id, [, , cx, cy]]) => [id, [cx, cy, 250, 122]])),
      worst: [1200, 60, 352, 350],
      use: Object.fromEntries(['P2', 'P3', 'P5', 'P4', 'P6', 'P1'].map((id, i) => [id, [1200, 420 + i * 56, 352, 46]])),
      body: [1200, 772, 352, 80],
    },
    links: Object.fromEntries(Object.keys(POINTS).map(id => [`lead-${id}`, { from: `lamp/${id}`, to: `reading/${id}`, tone: 'past', width: 2 }])),
  },
};

export const bodyGap: SamplePack = {
  id: "body-gap",
  title: {
    "ko": "차체 간극·단차 품질 맵",
    "en": "Car body gap & flush"
  },
  field: {
    "ko": "제조·품질",
    "en": "Manufacturing & quality"
  },
  kind: {
    "ko": "빛으로 그린 차체 윤곽",
    "en": "A car drawn as a line of light"
  },
  domain: "manufacturing",
  styles: [
    "drawing",
    "control-room"
  ],
  summary: {
    "ko": "어두운 검사장에 차체 옆모습을 빛나는 선으로 — 측정점 여섯 곳의 간극과 단차가 지시선 끝에 서고, 공차를 넘은 곳만 붉은 빛으로 번집니다. 오른쪽은 공차를 가장 많이 쓴 곳과 이번 차체. 예시 데이터입니다.",
    "en": "A car’s side as a glowing line in a dark inspection bay — the gap and flush of six measuring points stand at the ends of their leaders, and only a point out of tolerance bleeds red light. On the right, the most tolerance used and the body measured. Example data."
  },
  connectors: [
    {
      "key": "qms",
      "name": "예시 품질 측정 API",
      "example": true,
      "attribution": {
        "text": "예시 데이터 — 실제 측정값이 아닙니다"
      }
    }
  ],
  board,
  snapshot,
};
