const apiBase = process.env.API_URL ?? 'http://localhost:4100';

try {
  const response = await fetch(`${apiBase}/api/demo/reset`, { method: 'POST' });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  console.log('리버스 시티 데모 상태를 2026 시드로 초기화했습니다.');
} catch (error) {
  console.error('데모 서버가 실행 중인지 확인하세요.', error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
