# 인생 2회차 · Unity Windows 클라이언트

웹 버전과 같은 서버 권한형 세션을 사용하는 Unity 6 Windows 클라이언트다. API가 꺼져 있어도 `DEMO_SEED=2026`과 동일한 결정론적 C# Mock으로 온보딩, 첫 계약, 작업, 제품, 납품, 뉴스, 인생 기록, 창업까지 진행된다.

## 실행

- Unity Hub에서 이 폴더를 Unity `6000.5.6f1`로 연다.
- `Assets/Scenes/ReverseCity.unity`를 열고 Play를 누른다.
- 서버 연동 시 프로젝트 루트에서 서버를 실행한다. 기본 주소는 `http://127.0.0.1:4100/api/unity/v1`이다.
- 이동: WASD/방향키, 상호작용: E, 화면: 숫자 1–8, 닫기: Esc.

최초 씬/임포터 준비는 메뉴 `Second Life > Prepare Project`, Windows 빌드는 `Second Life > Build Windows x64`에서 실행할 수 있다.

## 명령줄 검증과 빌드

프로젝트 루트에서 다음을 실행한다.

```powershell
powershell -ExecutionPolicy Bypass -File scripts/build-unity.ps1
```

직접 호출할 때의 Editor 메서드는 다음과 같다.

- 준비·검증: `SecondLife.UnityClient.Editor.BuildTools.CompileAndPrepare`
- Windows x64 빌드: `SecondLife.UnityClient.Editor.BuildTools.BuildWindows`

결과물은 `Builds/Windows/SecondLifeAnotherWorld.exe`, 로그와 NUnit XML은 `apps/unity/artifacts/`에 생성된다.

## 자동 실행 옵션

- `-smokeTest`: 월드, 카메라, 플레이어, 12명의 NPC, 충돌체, HUD, 한글 폰트를 검사하고 종료한다.
- `--capture <절대경로.png>` 또는 `-capturePath <절대경로.png>`: 오프라인 데모 도시로 자동 진입하고 3초 뒤 화면을 저장한 후 종료한다.
- `--capture-stage onboarding-input|onboarding-result|city`: `--capture`와 함께 입력 화면, 직업 신분증 결과, 도시 중 하나를 선택한다.
- `--allow-small-window`: 자동 캡처에서만 최소 창 크기 복구를 생략한다. 일반 실행은 960×540 미만일 때 1280×720 창으로 복구된다.

클라이언트는 금액, 재고, 상품 성능을 임의 확정하지 않는다. 서버 연결 시 모든 상태 변경은 `/api/unity/v1` 응답을 적용하고, 연결 실패 시 명시적으로 `OFFLINE MOCK` 배지를 보여준다.
