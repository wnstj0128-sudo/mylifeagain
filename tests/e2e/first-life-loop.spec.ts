import { expect, test } from '@playwright/test';

test('자유 입력부터 첫 회사 설립까지 15분 핵심 루프를 완료한다', async ({ page }) => {
  test.setTimeout(90_000);
  const captureScreens = process.env.E2E_SCREENSHOTS === 'true';
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto('/');

  await expect(page.getByText('DEMO CITY · ONLINE')).toBeVisible();
  await page.getByLabel('이 도시에서 불릴 이름').fill('준서');
  await page.getByLabel('이번 생에서는 어떤 사람이 되고 싶나요?').fill(
    '자동차를 직접 설계하고 자율주행 프로그램도 만들면서 내 이름의 회사를 운영하고 싶다.'
  );
  await page.getByRole('button', { name: '내 두 번째 인생 설계하기' }).click();

  await expect(page.getByRole('heading', { name: /두 번째 삶을 찾았습니다/ })).toBeVisible();
  await expect(page.locator('[data-testid="career-title"]')).toContainText(/모빌리티.*설계자/);
  await page.getByRole('button', { name: /이 삶으로 도시 입장/ }).click();

  await expect(page.getByRole('heading', { name: '리버스 시티와 첫 계약' })).toBeVisible();
  await expect(page.getByText('13명 접속')).toBeVisible();
  const cityCanvas = page.locator('.city-world-canvas canvas');
  await expect(cityCanvas).toHaveCount(1);
  await expect(cityCanvas).toBeVisible();
  const measuredFps = await page.evaluate(() => new Promise<number>((resolve) => {
    let frames = 0;
    const startedAt = performance.now();
    const sample = (now: number) => {
      frames += 1;
      if (now - startedAt >= 1_000) {
        resolve((frames * 1_000) / (now - startedAt));
        return;
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  }));
  expect(measuredFps).toBeGreaterThanOrEqual(30);
  const coordinate = page.locator('.world-minimap header small');
  const startingCoordinate = await coordinate.innerText();
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(450);
  await page.keyboard.up('ArrowRight');
  await expect(coordinate).not.toHaveText(startingCoordinate);
  await page.keyboard.press('e');
  await expect(page.locator('.world-log')).toContainText(/서아:|주변에 상호작용/);
  if (captureScreens) await page.screenshot({ path: 'test-results/e2e-city.png' });
  await page.getByRole('button', { name: /첫 의뢰 수락하기/ }).click();

  await expect(page.getByRole('heading', { name: '도심 배송차의 균형을 설계하세요' })).toBeVisible();
  const instruction = page.getByLabel('AI 차량 운행 지침');
  await instruction.fill('');
  await instruction.pressSequentially('WASDE 안전 운행 우선 지침');
  await expect(instruction).toHaveValue('WASDE 안전 운행 우선 지침');
  await page.getByText('강화 프레임', { exact: true }).click();
  await page.getByRole('button', { name: /설계 시뮬레이션 시작/ }).click();

  await expect(page.getByText('고객 적합도')).toBeVisible();
  if (captureScreens) await page.screenshot({ path: 'test-results/e2e-vehicle.png' });
  await page.getByRole('button', { name: /이 설계로 시제품 제작/ }).click();
  await expect(page.getByRole('button', { name: /고객에게 납품하고 정산/ })).toBeVisible();
  await page.getByRole('button', { name: /고객에게 납품하고 정산/ }).click();

  await expect(page.getByText('FIRST CONTRACT COMPLETE')).toBeVisible();
  await expect(page.getByRole('heading', { name: '거래 원장' })).toBeVisible();
  await page.getByRole('button', { name: /도시에 남은 기록 확인하기/ }).click();

  await expect(page.getByText('THE REVERSE CITY JOURNAL')).toBeVisible();
  await expect(page.getByRole('heading', { name: '나의 두 번째 인생' })).toBeVisible();
  await page.getByRole('button', { name: /이름을 건 회사 설립하기/ }).click();

  await expect(page.getByRole('heading', { name: '첫 제품에서 첫 회사로' })).toBeVisible();
  await page.getByLabel('회사 이름').fill('준서 모빌리티');
  await page.getByRole('button', { name: /회사 설립 확정/ }).click();

  await expect(page.getByText('사업자 등록 완료', { exact: false })).toBeVisible();
  await expect(page.getByText('FIRST LIFE LOOP COMPLETE')).toBeVisible();
  if (captureScreens) await page.screenshot({ path: 'test-results/e2e-company.png' });
  expect(pageErrors).toEqual([]);
});
