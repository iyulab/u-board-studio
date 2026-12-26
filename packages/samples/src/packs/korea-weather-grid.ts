// The weather now in fourteen towns across Korea, from the national weather service's hourly observations. The country is
// drawn in the points of the service's own forecast grid (Lambert conformal, 5 km a step; every second point here), so a
// town's figure stands exactly where the source is asked about. The source takes the hour in the request path
// (`base_date`, `base_time`), has it out a few minutes after the hour, and says in its answer whether it served.

import type { Board, Query } from '@iyulab/u-board/domain';
import { CONDENSED, FIGURES, WORDS, drawing } from '../drawing-kit.js';
import type { SamplePack } from '../sample-pack.js';
import { snapshot } from '../snapshots/korea-weather-grid.js';

/** Each town: its grid point, and which side of the point its figure stands on. */
const TOWNS = [
  ['baengnyeong', '백령도', 20, 135, 'right'],
  ['seoul', '서울', 60, 127, 'up'],
  ['incheon', '인천', 55, 124, 'left'],
  ['chuncheon', '춘천', 73, 134, 'right'],
  ['gangneung', '강릉', 92, 132, 'right'],
  ['ulleung', '울릉도', 127, 127, 'right'],
  ['cheongju', '청주', 69, 107, 'right'],
  ['daejeon', '대전', 67, 100, 'left'],
  ['andong', '안동', 91, 106, 'right'],
  ['jeonju', '전주', 63, 89, 'left'],
  ['daegu', '대구', 89, 91, 'right'],
  ['gwangju', '광주', 58, 74, 'left'],
  ['busan', '부산', 98, 76, 'right'],
  ['jeju', '제주', 53, 38, 'right'],
] as const;

const x = (nx: number) => 40 + (nx - 14) * 7.4;
const y = (ny: number) => 868 - (ny - 30) * 7.4;

/** The coast and the northern line, at grid points; the island of Jeju is an ellipse. */
const COAST: readonly (readonly [number, number])[] = [[52.4,127.8], [54.6,132.4], [55.0,135.0], [60.0,140.4], [66.8,143.4], [73.6,143.3], [78.7,143.6], [82.9,149.8], [87.2,141.0], [93.5,132.6], [98.2,123.0], [102.2,116.7], [102.7,106.9], [102.8,94.9], [105.8,95.7], [104.8,89.6], [104.2,83.0], [101.8,77.4], [98.4,73.6], [93.9,72.8], [91.5,66.1], [86.9,67.1], [80.6,69.1], [78.0,64.6], [74.4,67.8], [74.5,62.4], [70.8,65.6], [67.3,59.0], [64.6,64.4], [60.1,58.2], [56.5,61.0], [52.4,55.5], [48.4,59.9], [49.3,67.5], [47.5,73.0], [51.0,78.4], [51.5,84.3], [55.4,87.2], [52.7,91.5], [53.5,95.9], [51.8,100.2], [49.1,105.6], [45.3,108.9], [48.2,113.9], [54.3,113.9], [56.9,116.6], [53.7,122.0]];
const inside = (px: number, py: number) => {
  let odd = false;
  for (let i = 0, j = COAST.length - 1; i < COAST.length; j = i++) {
    const [ax, ay] = COAST[i], [bx, by] = COAST[j];
    if (ay > py !== by > py && px < ((bx - ax) * (py - ay)) / (by - ay) + ax) odd = !odd;
  }
  return odd || ((px - 53) / 8.2) ** 2 + ((py - 36) / 3.9) ** 2 < 1;
};
const dots: string[] = [];
for (let ny = 30; ny <= 152; ny += 2) for (let nx = 16; nx <= 146; nx += 2) if (inside(nx, ny)) dots.push(`M${Math.round(x(nx))} ${Math.round(y(ny))}h0`);
for (const [nx, ny] of [[20, 135], [127, 127], [144, 123]]) dots.push(`M${Math.round(x(nx))} ${Math.round(y(ny))}h0`);
const COUNTRY = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
<rect width="1600" height="900" fill="#1b3fd0"/><path d="${dots.join('')}" stroke="#6f8cf5" stroke-width="9" stroke-linecap="round"/>
<text x="${x(144) - 14}" y="${y(123) + 28}" font-family="'Noto Sans KR','Malgun Gothic',sans-serif" font-size="17" font-weight="600" fill="#b9c8ff">독도</text></svg>`);

const observed = (nx: number, ny: number): Query => ({
  from: 'kma-now',
  path: `/getUltraSrtNcst?pageNo=1&numOfRows=10&dataType=JSON&base_date={{now:yyyyMMdd}}&base_time={{now:HHmm}}&nx=${nx}&ny=${ny}`,
  list: '/response/body/items/item',
  pivot: { key: 'category', value: 'obsrValue' },
  zone: 'Asia/Seoul',
  fresh: 5400,
  now: { delay: 900, step: 3600 },
  fields: { T1H: {}, REH: {}, WSD: {}, RN1: {}, PTY: { names: { '0': '', '1': '비', '2': '비·눈', '3': '눈', '5': '빗방울', '6': '빗방울·눈날림', '7': '눈날림' }, state: { '0': 'dry', '1': 'rain', '2': 'rain', '5': 'rain', '6': 'rain', '3': 'snow', '7': 'snow', '*': 'dry' } } },
});
/** A figure's box, beside its town's point. */
const beside = (nx: number, ny: number, side: 'left' | 'right' | 'up'): [number, number, number, number] =>
  side === 'right' ? [x(nx) + 14, y(ny) - 38, 112, 76] : side === 'left' ? [x(nx) - 132, y(ny) - 38, 112, 76] : [x(nx) - 56, y(ny) - 88, 112, 76];

const board: Board = {
  board: {
    theme: 'dark',
    accent: '#ffe14d',
    skin: { palette: { paper: '#1b3fd0', ink: '#ffffff', muted: '#b9c8ff', rule: '#4a69e6', backdrop: '#1b3fd0' }, font: WORDS },
    fonts: [CONDENSED],
  },
  statuses: {
    dry: { tone: 'idle', label: '비·눈 없음' },
    rain: { tone: 'info', label: '비' },
    snow: { tone: 'warn', label: '눈' },
  },
  elements: {
    town: {
      template: '<p class="{{side}} {{falling}}"><b>{{temp | fixed:1}}°</b><span>{{name}} <em>{{word}}</em></span></p>',
      style: `p{height:100%;margin:0;display:flex;flex-direction:column;justify-content:center;color:#fff;font-family:${WORDS};paint-order:stroke;-webkit-text-stroke:7px #1b3fd0;white-space:nowrap}.left{align-items:flex-end}.up{align-items:center}b{font:600 50px/.92 ${FIGURES}}span{font-size:18px;font-weight:700;line-height:1.3}em{font-style:normal;color:#8df0ff}.rain b{color:#8df0ff}.snow b{color:#ffe14d}`,
      props: { name: 'string', temp: 'number', falling: 'string', word: 'string', side: 'string' },
    },
    pins: {
      template: `<svg viewBox="0 0 1060 900">${TOWNS.map(([, , nx, ny]) => `<circle cx="${Math.round(x(nx))}" cy="${Math.round(y(ny))}" r="9"/>`).join('')}</svg>`,
      style: 'svg{display:block;width:100%;height:100%}circle{fill:#ffe14d;stroke:#1b3fd0;stroke-width:4}',
    },
    capital: {
      template: '<section><h1>지금 서울</h1><b>{{temp | fixed:1}}°</b></section>',
      style: `section{height:100%;color:#ffe14d;font-family:${WORDS};display:flex;flex-direction:column;justify-content:space-between}h1{margin:0;font-size:34px;font-weight:700;color:#fff}b{font:600 236px/.8 ${FIGURES};letter-spacing:-.03em;margin-left:-8px}`,
      props: { temp: 'number' },
    },
    head: { template: '<p><span>열네 곳</span><span>바람 m/s</span><span>습도 %</span></p>', style: `p{height:100%;margin:0;display:grid;grid-template-columns:1fr 110px 90px;align-items:center;color:#b9c8ff;font:600 17px/1 ${WORDS};border-bottom:3px solid #fff}span+span{text-align:right}` },
    row: {
      template: '<p><span>{{name}}</span><b>{{wind | fixed:1}}</b><b>{{humidity}}</b></p>',
      style: `p{height:100%;box-sizing:border-box;margin:0;display:grid;grid-template-columns:1fr 110px 90px;align-items:center;color:#fff;font:600 18px/1 ${WORDS};border-bottom:1px solid #4a69e6}b{text-align:right;font:600 26px/1 ${FIGURES}}`,
      props: { name: 'string', wind: 'number', humidity: 'number' },
    },
  },
  data: Object.fromEntries(TOWNS.map(([id, , nx, ny]) => [id, observed(nx, ny)])),
  parts: {
    pins: { as: 'element', element: 'pins' },
    capital: { as: 'element', element: 'capital', of: 'seoul', bind: { temp: 'T1H' } },
    head: { as: 'element', element: 'head' },
    ...Object.fromEntries(TOWNS.flatMap(([id, name, , , side]) => [
      [`town-${id}`, { as: 'element', element: 'town', of: id, props: { name, side }, bind: { temp: 'T1H', falling: 'PTY.status', word: 'PTY' } }],
      [`row-${id}`, { as: 'element', element: 'row', of: id, props: { name }, bind: { wind: 'WSD', humidity: 'REH' } }],
    ])),
  },
  layout: {
    kind: 'canvas',
    size: [1600, 900],
    background: COUNTRY,
    place: {
      pins: [0, 0, 1060, 900],
      capital: [1172, 48, 380, 260],
      head: [1172, 338, 380, 34],
      ...Object.fromEntries(TOWNS.flatMap(([id, , nx, ny, side], i) => [
        [`town-${id}`, beside(nx, ny, side)],
        [`row-${id}`, [1172, 374 + i * 34, 380, 34]],
      ])),
    },
  },
};

export const koreaWeatherGrid: SamplePack = {
  id: "korea-weather-grid",
  title: {
    "ko": "전국 열네 곳 지금 날씨 — 예보 격자 도면",
    "en": "The weather now in fourteen towns — on the forecast grid"
  },
  field: {
    "ko": "기상",
    "en": "Weather"
  },
  kind: {
    "ko": "점으로 찍은 전국 지도",
    "en": "A dotted map of the country"
  },
  domain: "environment",
  styles: [
    "print",
    "drawing"
  ],
  summary: {
    "ko": "기상청 초단기실황으로 전국 열네 곳의 지금 기온을 — 동네예보 격자의 점으로 찍은 지도 위, 시청이 든 격자점에 큰 숫자로. 비나 눈이 오면 숫자의 색이 바뀝니다. 오른쪽은 서울을 크게, 그 아래에 바람과 습도. 원천은 «몇 시의 자료»로 묻는 API라 요청 경로에 시각 자리(`{{now:yyyyMMdd}}`)를 쓰고, 정시 관측이 몇 분 뒤에 나오므로 15분이 지난 뒤에 그 정시를 묻습니다. 원천이 이용자마다 키를 발급해, 설치본에서 만들 때 발급받은 키가 필요합니다.",
    "en": "The temperature in fourteen Korean towns now, from the weather service’s hourly observations — large figures at each town’s place on a map drawn in the points of the forecast grid; rain or snow changes the figure’s colour. Seoul large on the right, and the wind and humidity of every town below it. The source is asked for the data of a given hour, so the request path carries time places (`{{now:yyyyMMdd}}`), and since an hour is out a few minutes after it, it asks for an hour a quarter of an hour on. The source issues each user a key, so creating it in an installation needs one."
  },
  connectors: [
    {
      "key": "kma-now",
      "name": "기상청 단기예보 조회서비스",
      "baseUrl": "https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0",
      "authType": "query",
      "authParamName": "serviceKey",
      "ownKey": {
        "signUpUrl": "https://www.data.go.kr/data/15084084/openapi.do",
        "env": "DATA_GO_KR_KEY",
        "hint": "공공데이터포털에서 «기상청_단기예보 조회서비스»를 활용신청하고, 일반 인증키(Decoding)를 넣습니다."
      },
      "sourceError": {
        "path": "/response/header/resultCode",
        "ok": [
          "00"
        ],
        "messagePath": "/response/header/resultMsg"
      },
      "attribution": {
        "text": "기상청 초단기실황 (공공데이터포털)",
        "url": "https://www.kma.go.kr"
      }
    }
  ],
  board,
  snapshot,
};
