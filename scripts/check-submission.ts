import { access, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const required = [
  'README.md',
  'docs/GAME_DESIGN_DOCUMENT.md',
  'docs/TECHNICAL_ARCHITECTURE.md',
  'docs/AI_ARCHITECTURE.md',
  'docs/AGENT_DESIGN.md',
  'docs/DIRECTING_SPEC.md',
  'docs/ECONOMY_DESIGN.md',
  'docs/BUSINESS_MODEL.md',
  'docs/COMPETITION_COMPLIANCE.md',
  'docs/AI_USAGE_DISCLOSURE.md',
  'docs/OPEN_SOURCE_LICENSES.md',
  'docs/TEAM_ROLES.md',
  'docs/DEMO_SCRIPT.md',
  'docs/VIDEO_STORYBOARD.md',
  'docs/SUBMISSION_CHECKLIST.md',
  'docs/KNOWN_LIMITATIONS.md'
];

const missing: string[] = [];
const tooShort: string[] = [];

for (const file of required) {
  const absolute = resolve(file);
  try {
    await access(absolute);
    const content = await readFile(absolute, 'utf8');
    if (content.trim().length < 120) tooShort.push(file);
  } catch {
    missing.push(file);
  }
}

if (missing.length || tooShort.length) {
  if (missing.length) console.error(`누락 문서: ${missing.join(', ')}`);
  if (tooShort.length) console.error(`내용 보강 필요: ${tooShort.join(', ')}`);
  process.exitCode = 1;
} else {
  console.log(`필수 제출 문서 ${required.length}개가 모두 준비되었습니다.`);
}
