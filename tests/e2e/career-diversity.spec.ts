import { expect, test, type Page } from '@playwright/test';

interface CareerCase {
  name: string;
  nickname: string;
  dream: string;
  expectedBaseProfession: string;
}

const careerCases: CareerCase[] = [
  {
    name: '보안 전문가',
    nickname: '보안새봄',
    dream: '사이버 범죄를 추적하고 기업의 디지털 자산을 보호하는 보안 회사를 운영하고 싶다.',
    expectedBaseProfession: '보안 전문가'
  },
  {
    name: '요리사',
    nickname: '요리새봄',
    dream: '지역 농산물로 새로운 메뉴를 연구하고 시민이 찾는 작은 식당을 운영하는 요리사가 되고 싶다.',
    expectedBaseProfession: '요리사'
  },
  {
    name: '목수',
    nickname: '목공새봄',
    dream: '나무로 맞춤 가구와 전문 작업대를 직접 만들고 내 목공방을 운영하는 목수가 되고 싶다.',
    expectedBaseProfession: '목수'
  },
  {
    name: 'AI 개발자',
    nickname: 'AI새봄',
    dream: '기업의 반복 업무를 자동화하는 AI 에이전트를 개발하고 안전한 소프트웨어 회사를 운영하고 싶다.',
    expectedBaseProfession: 'ai 엔지니어'
  },
  {
    name: '부동산 사업가',
    nickname: '공간새봄',
    dream: '낡은 집을 리모델링하고 부동산 가치를 높여 시민에게 임대하는 공간 재생 사업을 운영하고 싶다.',
    expectedBaseProfession: '부동산 중개인'
  }
];

const normalizeText = (value: string): string => value.replace(/\s+/g, ' ').trim().toLowerCase();

const createCareerThroughUi = async (
  page: Page,
  scenario: CareerCase
): Promise<{ title: string; baseProfessions: string }> => {
  await page.goto('/');

  const nicknameInput = page.getByLabel('이 도시에서 불릴 이름');
  const dreamInput = page.getByLabel(/이번 생에서는 어떤 사람이 되고 싶나요/);
  await expect(nicknameInput).toBeVisible();
  await expect(dreamInput).toBeVisible();

  await nicknameInput.fill(scenario.nickname);
  await dreamInput.fill(scenario.dream);
  await page.getByRole('button', { name: /두 번째 인생 설계|인생 설계하기/ }).click();

  await expect(page.getByRole('heading', { name: /두 번째 삶을 찾았습니다/ })).toBeVisible();

  // data-testid가 추가되면 우선 사용하고, 현재의 의미 있는 결과 카드 구조도 지원한다.
  const titleElement = page.locator('[data-testid="career-title"]');
  await expect(titleElement).toBeVisible();

  const baseProfessionSection = page.locator('[data-testid="career-base-professions"]');
  await expect(baseProfessionSection).toBeVisible();

  const title = normalizeText(await titleElement.innerText());
  const baseProfessions = normalizeText(await baseProfessionSection.innerText());

  expect(title, `${scenario.name} 제목이 일반 도시 직업으로 붕괴했습니다.`).not.toMatch(
    /도시\s*설계자|도시 문제 해결 크리에이터/
  );
  expect(
    baseProfessions,
    `${scenario.name} 결과에 기대 기반 직업 ${scenario.expectedBaseProfession}이 없습니다.`
  ).toContain(scenario.expectedBaseProfession);

  return { title, baseProfessions };
};

test('서로 다른 다섯 가지 인생 입력이 고유한 직업 결과로 분류된다', async ({ page }) => {
  test.setTimeout(120_000);

  const titles: string[] = [];
  const baseProfessionSets: string[] = [];

  for (const scenario of careerCases) {
    await test.step(`${scenario.name} 인생을 UI에서 생성`, async () => {
      const result = await createCareerThroughUi(page, scenario);
      titles.push(result.title);
      baseProfessionSets.push(result.baseProfessions);
    });
  }

  expect(new Set(titles).size, `직업 제목이 중복되었습니다: ${titles.join(' | ')}`).toBe(careerCases.length);
  expect(
    new Set(baseProfessionSets).size,
    `기반 직업 조합이 중복되었습니다: ${baseProfessionSets.join(' | ')}`
  ).toBe(careerCases.length);
});
