// A roaster's month-end. The total and the year behind it stand on one dark column; the provinces are tiles laid out as
// the country lies, so that a weak corner of it shows as a corner; the ledger on the right is type and rules only. Every
// tile and row is one rule made for each item of a list, and the totals are counted from those lists.

import type { Board } from '@iyulab/u-board/domain';
import { CONDENSED, FIGURES, WORDS } from '../drawing-kit.js';
import type { SamplePack } from '../sample-pack.js';
import { snapshot } from '../snapshots/sales-bi.js';

/** The provinces, as they lie: rows from the north, four to a row, the island last. */
const PROVINCES = [['인천', '서울', '경기', '강원'], ['충남', '세종', '충북', '경북'], ['전북', '대전', '대구', '울산'], ['광주', '전남', '경남', '부산'], ['제주']];
const PRODUCTS = ['캡슐', '드립백', '원두 세트', '선물 세트', '필터', '시럽', '구독권', '텀블러', '디저트 박스', '머그', '그라인더', '에이프런'];

const board: Board = {
  board: {
    theme: 'light',
    accent: '#a65a22',
    skin: { palette: { paper: '#f7efe3', ink: '#2a1810', muted: '#7a6352', rule: '#dccbb5', backdrop: '#f7efe3' }, font: WORDS },
    fonts: [CONDENSED],
  },
  statuses: {
    short: { tone: 'alarm', label: '크게 미달' },
    behind: { tone: 'warn', label: '미달' },
    ontrack: { tone: 'ok', label: '순항' },
    ahead: { tone: 'info', label: '초과' },
    up: { tone: 'ok', label: '증가' },
    down: { tone: 'alarm', label: '감소' },
  },
  elements: {
    column: { template: '<div></div>', style: 'div{height:100%;background:#2a1810}' },
    company: {
      template: '<header><h1>{{company}}</h1><p>{{period}}</p></header>',
      style: `header{color:#f7efe3;font-family:${WORDS}}h1{margin:0;font-size:38px;font-weight:700;letter-spacing:-.03em}p{margin:6px 0 0;font-size:22px;font-weight:600;color:#d8a56b}`,
      props: { company: 'string', period: 'string' },
    },
    total: {
      template: '<section><p><b>{{total | grouped:0}}</b>억</p><h2>목표 대비 평균 {{mean | fixed:1}}%</h2></section>',
      style: `section{height:100%;color:#f7efe3;font-family:${WORDS}}p{margin:0;font-size:36px;font-weight:700;display:flex;align-items:flex-end;gap:10px}b{font:600 220px/.78 ${FIGURES};letter-spacing:-.045em;margin-left:-8px}h2{margin:26px 0 0;font-size:24px;font-weight:600;color:#d8a56b}`,
      props: { total: 'number', mean: 'number' },
    },
    province: {
      template: '<article class="{{band}}"><h2>{{name}}</h2><b>{{rate}}</b><p>{{sales}}억</p></article>',
      style: `article{height:100%;box-sizing:border-box;padding:12px 14px;display:flex;flex-direction:column;justify-content:space-between;font-family:${WORDS};background:var(--c);color:var(--i)}h2{margin:0;font-size:20px;font-weight:700}b{font:600 64px/.9 ${FIGURES}}p{margin:0;font-size:17px;font-weight:600}.short{--c:#b3261a;--i:#fff}.behind{--c:#e8a03c;--i:#2a1810}.ontrack{--c:#e6d6bf;--i:#2a1810}.ahead{--c:#1f5d4c;--i:#fff}`,
      props: { name: 'string', rate: 'number', sales: 'number', band: 'string' },
    },
    key: {
      template: '<section><h2>시도별 목표 달성률 (%)</h2><p><span class="a">100 넘김</span><span class="o">95 이상</span><span class="b">80 이상</span><span class="s">그 아래</span></p></section>',
      style: `section{height:100%;display:flex;flex-direction:column;justify-content:flex-end;color:#2a1810;font-family:${WORDS}}h2{margin:0 0 14px;font-size:22px;font-weight:700}p{margin:0;display:grid;grid-template-columns:1fr 1fr;gap:9px;font-size:18px;font-weight:600}span::before{content:'';display:inline-block;width:18px;height:18px;margin-right:9px;vertical-align:-3px;background:var(--c)}.a{--c:#1f5d4c}.o{--c:#d6c1a3}.b{--c:#e8a03c}.s{--c:#b3261a}`,
    },
    product: {
      template: '<article class="{{way}}"><h2>{{name}}</h2><b>{{sold | grouped:0}}</b><em>{{change | fixed:1}}%</em></article>',
      style: `article{height:100%;box-sizing:border-box;display:grid;grid-template-columns:1fr 110px 96px;align-items:center;border-bottom:1px solid #dccbb5;color:#2a1810;font-family:${WORDS}}h2{margin:0;font-size:19px;font-weight:600}b,em{text-align:right;font:600 28px/1 ${FIGURES}}em{color:#1f5d4c}.down em{color:#b3261a}`,
      props: { name: 'string', sold: 'number', change: 'number', way: 'string' },
    },
    light: { template: '<h2>{{text}}</h2>', style: `h2{margin:0;font:600 20px/1.2 ${WORDS};color:#d8a56b}`, props: { text: 'string' } },
    heading: { template: '<h2>{{text}}</h2>', style: `h2{margin:0;height:100%;font:700 22px/1.2 ${WORDS};color:#2a1810;border-bottom:4px solid #2a1810;box-sizing:border-box}`, props: { text: 'string' } },
    deal: {
      template: '<article><h2>{{client}}</h2><span>{{stage}}</span><b>{{amount}}</b></article>',
      style: `article{height:100%;box-sizing:border-box;display:grid;grid-template-columns:1fr 100px 84px;align-items:center;border-bottom:1px solid #dccbb5;color:#2a1810;font-family:${WORDS}}h2{margin:0;font-size:19px;font-weight:600;white-space:nowrap}span{font-size:17px;color:#7a6352;text-align:right}b{text-align:right;font:600 28px/1 ${FIGURES}}`,
      props: { client: 'string', stage: 'string', amount: 'string' },
    },
  },
  data: {
    company: { from: 'sales', path: '/sales/now', time: 'updatedAt', fields: { company: {}, period: {} } },
    regions: { from: 'sales', path: '/sales/regions', list: '/value', key: 'id', time: 'updatedAt', fields: { band: { state: 'raw' }, name: {}, sales: {}, rate: {}, total: { derive: { op: 'sum', field: 'sales' } }, mean: { derive: { op: 'avg', field: 'rate' } } } },
    products: { from: 'sales', path: '/sales/products', list: '/value', key: 'id', time: 'updatedAt', fields: { name: {}, sold: {}, change: { state: ['down', 0, 'up'] } } },
    trend: { from: 'sales', path: '/sales/trend', list: '/value', answerTime: '/updatedAt', fields: { sales: { label: '매출' } } },
    deals: { from: 'sales', path: '/sales/deals', list: '/value', key: 'id', answerTime: '/updatedAt', fields: { client: {}, stage: {}, amount: {} } },
  },
  parts: {
    column: { as: 'element', element: 'column' },
    company: { as: 'element', element: 'company', of: 'company', bind: { company: 'company', period: 'period' } },
    total: { as: 'element', element: 'total', of: 'regions', bind: { total: 'total', mean: 'mean' } },
    trend: { as: 'chart.bar', of: 'trend', frame: 'none', x: 'month', y: 'sales', legend: false, grid: false, colors: ['#d8a56b'], valueAxisZero: true, echarts: { xAxis: { axisLabel: { color: '#d8c3aa' }, axisLine: { lineStyle: { color: '#6b4d3b' } } }, yAxis: { show: false } } },
    trendTitle: { as: 'element', element: 'light', props: { text: '최근 열두 달 (억)' } },
    key: { as: 'element', element: 'key' },
    province: { as: 'element', element: 'province', each: 'regions', bind: { name: 'name', rate: 'rate', sales: 'sales', band: 'band.status' } },
    sold: { as: 'element', element: 'heading', props: { text: '상품 — 이달 판매와 지난달 대비' } },
    product: { as: 'element', element: 'product', each: 'products', bind: { name: 'name', sold: 'sold', change: 'change', way: 'change.status' } },
    big: { as: 'element', element: 'heading', props: { text: '큰 거래' } },
    deal: { as: 'element', element: 'deal', each: 'deals', bind: { client: 'client', stage: 'stage', amount: 'amount' } },
  },
  layout: {
    kind: 'canvas',
    size: [1600, 900],
    place: {
      column: [0, 0, 508, 900],
      company: [48, 44, 420, 90],
      total: [48, 220, 440, 250],
      trendTitle: [48, 540, 420, 28],
      trend: [40, 570, 436, 290],
      province: Object.fromEntries(PROVINCES.flatMap((row, r) => row.map((name, c) => [name, [556 + c * 134, 48 + r * 162, 128, 156]]))),
      key: [700, 700, 384, 152],
      sold: [1140, 48, 412, 38],
      product: Object.fromEntries(PRODUCTS.map((id, i) => [id, [1140, 86 + i * 40, 412, 40]])),
      big: [1140, 610, 412, 38],
      deal: Object.fromEntries(['d4', 'd1', 'd2', 'd3', 'd5'].map((id, i) => [id, [1140, 648 + i * 41, 412, 41]])),
    },
  },
};

export const salesBi: SamplePack = {
  id: 'sales-bi',
  title: { ko: '월 마감 영업 현황', en: 'Month-end sales' },
  field: { ko: '영업·매출 분석', en: 'Sales analytics' },
  kind: {
    "ko": "시도 타일 지도 + 원장",
    "en": "A tile map of the provinces beside a ledger"
  },
  domain: 'services',
  styles: [
    "print",
    "minimal"
  ],
  summary: {
    "ko": "커피 로스터의 월 마감 한 장 — 볶은 콩 빛 기둥에 이달 매출과 한 해의 곡선, 가운데 17개 시도가 목표에 얼마나 왔는지를 제자리에 놓인 타일로, 오른쪽에 상품 열두 개의 판매와 증감, 큰 거래. 합계와 평균은 목록에서 셉니다. 예시 데이터.",
    "en": "A coffee roaster’s month-end on one page — the month’s total and the year’s curve on a column the colour of roasted beans, 17 provinces as tiles where they lie in how far each has got against its target, and on the right twelve products with what they sold and gained, and the big deals. The totals are counted from the lists. Example data."
  },
  connectors: [
    {
      "key": "sales",
      "name": "예시 영업 관리",
      "example": true,
      "attribution": {
        "text": "예시 데이터 — 실제 회사가 아닙니다"
      }
    }
  ],
  board,
  snapshot,
};
