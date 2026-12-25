import { test, expect } from '@playwright/test';

test('create a share link, view the board unauthenticated, then revoke it', async ({ page, browser }) => {
  // 부트스트랩: 이 invocation의 첫(그리고 유일한) 가입 — owner + 기본 워크스페이스 자동생성
  await page.goto('/');
  await page.getByLabel('이메일').fill('e2e-share-owner@test.com');
  await page.getByLabel('비밀번호').fill('p4ssword!');
  await page.getByLabel('이름').fill('E2E Share Owner');
  await page.getByRole('button', { name: '가입' }).click();
  // "/"는 인증된 세션을 즉시 /boards로 리다이렉트한다.
  await expect(page.getByRole('heading', { name: '보드' })).toBeVisible();

  // 보드 생성 + 편집
  await page.getByRole('button', { name: '새 보드' }).click();
  await page.getByLabel('보드 이름').fill('Shared Board');
  await page.getByRole('button', { name: '생성' }).click();
  await expect(page.getByRole('button', { name: '저장', exact: true })).toBeVisible();
  const boardId = new URL(page.url()).pathname.split('/')[2]; // /boards/:boardId/edit

  // 부품 하나 추가 — 공유 뷰어가 맞춤·확대·팬을 보여 줄 대상(바인딩은 binding-editor.spec.ts가 본다).
  await page.getByRole('button', { name: '부품 추가' }).click();
  await page.getByRole('button', { name: '저장', exact: true }).click();
  await expect(page.getByText('저장됨')).toBeVisible();

  // 머리글의 공유 버튼으로 공유 대화상자를 열고 링크 생성
  await page.getByRole('button', { name: '공유', exact: true }).click();
  await page.getByRole('button', { name: '새 공유 링크 생성' }).click();
  const urlText = await page.getByLabel('공유 링크 주소').inputValue();
  expect(urlText).toMatch(new RegExp(`board=${boardId}&token=`));
  const shareUrl = urlText;

  // 쿠키 없는 별도 브라우저 컨텍스트로 공유 링크 열기
  //
  // NOTE: 아래 두 negative assertion(유효하지 않다는 안내가 안 보임 / 불러오는 중...이
  // 사라짐)만으로는 완전히 빈 페이지도 통과한다(실측 — 이전 로컬 실행에서 5176 포트에 고장난
  // 잔여 서버가 붙어 있었을 때 이 두 assertion은 그대로 통과했고, 회수 후 단계의 positive
  // assertion에서야 실패가 드러났다). 그래서 board-info GET 응답이 실제로 200을 반환하는지
  // 먼저 positive하게 검증한다 — 배치 resolve 엔드포인트(`/api/share/boards/:id/resolve`)와 경로 앞부분이
  // 겹치므로 정확히 board-info 엔드포인트(GET)만 매치하도록 정규식으로 구분한다.
  const shareContext = await browser.newContext();
  const sharePage = await shareContext.newPage();
  const [boardInfoResp] = await Promise.all([
    sharePage.waitForResponse(
      res => new RegExp(`/api/share/boards/${boardId}(\\?|$)`).test(res.url()) && res.request().method() === 'GET',
    ),
    sharePage.goto(shareUrl),
  ]);
  expect(boardInfoResp.status()).toBe(200);
  await expect(sharePage.getByText('이 공유 링크는 유효하지 않습니다')).not.toBeVisible();
  await expect(sharePage.locator('body')).not.toContainText('불러오는 중...', { timeout: 10000 });
  // 위 negative assertion들은 200 응답이 실제로 뷰어에 렌더링됐음을 증명하지 않는다 — 응답
  // 파싱이나 canvas-kit 렌더 파이프라인이 조용히 실패해도 통과한다. ViewerPage는 resolveDocument
  // 완료 후에만 preview state를 세팅하고, Viewer는 그때만 canvas를 마운트하므로(canvas-kit
  // viewer 패키지 확인) 이 엘리먼트의 가시성이 실제 렌더 성공의 positive 증거가 된다.
  await expect(sharePage.getByTestId('canvas')).toBeVisible();

  // 뷰어는 창을 채우고(컨테이너 추종), 열릴 때 문서 전체가 보이도록 맞춘다 — 노드 하나뿐인
  // 보드라 그 노드가 화면 안에 들어와 있어야 한다.
  const viewport = sharePage.viewportSize()!;
  const canvasBox = (await sharePage.getByTestId('canvas').boundingBox())!;
  expect(canvasBox.width).toBeGreaterThan(viewport.width * 0.9);
  expect(canvasBox.height).toBeGreaterThan(viewport.height * 0.8);
  const nodeBox = (await sharePage
    .locator('[data-testid^="overlay-"]:not([data-testid="overlay-layer"])')
    .first()
    .boundingBox())!;
  expect(nodeBox.x).toBeGreaterThanOrEqual(canvasBox.x);
  expect(nodeBox.y).toBeGreaterThanOrEqual(canvasBox.y);
  expect(nodeBox.x + nodeBox.width).toBeLessThanOrEqual(canvasBox.x + canvasBox.width + 1);
  expect(nodeBox.y + nodeBox.height).toBeLessThanOrEqual(canvasBox.y + canvasBox.height + 1);
  // 작은 보드는 확대하지 않는다 — 기본 크기(160×60) 부품이 1:1 그대로.
  expect(nodeBox.width).toBeLessThanOrEqual(161);
  // 확대 버튼은 기본으로 그려지지 않는다 — 보드 위 우클릭이 «보기» 메뉴(확대 · 축소 · 화면에 맞추기)를 연다.
  await expect(sharePage.getByRole('button', { name: '화면에 맞추기' })).toHaveCount(0);
  // 캔버스 한가운데는 부품 덮개가 받으므로 빈 구석을 우클릭한다.
  await sharePage.getByTestId('canvas').click({ button: 'right', position: { x: 12, y: 12 } });
  const viewMenu = sharePage.getByRole('menu', { name: '보기' });
  await expect(viewMenu.getByRole('menuitem', { name: '화면에 맞추기' })).toBeVisible();
  await sharePage.keyboard.press('Escape');
  await expect(viewMenu).toHaveCount(0);

  // 창이 줄면(태블릿 회전·분할 화면) 사용자가 아직 움직이지 않은 보드는 새 크기에 다시 맞춰진다 —
  // 새 보드는 크기(1280×720)를 선언하므로 부품이 아니라 그 크기 전체가 줄어든 캔버스에 맞춰진다:
  // 부품은 같은 비율로 작아지고, 통째로 캔버스 안에 있다.
  await sharePage.setViewportSize({ width: 640, height: 480 });
  await expect
    .poll(async () => (await sharePage.getByTestId('canvas').boundingBox())!.width)
    .toBeLessThan(viewport.width * 0.6);
  const smallCanvas = (await sharePage.getByTestId('canvas').boundingBox())!;
  const movedNode = (await sharePage
    .locator('[data-testid^="overlay-"]:not([data-testid="overlay-layer"])')
    .first()
    .boundingBox())!;
  const fit = Math.min(1, smallCanvas.width / 1280, smallCanvas.height / 720);
  expect(Math.abs(movedNode.width - nodeBox.width * (fit / Math.min(1, canvasBox.width / 1280, canvasBox.height / 720)))).toBeLessThan(2);
  expect(movedNode.x).toBeGreaterThanOrEqual(smallCanvas.x);
  expect(movedNode.y).toBeGreaterThanOrEqual(smallCanvas.y);
  expect(movedNode.x + movedNode.width).toBeLessThanOrEqual(smallCanvas.x + smallCanvas.width + 1);
  expect(movedNode.y + movedNode.height).toBeLessThanOrEqual(smallCanvas.y + smallCanvas.height + 1);

  // 확대/축소는 키보드로도 된다(WCAG 2.1.1) — 보드 뷰(보드 이름으로 불린다)에 포커스하고 `+`.
  const boardView = sharePage.getByRole('region', { name: 'Shared Board' });
  await boardView.focus();
  await sharePage.keyboard.press('+');
  const nodeOverlay = sharePage.locator('[data-testid^="overlay-"]:not([data-testid="overlay-layer"])').first();
  await expect.poll(async () => (await nodeOverlay.boundingBox())!.width).toBeGreaterThan(movedNode.width * 1.2);

  // 팬도 키보드로 — 같은 보드 뷰에서 →: 보기가 오른쪽으로 가 노드는 왼쪽으로 40px.
  const beforePan = (await nodeOverlay.boundingBox())!;
  await sharePage.keyboard.press('ArrowRight');
  await expect.poll(async () => Math.round((await nodeOverlay.boundingBox())!.x)).toBe(Math.round(beforePan.x - 40));
  await shareContext.close();

  // 콘솔에서 회수
  await page.getByRole('button', { name: /링크 회수$/ }).click();
  await expect(page.getByRole('button', { name: /링크 회수$/ })).not.toBeVisible();

  // 회수된 링크는 유효하지 않다고 안내함(서버 404)
  const revokedContext = await browser.newContext();
  const revokedPage = await revokedContext.newPage();
  await revokedPage.goto(shareUrl);
  await expect(revokedPage.getByText('이 공유 링크는 유효하지 않습니다')).toBeVisible();
  await revokedContext.close();
});
