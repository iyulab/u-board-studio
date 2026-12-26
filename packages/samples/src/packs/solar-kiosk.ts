// A science museum's solar-system screen: the edge of the Sun fills the left, and the planets stand in their order from
// it, each drawn by one element that takes its size and its face from the item it reads. A trigger made once for the
// list opens the page of the planet pressed. The sizes are drawn by the square root of the diameter, so that Mercury can
// be seen beside Jupiter. The values are the planets' published figures, kept as example data.

import type { Board } from '@iyulab/u-board/domain';
import { CONDENSED, FIGURES, WORDS, drawing } from '../drawing-kit.js';
import type { SamplePack } from '../sample-pack.js';
import { snapshot } from '../snapshots/solar-kiosk.js';

const stars = Array.from({ length: 150 }, (_, i) => {
  const x = 330 + ((i * 7919) % 1260);
  const y = 10 + ((i * 4801) % 880);
  return `<circle cx="${x}" cy="${y}" r="${[0.8, 1.1, 1.7][i % 3]}" opacity="${[0.35, 0.55, 0.8][(i * 5) % 3]}"/>`;
}).join('');
const SKY = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
<defs><radialGradient id="g" cx="0" cy=".5" r="1"><stop offset="0" stop-color="#3a1608"/><stop offset=".35" stop-color="#150d1c"/><stop offset="1" stop-color="#070914"/></radialGradient>
<radialGradient id="s" cx=".35" cy=".5" r=".65"><stop offset="0" stop-color="#fff3b8"/><stop offset=".55" stop-color="#ffc43a"/><stop offset=".85" stop-color="#ff8b1f"/><stop offset="1" stop-color="#e65a10"/></radialGradient>
<filter id="b"><feGaussianBlur stdDeviation="34"/></filter></defs>
<rect width="1600" height="900" fill="url(#g)"/><g fill="#ffffff">${stars}</g>
<circle cx="-560" cy="450" r="730" fill="#ff8b1f" opacity=".55" filter="url(#b)"/><circle cx="-560" cy="450" r="700" fill="url(#s)"/>
<path d="M140 450H1600" stroke="#ffffff" stroke-opacity=".16" stroke-width="2"/></svg>`);

const x = [168, 268, 384, 506, 610, 890, 1200, 1384];
const w = [100, 116, 122, 104, 280, 310, 184, 184];
const names = ['수성', '금성', '지구', '화성', '목성', '토성', '천왕성', '해왕성'];

const board: Board = {
  board: {
    theme: 'dark',
    accent: '#ffb03a',
    skin: { palette: { paper: '#070914', ink: '#ffffff', muted: '#a9aec9', rule: '#2a2f4a', backdrop: '#070914' }, font: WORDS },
    fonts: [CONDENSED],
  },
  statuses: {
    rocky: { tone: 'warn', label: '암석 행성' },
    gas: { tone: 'info', label: '가스 거인' },
    ice: { tone: 'accent', label: '얼음 거인' },
  },
  elements: {
    title: {
      template: '<header><h1>{{name}}</h1><p>행성을 누르면 백과 문서가 열립니다</p></header>',
      style: `header{height:100%;display:flex;align-items:baseline;justify-content:space-between;color:#fff;font-family:${WORDS}}h1{margin:0;font-size:52px;font-weight:700;letter-spacing:-.03em}p{margin:0;font-size:22px;color:#c9cde2}`,
      props: { name: 'string' },
    },
    planet: {
      template: '<article class="p-{{name}}"><h2>{{name}}</h2><div class="orb"><i style="--d:calc(sqrt({{km}}) * .68px)"></i></div><p><b>{{au}}</b> AU</p><dl><dt>하루</dt><dd>하루 {{day}}</dd><dt>중력</dt><dd>중력 {{g | fixed:1}}</dd></dl></article>',
      style: `article{height:100%;display:grid;grid-template-rows:44px 1fr 64px 116px;justify-items:center;text-align:center;color:#fff;font-family:${WORDS};cursor:pointer}h2{margin:0;font-size:28px;font-weight:700}.orb{display:grid;place-items:center;width:100%}i{position:relative;display:block;width:var(--d);height:var(--d);border-radius:50%;background:var(--f);box-shadow:inset calc(var(--d) * -.18) calc(var(--d) * -.06) calc(var(--d) * .28) rgba(4,5,16,.78),0 0 calc(var(--d) * .12) rgba(255,255,255,.12);transition:transform .25s}article:hover i{transform:scale(1.07)}p{margin:0;font-size:20px;color:#c9cde2;white-space:nowrap;align-self:end}b{font:600 46px/1 ${FIGURES};color:#fff}dl{margin:10px 0 0;font-size:17px;letter-spacing:-.03em;line-height:1.35;color:#c9cde2}dt{display:none}dd{margin:0;white-space:nowrap}
.p-수성{--f:radial-gradient(circle at 35% 35%,#d8cfc6,#8b7f76)}.p-금성{--f:linear-gradient(170deg,#f7e2a8,#d99a45 60%,#b8712c)}.p-지구{--f:radial-gradient(circle at 60% 30%,#6fae5c 0 18%,transparent 19%),radial-gradient(circle at 30% 65%,#6fae5c 0 20%,transparent 21%),radial-gradient(circle at 40% 40%,#4aa3ea,#1b4f9e)}.p-화성{--f:radial-gradient(circle at 40% 12%,#fbe3d2 0 9%,transparent 11%),radial-gradient(circle at 35% 40%,#ea7b4a,#a33a1c)}
.p-목성{--f:radial-gradient(ellipse 22% 10% at 64% 66%,#c4512d 0 70%,transparent 74%),linear-gradient(176deg,#c99b6c 0 9%,#f1dcbc 9% 22%,#b9774a 22% 31%,#f6e6cd 31% 45%,#d2a173 45% 52%,#a9623b 52% 61%,#f0d5ae 61% 74%,#c08656 74% 83%,#e6c79e 83%)}
.p-토성{--f:linear-gradient(172deg,#e8cf97 0 20%,#f6e6bd 20% 38%,#d8b676 38% 50%,#f0dba6 50% 70%,#c9a463 70%)}.p-토성 i::after{content:'';position:absolute;inset:-6% -24%;border-radius:50%;border:15px solid #d9bf8a;border-top-color:transparent;transform:rotate(-14deg) scaleY(.3);opacity:.92}
.p-천왕성{--f:linear-gradient(100deg,#d5f6f5,#7fd3da)}.p-해왕성{--f:radial-gradient(ellipse 20% 9% at 36% 58%,#1d3aa8 0 70%,transparent 75%),linear-gradient(175deg,#6f9bff,#2c54d6)}`,
      props: { name: 'string', km: 'number', au: 'number', g: 'number', day: 'string' },
    },
  },
  data: {
    kiosk: { from: 'kiosk', path: '/kiosk/now', time: 'updatedAt', fields: { name: {} } },
    planets: {
      from: 'kiosk',
      path: '/kiosk/planets',
      list: '/value',
      key: 'name',
      time: 'updatedAt',
      fields: { kind: { state: 'raw' }, name: {}, day: {}, au: { unit: 'AU' }, diameter: { unit: 'km' }, gravity: { unit: 'm/s²' } },
    },
  },
  parts: {
    title: { as: 'element', element: 'title', of: 'kiosk', bind: { name: 'name' } },
    행성: { as: 'element', element: 'planet', each: 'planets', bind: { name: 'name', km: 'diameter', au: 'au', g: 'gravity', day: 'day' } },
  },
  triggers: [{ on: { event: 'click', part: '행성' }, do: [{ action: 'open-link', url: 'https://ko.wikipedia.org/wiki/{{key}}' }] }],
  layout: {
    kind: 'canvas',
    size: [1600, 900],
    background: SKY,
    place: {
      title: [330, 48, 1222, 72],
      행성: Object.fromEntries(names.map((name, i) => [name, [x[i]!, 176, w[i]!, 660]])),
    },
  },
};

export const solarKiosk: SamplePack = {
  id: 'solar-kiosk',
  title: { ko: '태양계 안내 키오스크', en: 'Solar system kiosk' },
  field: { ko: '과학관 안내', en: 'Science museum guide' },
  kind: {
    "ko": "행성을 늘어놓은 띠 — 행성을 누르면 백과 문서가 열린다",
    "en": "The planets in a row — press one to open its encyclopedia page"
  },
  domain: 'environment',
  styles: [
    "signage"
  ],
  summary: {
    "ko": "과학관 1층의 태양계 안내 화면 — 태양의 가장자리에서부터 여덟 행성이 차례로 서고, 크기의 순서와 고리 · 줄무늬가 그대로 보입니다. 행성마다 태양에서의 거리와 하루의 길이, 표면 중력. 행성을 누르면 그 행성의 백과 문서가 새 탭에서 열립니다 — 트리거 하나가 목록의 행성마다 하나씩 만들어집니다. 예시 데이터.",
    "en": "A science museum's solar-system screen — the eight planets in their order from the Sun's edge, their order of size, their rings and bands to be seen, each with its distance from the Sun, the length of its day and its surface gravity. Pressing a planet opens its encyclopedia page in a new tab — one trigger made for every planet in the list. Example data."
  },
  connectors: [
    {
      key: 'kiosk',
      name: '예시 전시 안내',
      example: true,
      attribution: { text: '예시 데이터 — 행성의 널리 알려진 값을 옮겨 적은 것입니다' },
    },
  ],
  board,
  snapshot,
};
