// A zoo's guide by its gate: a map cut from coloured paper, drawn by one element. Each area is a region of that drawing
// marked with an event name, so a visitor presses the savanna itself, not a button beside it, and the view goes to the
// area's programs. Paper has an edge: every cut shape lies on a darker copy of itself, a few pixels down.

import type { Board, Query } from '@iyulab/u-board/domain';
import { CONDENSED, FIGURES, WORDS } from '../drawing-kit.js';
import type { SamplePack } from '../sample-pack.js';
import { snapshot } from '../snapshots/park-guide.js';

/** A cut shape: the paper and, under it, its shade. */
const cut = (d: string, fill: string, shade: string) => `<path d="${d}" fill="${shade}" transform="translate(5 9)"/><path d="${d}" fill="${fill}"/>`;

const MAP = `<svg viewBox="0 0 1600 640" role="group" aria-label="동물원 안내도 — 구역을 누르면 아래에 그 구역의 프로그램이 나옵니다">
  ${cut('M0 0H1600V250C1450 200 1330 260 1160 214S860 150 700 206 380 260 230 206 60 210 0 240Z', '#ffd9b8', '#efbd92')}
  <circle cx="1392" cy="112" r="66" fill="#ff7d4d"/>
  <g class="zone" data-ub-event="pick-savanna" aria-label="초원 구역">
    ${cut('M0 300C120 226 260 250 360 284S520 330 560 420 520 580 470 640H0Z', '#f4b32f', '#c98a12')}
    ${cut('M0 470C120 420 250 450 340 500S430 600 440 640H0Z', '#e2951b', '#b87410')}
    ${cut('M404 640C408 560 402 500 392 440L420 440C424 500 430 560 436 640ZM320 440C330 396 380 380 420 384S500 400 506 440C450 456 370 456 320 440Z', '#2f7a4a', '#1d5833')}
    <g transform="translate(196 214)">${cut('M70 240L66 150C40 150 22 160 8 178L4 240H-14L-10 160C-10 130 20 112 58 108L70 6 82 -14 88 2 114 14 112 30 92 34 88 110 96 240Z', '#fff0cf', '#c98a12')}<g fill="#c06a1c"><circle cx="78" cy="56" r="7"/><circle cx="76" cy="86" r="8"/><circle cx="60" cy="126" r="9"/><circle cx="32" cy="136" r="8"/><circle cx="8" cy="154" r="8"/></g><circle cx="94" cy="16" r="3.5" fill="#3a2410"/></g>
    <text x="54" y="372" class="name">초원</text><text x="54" y="560" class="wait">{{savanna}}</text><text x="54" y="604" class="unit">명 대기</text>
  </g>
  <g class="zone" data-ub-event="pick-aquarium" aria-label="바다 구역">
    ${cut('M560 640C500 540 560 420 640 360S820 270 940 320 1080 460 1060 560L1044 640Z', '#2aa7d6', '#1579a3')}
    ${cut('M540 640C560 560 620 520 690 540S800 590 870 556 1000 540 1052 600L1044 640Z', '#1584bd', '#0d6292')}
    <g transform="translate(900 392)">${cut('M0 120C-14 60 0 0 42 0S98 60 84 120C76 146 8 146 0 120Z', '#143a5a', '#0b2b45')}<path d="M14 118C6 70 18 34 42 34S78 70 70 118C64 134 20 134 14 118Z" fill="#fff8ea"/><path d="M34 38L42 54 50 38Z" fill="#ffb12e"/><circle cx="28" cy="24" r="5" fill="#fff"/><circle cx="56" cy="24" r="5" fill="#fff"/><path d="M12 138h26v9H8ZM46 138h26l4 9H46Z" fill="#ffb12e"/></g>
    <g transform="translate(1000 470) scale(.6)">${cut('M0 120C-14 60 0 0 42 0S98 60 84 120C76 146 8 146 0 120Z', '#143a5a', '#0b2b45')}<path d="M14 118C6 70 18 34 42 34S78 70 70 118C64 134 20 134 14 118Z" fill="#fff8ea"/><path d="M34 38L42 54 50 38Z" fill="#ffb12e"/></g>
    <text x="664" y="412" class="name light">바다</text><text x="664" y="560" class="wait light">{{aquarium}}</text><text x="664" y="604" class="unit light">명 대기</text>
  </g>
  <g class="zone" data-ub-event="pick-birds" aria-label="새 구역">
    ${cut('M1096 640C1130 560 1080 470 1130 390S1250 250 1370 280 1520 250 1600 220V640Z', '#2f8a53', '#1d6239')}
    ${cut('M1250 640C1270 560 1340 520 1420 540S1540 520 1600 480V640Z', '#1f6d40', '#124c2a')}
    <g transform="translate(1366 318)">${cut('M20 40C24 6 64 -8 92 14 118 34 116 90 96 130L150 236 116 226 100 244 62 160C24 140 14 90 20 40Z', '#f0453a', '#b3271f')}<path d="M52 74C90 66 112 96 98 134L88 170C58 150 42 112 52 74Z" fill="#ffc22e"/><path d="M66 100C90 98 100 116 94 140 74 134 64 118 66 100Z" fill="#1584bd"/><path d="M22 34C-2 36 -8 60 4 78 10 62 20 58 32 56Z" fill="#fff0cf"/><circle cx="50" cy="32" r="13" fill="#fff"/><circle cx="48" cy="32" r="6" fill="#2a1a10"/></g>
    <text x="1158" y="432" class="name light">새</text><text x="1158" y="560" class="wait light">{{birds}}</text><text x="1158" y="604" class="unit light">명 대기</text>
  </g>
</svg>`;

const programs = (zone: string): Query => ({ from: 'park', path: '/park/programs', list: '/value', key: 'id', where: { zone }, time: 'updatedAt', fields: { state: { state: 'raw', names: { now: '지금', soon: '곧', later: '' } }, what: {}, at: {} } });

/** An area's programs, one under another. */
const rows = (x: number, ids: readonly string[]): Record<string, [number, number, number, number]> => Object.fromEntries(ids.map((id, i) => [id, [x, 672 + i * 66, 464, 60]]));

const board: Board = {
  board: {
    title: '바람언덕 동물원 안내',
    theme: 'light',
    accent: '#c2491d',
    skin: { palette: { paper: '#fff6e6', ink: '#2c1d10', muted: '#77614a', rule: '#ead7b8', backdrop: '#fff6e6' }, font: WORDS },
    fonts: [CONDENSED],
  },
  statuses: {
    now: { tone: 'now', label: '지금' },
    soon: { tone: 'next', label: '곧' },
    later: { tone: 'idle', label: '나중' },
  },
  elements: {
    'park-map': {
      template: MAP,
      style: `svg{display:block;width:100%;height:100%}.zone{cursor:pointer}.zone:hover,.zone:focus{filter:brightness(1.06)}.name{font:700 52px ${WORDS};fill:#2c1d10}.wait{font:600 150px ${FIGURES};fill:#2c1d10}.unit{font:700 26px ${WORDS};fill:#2c1d10}.light{fill:#fff}`,
      props: { savanna: 'number', aquarium: 'number', birds: 'number' },
    },
    sheet: { template: '<div></div>', style: 'div{height:100%;background:#fffdf7;border-radius:4px;box-shadow:4px 7px 0 #ead7b8}' },
    program: {
      template: '<article class="{{state}}"><time>{{at}}</time><h2>{{what}}</h2><b>{{word}}</b></article>',
      style: `article{height:100%;box-sizing:border-box;padding:0 16px;display:flex;align-items:center;gap:18px;color:#2c1d10;font-family:${WORDS};}time{font:600 40px/1 ${FIGURES}}h2{margin:0;font-size:23px;font-weight:700;white-space:nowrap}b{margin-left:auto;font-size:20px;font-weight:700;color:#c2491d}.now{background:#c2491d;color:#fff;border-color:transparent}.now b{color:#fff}.later{color:#77614a}`,
      props: { at: 'string', what: 'string', state: 'string', word: 'string' },
    },
    title: {
      template: '<header><h1>{{name}}</h1><p>{{day}} — 구역을 누르면 프로그램이 가까이 옵니다</p></header>',
      style: `header{color:#2c1d10;font-family:${WORDS}}h1{margin:0;font-size:68px;line-height:1.1;font-weight:700;letter-spacing:-.04em}p{margin:10px 0 0;font-size:24px;font-weight:600}`,
      props: { name: 'string', day: 'string' },
    },
  },
  data: {
    park: { from: 'park', path: '/park/now', time: 'updatedAt', fields: { name: {}, day: {} } },
    crowd: { from: 'park', path: '/park/crowd', time: 'updatedAt', fields: { savanna: {}, aquarium: {}, birds: {} } },
    programsSavanna: programs('savanna'),
    programsAquarium: programs('aquarium'),
    programsBirds: programs('birds'),
  },
  parts: {
    map: { as: 'element', element: 'park-map', of: 'crowd', bind: { savanna: 'savanna', aquarium: 'aquarium', birds: 'birds' } },
    title: { as: 'element', element: 'title', of: 'park', bind: { name: 'name', day: 'day' } },
    savanna: { as: 'element', element: 'sheet' },
    savannaProgram: { as: 'element', element: 'program', each: 'programsSavanna', bind: { at: 'at', what: 'what', state: 'state.status', word: 'state' } },
    aquarium: { as: 'element', element: 'sheet' },
    aquariumProgram: { as: 'element', element: 'program', each: 'programsAquarium', bind: { at: 'at', what: 'what', state: 'state.status', word: 'state' } },
    birds: { as: 'element', element: 'sheet' },
    birdsProgram: { as: 'element', element: 'program', each: 'programsBirds', bind: { at: 'at', what: 'what', state: 'state.status', word: 'state' } },
  },
  triggers: [
    { on: { event: 'element', part: 'map', name: 'pick-savanna' }, do: [{ action: 'focus', part: 'savanna' }] },
    { on: { event: 'element', part: 'map', name: 'pick-aquarium' }, do: [{ action: 'focus', part: 'aquarium' }] },
    { on: { event: 'element', part: 'map', name: 'pick-birds' }, do: [{ action: 'focus', part: 'birds' }] },
  ],
  layout: {
    kind: 'canvas',
    size: [1600, 900],
    place: { map: [0, 0, 1600, 640], title: [48, 40, 900, 130], savanna: [32, 660, 496, 220], savannaProgram: rows(48, ['p1', 'p2', 'p3']), aquarium: [552, 660, 496, 220], aquariumProgram: rows(568, ['p4', 'p5', 'p6']), birds: [1072, 660, 496, 220], birdsProgram: rows(1088, ['p7', 'p8', 'p9']) },
  },
};

export const parkGuide: SamplePack = {
  id: 'park-guide',
  title: { ko: '동물원 안내', en: 'Zoo guide' },
  field: { ko: '동물원 안내', en: 'Zoo visitor guide' },
  kind: {
    "ko": "종이를 오려 만든 지도",
    "en": "A cut-paper map"
  },
  domain: 'leisure',
  styles: [
    "craft",
    "drawing"
  ],
  summary: {
    "ko": "토요일 오후 동물원 안내판 — 색종이를 오려 붙인 초원 · 바다 · 숲에 구역마다 기다리는 사람 수가 크게 적혀 있고, 아래에 오늘의 프로그램. 지도의 구역을 누르면 그 구역 프로그램으로 가까이 갑니다 — 요소가 눌린 영역의 이름을 알리고 보드의 트리거가 듣습니다. 예시 데이터.",
    "en": "A zoo’s guide on a Saturday afternoon — savanna, sea and forest cut from coloured paper, each with how many are waiting in large figures, and the day’s programs below. Pressing an area on the map takes the view to its programs — the element tells which region was pressed and the board’s triggers listen. Example data."
  },
  connectors: [
    {
      key: 'park',
      name: '예시 동물원 안내',
      example: true,
      attribution: { text: '예시 데이터 — 실제 동물원이 아닙니다' },
    },
  ],
  board,
  snapshot,
};
