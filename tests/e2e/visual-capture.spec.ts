import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const capture = process.env.E2E_CAPTURE_ARTIFACTS === 'true';
const outputDirectory = resolve('artifacts/screenshots');

test.skip(!capture, 'E2E_CAPTURE_ARTIFACTS=true일 때 제출용 스크린샷을 생성합니다.');

test('MMORPG 도시 핵심 흐름의 제출용 화면을 캡처한다', async ({ page }) => {
  test.setTimeout(120_000);
  await mkdir(outputDirectory, { recursive: true });

  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const apiFailures: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('requestfailed', (request) => {
    if (request.url().includes('/api/')) apiFailures.push(`${request.method()} ${request.url()}`);
  });

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(page.getByText('DEMO CITY · ONLINE')).toBeVisible();
  await page.screenshot({ path: resolve(outputDirectory, '01-career-input.png') });

  await page.getByLabel('이 도시에서 불릴 이름').fill('준서');
  await page.getByLabel('이번 생에서는 어떤 사람이 되고 싶나요?').fill(
    '자동차를 직접 설계하고 AI 자율주행 프로그램도 만들면서 자동차 회사를 차리고 싶다.'
  );
  await page.getByRole('button', { name: '내 두 번째 인생 설계하기' }).click();
  await expect(page.locator('[data-testid="career-title"]')).toContainText(/모빌리티.*설계자/);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.screenshot({ path: resolve(outputDirectory, '02-career-result-mobility.png') });

  await page.getByRole('button', { name: /이 삶으로 도시 입장/ }).click();
  await expect(page.locator('.city-world-canvas canvas')).toBeVisible();
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.waitForTimeout(700);
  await page.screenshot({ path: resolve(outputDirectory, '03-city-world.png') });

  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(420);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.press('e');
  await expect(page.locator('.world-log')).toContainText(/서아:|주변에 상호작용/);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.screenshot({ path: resolve(outputDirectory, '04-npc-interaction.png') });

  await expect(page.locator('.world-contract-overlay')).toBeVisible();
  await page.screenshot({ path: resolve(outputDirectory, '05-contract-overlay.png') });
  await page.getByRole('button', { name: /첫 의뢰 수락하기/ }).click();

  await expect(page.getByRole('heading', { name: '도심 배송차의 균형을 설계하세요' })).toBeVisible();
  await page.getByText('강화 프레임', { exact: true }).click();
  await page.getByRole('button', { name: /설계 시뮬레이션 시작/ }).click();
  await expect(page.getByText('고객 적합도')).toBeVisible();
  await page.getByRole('button', { name: /이 설계로 시제품 제작/ }).click();
  await expect(page.getByRole('button', { name: /고객에게 납품하고 정산/ })).toBeVisible();
  await page.screenshot({ path: resolve(outputDirectory, '06-product-complete.png') });

  await page.getByRole('button', { name: /고객에게 납품하고 정산/ }).click();
  await expect(page.getByText('FIRST CONTRACT COMPLETE')).toBeVisible();
  await page.getByRole('button', { name: /도시에 남은 기록 확인하기/ }).click();
  await expect(page.getByText('THE REVERSE CITY JOURNAL')).toBeVisible();
  await page.screenshot({ path: resolve(outputDirectory, '07-city-news.png') });

  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
  expect(apiFailures).toEqual([]);
});
