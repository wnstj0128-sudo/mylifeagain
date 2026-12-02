# 오픈소스·엔진·외부 자산 라이선스

## 문서 범위

이 문서는 2026-07-29 저장소 감사 기준의 의존성과 자산 출처를 기록합니다. 법률 자문이 아니며, 정확한 설치 버전은 `package-lock.json`과 `apps/unity/Packages/packages-lock.json`, 최종 배포 파일 목록을 기준으로 제출 직전 다시 검사합니다. 프로젝트 자체 라이선스는 권리자 합의 후 루트 `LICENSE`에 확정합니다.

## npm 직접 의존성

아래는 주요 직접 의존성입니다. 내부 `@second-life/*` workspace는 이 프로젝트의 자체 코드입니다. 전이 의존성은 lockfile 전체를 license scanner로 확인하고 실제 배포물에 필요한 고지문을 `THIRD_PARTY_NOTICES`에 모읍니다.

| 구성요소 | 용도 | 알려진 라이선스 | 원본 |
|---|---|---|---|
| React / React DOM | 웹 UI | MIT | <https://github.com/facebook/react> |
| Phaser 3 | 웹 도시·게임 화면 | MIT | <https://github.com/phaserjs/phaser> |
| Vite / `@vitejs/plugin-react` | 웹 빌드 | MIT | <https://github.com/vitejs/vite> |
| Fastify / `@fastify/cors` / `@fastify/static` | REST·정적 서버 | MIT | <https://github.com/fastify/fastify> |
| Socket.IO | 실시간 룸·이벤트 | MIT | <https://github.com/socketio/socket.io> |
| Prisma / `@prisma/client` | ORM·migration | Apache-2.0 | <https://github.com/prisma/prisma> |
| Zod | JSON schema 검증 | MIT | <https://github.com/colinhacks/zod> |
| dotenv | 환경변수 로딩 | BSD-2-Clause | <https://github.com/motdotla/dotenv> |
| TypeScript | 컴파일러·언어 | Apache-2.0 | <https://github.com/microsoft/TypeScript> |
| Vitest | 단위·통합 테스트 | MIT | <https://github.com/vitest-dev/vitest> |
| Playwright | E2E 테스트 | Apache-2.0 | <https://github.com/microsoft/playwright> |
| ESLint / typescript-eslint | 정적 검사 | MIT | <https://github.com/eslint/eslint>, <https://github.com/typescript-eslint/typescript-eslint> |
| `concurrently` / `tsx` | 개발 실행 | MIT | 각 lockfile 고정 원본을 최종 검사 |
| SQLite | 로컬 DB 엔진 | Public Domain | <https://www.sqlite.org/copyright.html> |

버전 범위 표기보다 lockfile의 실제 해석 버전을 우선합니다. MIT/BSD/Apache-2.0의 저작권 고지·LICENSE·NOTICE 요구를 최종 웹/서버 배포 방식에 맞게 보존합니다.

## Unity 엔진과 패키지

Unity Editor와 Unity 런타임은 이 프로젝트의 오픈소스 의존성이 아닙니다. `apps/unity/ProjectSettings/ProjectVersion.txt`에서 확인한 Editor는 `6000.5.6f1`이며, 사용·빌드·Player 배포에는 [Unity Editor Software Terms](https://unity.com/legal/editor-terms-of-service/software)와 [Unity Additional Terms](https://unity.com/legal/additional-terms)가 적용됩니다. 사용 조직의 매출·자금 조달 등 tier 자격과 현재 약관을 제출 직전 다시 확인합니다.

2026-07-29 `manifest.json`/lock 감사 결과:

- `com.unity.multiplayer.center` `1.0.1`, source `builtin`
- `com.unity.test-framework` `1.7.0`, source `builtin`; EditMode 49/49 검증에 사용
- `com.unity.modules.*` `1.0.0`: accessibility, adaptiveperformance, ai, animation, audio, physics/physics2d, tilemap, UI/UIElements, JSON serialize, UnityWebRequest 계열 등 Unity builtin modules
- lockfile의 전이 builtin packages/modules: `com.unity.ext.nunit` `2.1.0`, `hierarchycore`, `subsystems`
- Git URL, local package, tarball, 일반 registry 패키지, Asset Store package는 현재 선언되어 있지 않음

`com.unity.multiplayer.center`가 manifest에 있다는 사실은 외부 Socket.IO Unity 플러그인이 구현됐다는 의미가 아닙니다. Unity 실시간 소켓 라이브러리를 추가하면 이름·버전·원본·라이선스·재배포 조건을 이 문서에 먼저 등록합니다. 불필요한 builtin module은 최종 빌드 전 검토하며, `Library/PackageCache`는 Unity가 재생성하는 Editor 캐시이므로 소스와 제출 ZIP에 포함하지 않습니다.

Unity Asset Store 에셋은 현재 확인되지 않았습니다. 이후 추가할 경우 [Unity Asset Store Terms/EULA](https://unity.com/legal/as-terms), 에셋별 추가 약관, seat 조건, 수정·Player 재배포 허용 범위를 기록합니다. 원본 소스 에셋을 일반 파일처럼 재배포할 수 있다고 가정하지 않습니다.

## 프로젝트 자체·생성 자산 등록부

| 자산 | 경로/구현 | 생성·출처 | 권리·배포 상태 | 제출 전 조치 |
|---|---|---|---|---|
| 웹 UI·차량·상품 도형 | `apps/web/src` CSS/SVG/Phaser 코드 | 참가자 프로젝트 자체 제작 | 프로젝트 권리자 귀속 예정 | 최종 소스 감사 |
| Unity 절차적 픽셀 월드·캐릭터·건물·차량 | `apps/unity/Assets/Scripts/Art/ProceduralPixelArt.cs` | 참가자가 작성한 C# 생성 코드 | 프로젝트 권리자 귀속 예정 | 1280×720 Player 캡처 확인, 최종 사람 유사성 검수 |
| 타이틀 도시 콘셉트 | `apps/unity/Assets/Art/title-city-concept.png` | 2026-07-29 OpenAI ImageGen, 외부/첨부 이미지 없이 텍스트 프롬프트 생성 | 외부 오픈소스가 아닌 프로젝트 AI 생성 자산; OpenAI 이용약관과 출품 규칙 확인 | 프롬프트·사람 검수·최종 hash 보관 |
| 외부 이미지·스프라이트·타일셋 | 현재 감사 범위에서 없음 | 해당 없음 | 미사용 | Unity 최종 `Assets`/Player 재감사 |
| 외부 음악·효과음 | 현재 감사 범위에서 없음 | 해당 없음 | 미사용 | 추가 시 원본·라이선스 등록 |
| 번들 폰트 | 없음; 실행 OS의 한국어 동적 폰트 체인 | OS/런타임 제공 | 폰트 파일 미배포 | 1280×720 캡처에서 한글 font/mesh 오류 0, clean PC 재확인 |

현재 콘셉트 PNG의 감사용 SHA-256은 `E376C5F390FA5926F6DC6DEB5451CA7038C862B5A1998216B27F6F15A7173C58`입니다. 파일이 수정되면 hash와 생성 기록을 갱신합니다. AI 사용 상세는 `AI_USAGE_DISCLOSURE.md`에 별도로 공개합니다.

## 제3자 게임·상표 비복제 원칙

`Stardew Valley(스타듀 밸리)`는 제3자의 저작물·상표입니다. 이 프로젝트는 해당 작품의 스프라이트, 타일셋, 지도 배치, UI 프레임, 아이콘, 캐릭터, 대사, 음악, 효과음, 로고, 고유 명칭을 사용·추출·트레이싱·재현하지 않습니다. “탑다운 생활 시뮬레이션” 같은 일반 장르 문법은 독자적 세계관·형태·팔레트·배치로 구현합니다. AI 프롬프트에도 특정 작품 스타일 복제를 지시하지 않습니다.

자동차·기업·도시의 이름과 외형도 실제 상표·로고·제품 형상을 재현하지 않고 독창적인 가상 명칭과 절차적 도형을 사용합니다. 생성형 AI 결과도 자동으로 권리 안전하다고 가정하지 않고 사람이 유사성·상표·저작권을 검수합니다.

## AI와 외부 API

기본 런타임은 결정론적 Mock Provider이며 외부 AI API가 없어도 동작합니다. 라이브 공급자를 활성화하면 공급자·모델·버전·용도·전송 데이터·출력 사용 방식·이용약관·개인정보 정책을 `AI_USAGE_DISCLOSURE.md`와 이 문서에 확정합니다. Unity EXE에는 AI 공급자 키를 넣지 않고 서버만 보유합니다.

OpenAI ImageGen으로 생성한 콘셉트 자산은 오픈소스 패키지로 분류하지 않습니다. 사용자는 제출 시점의 [OpenAI Terms of Use](https://openai.com/policies/terms-of-use/)와 대회 생성형 AI 공개 요건을 재확인하고, 출력의 적법성·독창성에 대한 사람 검수를 유지합니다.

## 릴리스 감사 절차

1. `npm ci` 후 lockfile 기반 license scanner를 실행하고 금지·미확인 라이선스를 차단합니다.
2. 실제 웹/서버 배포물의 LICENSE/NOTICE 요구를 `THIRD_PARTY_NOTICES`와 함께 검토합니다.
3. Unity의 `Assets`, `Packages/manifest.json`, `packages-lock.json`, Project Settings와 최종 Player 파일 목록을 비교합니다.
4. `Library`, `Temp`, `Logs`, `obj`, `UserSettings`, Editor 캐시를 제출에서 제외합니다.
5. Asset Store·Git·DLL·폰트·음원·이미지가 새로 들어왔는지 확장자와 manifest 양쪽에서 확인합니다.
6. Unity 플랜 자격, Editor Software Terms, Additional Terms, Asset Store EULA 적용 여부를 확인합니다.
7. ImageGen 콘셉트의 생성일·프롬프트 요약·수정 내역·사람 검수·hash를 보관합니다.
8. Stardew Valley를 포함한 제3자 작품·브랜드와의 실질적 유사성을 사람이 검토합니다.
9. 프로젝트 자체 `LICENSE`, 권리자, 팀원 기여, AI/외부 API 공개를 확정합니다.
10. 스캐너 이름·버전·실행일·발견 사항·해결 결과를 본 문서 하단에 첨부합니다.
