using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using UnityEngine;

namespace SecondLife.UnityClient
{
    public sealed class WorldLogEntry
    {
        public string Time = string.Empty;
        public string Message = string.Empty;
        public Color Color = Color.white;
    }

    public sealed class SecondLifeGame : MonoBehaviour
    {
        public static SecondLifeGame Instance { get; private set; }

        public LifeState State { get; private set; } = new LifeState();
        public WorldObjects World { get; private set; }
        public Font KoreanFont { get; private set; }
        public Texture2D TitleConcept { get; private set; }
        public IReadOnlyList<WorldLogEntry> Logs => logs;
        public UIWindowManager WindowManager { get; } = UIWindowManager.CreateDefault();
        public bool WorldInputEnabled => State.Phase != LifePhase.Onboarding && !State.Busy
            && !WindowManager.BlocksWorldInput && WindowManager.AllowMovement;
        public string ApiBaseUrl => api == null ? "http://127.0.0.1:4100" : api.BaseUrl;

        private readonly List<WorldLogEntry> logs = new List<WorldLogEntry>();
        private SecondLifeApiClient api;
        private GameHud hud;
        private SnapshotDto lastSnapshot;
        private string capturePath;
        private string captureStage = "city";
        private bool runtimeSmoke;
        private int careerRequestVersion;
        private Coroutine societyPollCoroutine;
        private int lastSocietyTick = -1;
        private bool societyFailureLogged;

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        private static void EnsureBootstrap()
        {
            if (FindFirstObjectByType<SecondLifeGame>() != null) return;
            new GameObject("Second Life Runtime").AddComponent<SecondLifeGame>();
        }

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }
            Instance = this;
            WindowManager.WindowsChanged += ProjectLegacyOverlay;
            bool allowSmallWindow = Array.Exists(
                Environment.GetCommandLineArgs(),
                value => string.Equals(value, "--allow-small-window", StringComparison.OrdinalIgnoreCase));
            if (WindowResolutionPolicy.NeedsRecovery(Screen.width, Screen.height, Application.isEditor, Application.isBatchMode, allowSmallWindow))
            {
                int previousWidth = Screen.width;
                int previousHeight = Screen.height;
                Screen.SetResolution(WindowResolutionPolicy.RecoveryWidth, WindowResolutionPolicy.RecoveryHeight, FullScreenMode.Windowed);
                Debug.Log("WINDOW_RESOLUTION_RECOVERY: restored 1280x720 window from " + previousWidth + "x" + previousHeight);
            }
            Application.targetFrameRate = 60;
            QualitySettings.vSyncCount = 1;
            KoreanFont = CreateKoreanFont();
            TitleConceptAsset titleAsset = FindFirstObjectByType<TitleConceptAsset>();
            TitleConcept = titleAsset != null ? titleAsset.Texture : null;
            api = new SecondLifeApiClient("http://127.0.0.1:4100");
            World = WorldFactory.Build(this, KoreanFont);
            hud = gameObject.AddComponent<GameHud>();
            hud.Initialize(this, KoreanFont);
            AddLog("리버스 시티 Unity 클라이언트가 준비되었습니다.", ProceduralPixelArt.Mint);

            ParseCommandLine();
            if (!string.IsNullOrWhiteSpace(capturePath) || runtimeSmoke)
            {
                if (!string.IsNullOrWhiteSpace(capturePath))
                {
                    PrepareCaptureStage();
                    if (captureStage == "stock-market" || captureStage == "ranking")
                        StartCoroutine(HydrateSocietyForCapture());
                }
                else AutoStartDemo();
                if (!string.IsNullOrWhiteSpace(capturePath)) StartCoroutine(CaptureAndExit(capturePath));
                if (runtimeSmoke) StartCoroutine(RuntimeSmokeAndExit());
            }
            else
            {
                StartCoroutine(api.CheckHealth((online, message) =>
                {
                    State.ApiReachable = online;
                    State.ApiMode = online ? "UNITY API v1 · ONLINE" : "OFFLINE MOCK · SEED 2026";
                    AddLog(online ? "서버 권한형 Unity API에 연결했습니다." : "서버 연결 없이 결정론적 Mock으로 계속할 수 있습니다.", online ? ProceduralPixelArt.Mint : ProceduralPixelArt.Cream);
                    if (online) StartSocietyPolling();
                }));
            }
        }

        private void OnDestroy()
        {
            WindowManager.WindowsChanged -= ProjectLegacyOverlay;
            if (societyPollCoroutine != null) StopCoroutine(societyPollCoroutine);
            if (Instance == this) Instance = null;
        }

        public void AnalyzeCareer(string nickname, string dream)
        {
            if (State.Busy) return;
            string cleanName = (nickname ?? string.Empty).Trim();
            string cleanDream = (dream ?? string.Empty).Trim();
            if (!State.PrepareImmediateCareer(cleanName, cleanDream, out string inputError))
            {
                hud.SetNotice(inputError);
                return;
            }

            // The identity card is available synchronously. A live server may
            // enrich it afterward, but network availability never gates onboarding.
            int requestVersion = ++careerRequestVersion;
            State.ApiMode = State.ApiReachable ? State.ApiMode : "OFFLINE MOCK · SEED 2026";
            hud.SetNotice("기본 직업 신분증이 준비됐습니다. 서버 연결 시 결과를 자동 보강합니다.");
            AddLog("즉시 직업 분석 완료 · " + State.CareerTitle, ProceduralPixelArt.Cream);
            StartCoroutine(api.AnalyzeCareer(cleanDream, (success, career, aiMode, error) =>
            {
                if (requestVersion != careerRequestVersion || State.Phase != LifePhase.Onboarding
                    || !string.Equals(State.Dream, cleanDream, StringComparison.Ordinal)) return;
                if (success)
                {
                    State.ApplyCareerDto(career, aiMode);
                    State.ApiReachable = true;
                    hud.SetNotice("직업 신분증이 준비됐습니다. 아직 세션은 생성되지 않았습니다.");
                    AddLog("AI 직업 분석 완료 · " + State.CareerTitle, ProceduralPixelArt.Mint);
                }
                else
                {
                    State.ApiReachable = false;
                    State.ApiMode = "OFFLINE MOCK · SEED 2026";
                    State.CareerSource = "기본 분석 엔진 · " + (string.IsNullOrWhiteSpace(error) ? "서버 미사용" : error);
                    hud.SetNotice("네트워크 없이 준비된 기본 직업 신분증으로 계속할 수 있습니다.");
                }
            }));
        }

        public void ResetCareerAnalysis()
        {
            if (State.Busy) return;
            careerRequestVersion++;
            State.CareerAnalyzed = false;
            State.CareerSource = "분석 대기";
            hud.SetNotice("원하는 삶을 다시 작성해 주세요.");
        }

        public void ConfirmLifeStart()
        {
            if (State.Busy || !State.CareerAnalyzed) return;
            if (!ClientInputRules.ValidateOnboarding(State.Nickname, State.Dream, out string inputError))
            {
                hud.SetNotice(inputError);
                return;
            }
            careerRequestVersion++;
            bool connectServerSession = State.ApiReachable;
            State.EnterCityWithPreparedCareer();
            RefreshWorldIdentity();
            RefreshQuestClient();
            WindowManager.CloseAll();
            AddLog("준비된 직업 신분증으로 리버스 시티에 입장했습니다.", ProceduralPixelArt.Mint);

            if (!connectServerSession)
            {
                hud.SetNotice("오프라인 도시에서 즉시 시작했습니다.");
                return;
            }

            State.Busy = true;
            hud.SetNotice("도시에 입장했습니다. 서버 권한형 세션을 동기화하고 있습니다…");
            StartCoroutine(api.CreateSession(State.Nickname, State.Dream, (success, snapshot, error) =>
            {
                State.Busy = false;
                if (success)
                {
                    ApplyServerSnapshot(snapshot);
                    AddLog("서버 권한형 도시 세션에 입장했습니다.", ProceduralPixelArt.Mint);
                    hud.SetNotice(string.Empty);
                }
                else
                {
                    State.ApiReachable = false;
                    State.SessionId = string.Empty;
                    State.ApiMode = "OFFLINE MOCK · ONBOARDING";
                    hud.SetNotice("서버 동기화 없이 오프라인 도시를 계속합니다. " + error);
                    AddLog("서버 세션 동기화 실패 · 오프라인 도시 상태를 유지합니다.", ProceduralPixelArt.Cream);
                }
            }));
        }

        public bool SetApiBaseUrl(string value)
        {
            bool accepted = api.SetBaseUrl(value);
            if (!accepted) hud.SetNotice("http 또는 https 주소를 입력하세요.");
            else
            {
                State.Busy = true;
                StartCoroutine(api.CheckHealth((online, message) =>
                {
                    State.Busy = false;
                    State.ApiReachable = online;
                    State.ApiMode = online ? "UNITY API v1 · ONLINE" : "OFFLINE MOCK · " + message;
                    hud.SetNotice(online ? "새 API 주소에 연결했습니다." : message);
                    if (online) StartSocietyPolling();
                }));
            }
            return accepted;
        }

        private void StartSocietyPolling()
        {
            if (societyPollCoroutine != null) StopCoroutine(societyPollCoroutine);
            societyFailureLogged = false;
            societyPollCoroutine = StartCoroutine(PollSocietyState());
        }

        private IEnumerator PollSocietyState()
        {
            while (State.ApiReachable)
            {
                yield return api.GetSocietySnapshot((success, snapshot, error) =>
                {
                    if (success)
                    {
                        int previousTick = lastSocietyTick;
                        State.ApplySocietySnapshot(snapshot);
                        lastSocietyTick = snapshot.tick;
                        societyFailureLogged = false;
                        if (previousTick != snapshot.tick)
                        {
                            AddLog("CITY TICK " + snapshot.tick.ToString("0000") + " · 실업 "
                                + State.SocietyUnemploymentPercent + "% · 평균 월세 "
                                + State.SocietyAverageRent.ToString("N0") + " CC", ProceduralPixelArt.Cream);
                        }
                    }
                    else if (!societyFailureLogged)
                    {
                        societyFailureLogged = true;
                        AddLog("사회 시뮬레이션 동기화 지연 · 기존 도시 상태를 유지합니다. " + error,
                            ProceduralPixelArt.Cream);
                    }
                });
                yield return new WaitForSecondsRealtime(8f);
            }
            societyPollCoroutine = null;
        }

        public NpcCitizen FindNearestCitizen(float maxDistance = 2.25f)
        {
            if (World == null || World.Player == null) return null;
            Vector2 player = World.Player.transform.position;
            NpcCitizen nearest = null;
            float nearestSqr = maxDistance * maxDistance;
            foreach (NpcCitizen citizen in World.Citizens)
            {
                if (citizen == null) continue;
                float sqr = ((Vector2)citizen.transform.position - player).sqrMagnitude;
                if (sqr < nearestSqr)
                {
                    nearest = citizen;
                    nearestSqr = sqr;
                }
            }
            return nearest;
        }

        public string InteractionHint()
        {
            NpcCitizen citizen = FindNearestCitizen();
            return citizen == null ? "WASD / 방향키로 도시를 탐험하세요" : "E · " + citizen.CitizenName + "과 대화";
        }

        public void TryInteract()
        {
            NpcCitizen citizen = FindNearestCitizen();
            if (citizen == null)
            {
                AddLog("주변에 대화할 시민이 없습니다.", new Color32(151, 174, 175, 255));
                return;
            }
            AddLog(citizen.InteractionLine(), ProceduralPixelArt.Cream);
            WindowManager.Open(WindowId.NpcConversation);
            if (citizen.Id == State.ContractClientId && State.Phase != LifePhase.Delivered)
            {
                State.ClientMet = true;
                WindowManager.OpenDrawer(WindowId.Contracts);
                AddLog(citizen.CitizenName + "이 첫 계약의 요구와 도시 영향을 설명했습니다.", ProceduralPixelArt.Mint);
            }
        }

        public void OpenOverlay(OverlayPage page)
        {
            if (State.Phase == LifePhase.Onboarding) return;
            WindowId id = OverlayWindowCompatibility.ToWindowId(page);
            if (id == WindowId.None) WindowManager.CloseAll();
            else WindowManager.Toggle(id);
        }

        public void CloseOverlay()
        {
            WindowManager.CloseTop();
        }

        public bool CloseTopWindow()
        {
            return WindowManager.CloseTop();
        }

        public bool CloseAllWindows()
        {
            return WindowManager.CloseAll();
        }

        public bool CloseWindow(WindowId id)
        {
            return WindowManager.Close(id);
        }

        public bool OpenWindow(WindowId id)
        {
            if (State.Phase == LifePhase.Onboarding) return false;
            return WindowManager.Open(id);
        }

        public bool OpenDrawer(WindowId id)
        {
            if (State.Phase == LifePhase.Onboarding) return false;
            return WindowManager.OpenDrawer(id);
        }

        public bool ReplaceDrawer(WindowId id)
        {
            if (State.Phase == LifePhase.Onboarding) return false;
            return WindowManager.ReplaceDrawer(id);
        }

        public bool ShowModal(WindowId id)
        {
            if (State.Phase == LifePhase.Onboarding) return false;
            return WindowManager.ShowModal(id);
        }

        public ToastNotification ShowToast(string message, float durationSeconds = UIWindowManager.DefaultToastDurationSeconds)
        {
            return WindowManager.ShowToast(message, durationSeconds);
        }

        private void ProjectLegacyOverlay()
        {
            WindowId projected = WindowId.None;
            int projectedLayer = int.MinValue;
            IReadOnlyList<WindowId> open = WindowManager.OpenWindows;
            for (int index = 0; index < open.Count; index++)
            {
                WindowId candidate = open[index];
                if (OverlayWindowCompatibility.ToOverlayPage(candidate) == OverlayPage.None) continue;
                int layer = (int)WindowManager.GetMetadata(candidate).Layer;
                if (layer >= projectedLayer)
                {
                    projected = candidate;
                    projectedLayer = layer;
                }
            }
            State.Overlay = OverlayWindowCompatibility.ToOverlayPage(projected);
        }

        public void AcceptContract()
        {
            if (State.Busy || State.Phase != LifePhase.City) return;
            if (State.ApiReachable && !string.IsNullOrWhiteSpace(State.SessionId) && !string.IsNullOrWhiteSpace(State.ActiveContractId))
            {
                State.Busy = true;
                StartCoroutine(api.AcceptContract(State.SessionId, State.ActiveContractId, (success, snapshot, error) =>
                {
                    State.Busy = false;
                    if (success)
                    {
                        ApplyServerSnapshot(snapshot);
                        WindowManager.Close(WindowId.Contracts);
                        WindowManager.Open(WindowId.Workshop);
                    }
                    else if (RecoverTransientMutation("계약 수락", error))
                    {
                        ApplyLocalContractAccept("격리된 복구 모드 규칙 엔진 승인");
                        WindowManager.Close(WindowId.Contracts);
                        WindowManager.Open(WindowId.Workshop);
                    }
                }));
            }
            else
            {
                ApplyLocalContractAccept("오프라인 규칙 엔진 승인");
                WindowManager.Close(WindowId.Contracts);
                WindowManager.Open(WindowId.Workshop);
            }
        }

        public void PreviewWork(string frame, string powertrain, string software, string instruction)
        {
            if (State.Busy || State.Phase != LifePhase.ContractAccepted) return;
            if (!ClientInputRules.ValidateInstruction(instruction, out string inputError))
            {
                hud.SetNotice(inputError);
                return;
            }
            if (State.ApiReachable && !string.IsNullOrWhiteSpace(State.SessionId))
            {
                State.Busy = true;
                StartCoroutine(api.PreviewWork(State.SessionId, frame, powertrain, software, instruction, (success, snapshot, error) =>
                {
                    State.Busy = false;
                    if (success)
                    {
                        ApplyServerSnapshot(snapshot);
                        AddLog("서버 규칙 엔진이 설계 트레이드오프를 검증했습니다.", ProceduralPixelArt.Mint);
                    }
                    else if (RecoverTransientMutation("작업 미리보기", error))
                        ApplyLocalPreview(frame, powertrain, software, instruction, "격리된 복구 모드 시뮬레이션");
                }));
            }
            else ApplyLocalPreview(frame, powertrain, software, instruction, "오프라인 규칙 엔진 시뮬레이션");
        }

        public void CompleteProduct()
        {
            if (State.Busy || !State.PreviewReady || State.Phase != LifePhase.ContractAccepted) return;
            if (State.ApiReachable && !string.IsNullOrWhiteSpace(State.SessionId))
            {
                State.Busy = true;
                StartCoroutine(api.CompleteWork(State.SessionId, (success, snapshot, error) =>
                {
                    State.Busy = false;
                    if (success)
                    {
                        ApplyServerSnapshot(snapshot);
                    }
                    else if (!RecoverTransientMutation("제품 제작", error))
                    {
                        return;
                    }
                    else if (!State.TryCompleteOfflineProduct(out string localError))
                    {
                        hud.SetNotice(localError);
                        return;
                    }
                    WindowManager.Open(WindowId.Product);
                    AddLog(success ? "RC–D01 시제품이 서버 원장에 등록됐습니다." : "격리된 복구 원장에 제작비와 제품 이력을 기록했습니다.", ProceduralPixelArt.Mint);
                }));
            }
            else
            {
                if (!State.TryCompleteOfflineProduct(out string error))
                {
                    hud.SetNotice(error);
                    return;
                }
                WindowManager.Open(WindowId.Product);
                AddLog("제작비 " + State.PreviewProductionCost.ToString("N0") + " CC와 에너지 18을 원장 규칙으로 차감했습니다.", ProceduralPixelArt.Mint);
            }
        }

        public void DeliverProduct()
        {
            if (State.Busy || State.Phase != LifePhase.ProductReady) return;
            if (State.ApiReachable && !string.IsNullOrWhiteSpace(State.SessionId))
            {
                State.Busy = true;
                StartCoroutine(api.Deliver(State.SessionId, (success, snapshot, error) =>
                {
                    State.Busy = false;
                    if (success)
                    {
                        ApplyServerSnapshot(snapshot);
                        WindowManager.Close(WindowId.Product);
                        WindowManager.OpenDrawer(WindowId.News);
                    }
                    else if (RecoverTransientMutation("제품 납품", error))
                    {
                        ApplyLocalDelivery("격리된 복구 모드 원장 정산");
                        WindowManager.Close(WindowId.Product);
                        WindowManager.OpenDrawer(WindowId.News);
                    }
                }));
            }
            else
            {
                ApplyLocalDelivery("오프라인 원장 정산");
                WindowManager.Close(WindowId.Product);
                WindowManager.OpenDrawer(WindowId.News);
            }
        }

        public void CreateCompany(string companyName)
        {
            if (State.Busy || State.Phase != LifePhase.Delivered || State.CompanyFounded) return;
            string cleanName = (companyName ?? string.Empty).Trim();
            if (!ClientInputRules.ValidateCompanyName(cleanName, out string inputError))
            {
                hud.SetNotice(inputError);
                return;
            }
            if (State.ApiReachable && !string.IsNullOrWhiteSpace(State.SessionId))
            {
                State.Busy = true;
                StartCoroutine(api.CreateCompany(State.SessionId, cleanName, (success, snapshot, error) =>
                {
                    State.Busy = false;
                    if (success)
                    {
                        ApplyServerSnapshot(snapshot);
                        hud.SetNotice(State.CompanyName + " 사업자 등록이 완료됐습니다.");
                    }
                    else if (RecoverTransientMutation("회사 설립", error) && ApplyLocalCompany(cleanName, "격리된 복구 모드 원장"))
                        hud.SetNotice(State.CompanyName + " 오프라인 사업자 등록이 완료됐습니다.");
                }));
            }
            else ApplyLocalCompany(cleanName, "오프라인 사회기금 원장");
        }

        public void AddLog(string message, Color color)
        {
            if (string.IsNullOrWhiteSpace(message)) return;
            logs.Add(new WorldLogEntry { Time = DateTime.Now.ToString("HH:mm"), Message = message, Color = color });
            if (logs.Count > 8) logs.RemoveAt(0);
        }

        private bool RecoverTransientMutation(string operation, string error)
        {
            if (api.LastFailureKind != ApiFailureKind.Transient)
            {
                RejectUncertainMutation(operation, error);
                return false;
            }
            EnterOfflineRecovery(error);
            return true;
        }

        private void EnterOfflineRecovery(string reason)
        {
            State.ApiReachable = false;
            State.SessionId = string.Empty;
            State.ApiMode = "OFFLINE MOCK · RECOVERY";
            string detail = "서버 세션과 격리된 복구 모드로 전환했습니다. " + reason;
            hud.SetNotice(detail);
            AddLog(detail, ProceduralPixelArt.Cream);
        }

        private void RejectUncertainMutation(string operation, string error)
        {
            string kind = api.LastFailureKind == ApiFailureKind.Data ? "응답 데이터 검증 실패" : "서버 요청 거절";
            string message = operation + " 중단 · " + kind + ". 서버 상태를 유지합니다. " + error;
            hud.SetNotice(message);
            AddLog(message, new Color32(246, 165, 137, 255));
        }

        private void ApplyServerSnapshot(SnapshotDto snapshot)
        {
            if (snapshot == null) return;
            lastSnapshot = snapshot;
            State.ApplySnapshot(snapshot, State.Dream);
            RefreshWorldIdentity();
            if (snapshot.citizens != null)
            {
                for (int index = 0; index < World.Citizens.Count && index < snapshot.citizens.Length; index++)
                    World.Citizens[index].ApplyServerData(snapshot.citizens[index]);
            }
            RefreshQuestClient();
        }

        private void RefreshWorldIdentity()
        {
            if (World != null && World.Player != null) World.Player.SetIdentity(State.Nickname, State.CareerTitle);
        }

        private void RefreshQuestClient()
        {
            if (World == null || World.Citizens.Count == 0) return;
            NpcCitizen selected = null;
            foreach (NpcCitizen citizen in World.Citizens)
            {
                bool match = !string.IsNullOrWhiteSpace(State.ContractClientId) && citizen.Id == State.ContractClientId;
                citizen.SetQuestClient(match && State.Phase != LifePhase.Delivered);
                if (match) selected = citizen;
            }
            if (selected == null)
            {
                selected = World.Citizens[0];
                State.ContractClientId = selected.Id;
                selected.SetQuestClient(State.Phase != LifePhase.Delivered);
            }
        }

        private void ApplyLocalContractAccept(string reason)
        {
            State.Phase = LifePhase.ContractAccepted;
            State.CurrentGoal = "차체·동력·제어 방식을 선택해 배송 차량의 균형을 설계하세요.";
            AddLog("첫 계약 수락 · " + reason, ProceduralPixelArt.Mint);
        }

        private void ApplyLocalPreview(string frame, string powertrain, string software, string instruction, string reason)
        {
            State.ApplyOfflinePreview(frame, powertrain, software, instruction);
            AddLog("설계 적합도 " + State.PreviewFit + " · " + reason, ProceduralPixelArt.Cream);
        }

        private void ApplyLocalDelivery(string reason)
        {
            int net = State.ApplyOfflineDelivery();
            if (World != null)
            {
                foreach (NpcCitizen citizen in World.Citizens)
                {
                    if (citizen.Id != State.ContractClientId) continue;
                    citizen.SetCurrentGoal(State.ProductName + "을 실제 배송에 배치해 상업지구 재고 보충 시간을 단축");
                    break;
                }
            }
            RefreshQuestClient();
            AddLog("납품 정산 +" + net.ToString("N0") + " CC · " + reason, ProceduralPixelArt.Mint);
        }

        private bool ApplyLocalCompany(string name, string reason)
        {
            if (!State.TryCreateOfflineCompany(name, out string error))
            {
                hud.SetNotice(error);
                return false;
            }
            AddLog(name + " 설립 · 회사 2,700 CC / 사회기금 300 CC · " + reason, ProceduralPixelArt.Cream);
            return true;
        }

        private void AutoStartDemo()
        {
            State.StartOffline("준서", "자동차를 설계하고 AI 에이전트로 안전한 도시 배송을 만들며 내 회사를 운영하고 싶다.");
            State.ClientMet = true;
            RefreshWorldIdentity();
            RefreshQuestClient();
            AddLog("DEMO MODE · 따뜻한 근미래 도시가 시작됐습니다.", ProceduralPixelArt.Mint);
        }

        private void PrepareCaptureStage()
        {
            if (captureStage == "onboarding-input")
            {
                AddLog("CAPTURE MODE · 온보딩 입력 화면", ProceduralPixelArt.Mint);
                return;
            }
            if (captureStage == "onboarding-result")
            {
                State.PrepareImmediateCareer(
                    "준서",
                    "자동차를 설계하고 AI 에이전트로 안전한 도시 배송을 만들며 내 회사를 운영하고 싶다.",
                    out _);
                AddLog("CAPTURE MODE · 직업 신분증 결과 화면", ProceduralPixelArt.Mint);
                return;
            }
            AutoStartDemo();
            switch (captureStage)
            {
                case "npc-dialogue":
                    WindowManager.Open(WindowId.NpcConversation);
                    break;
                case "contract-drawer":
                case "contracts":
                    WindowManager.OpenDrawer(WindowId.Contracts);
                    break;
                case "workshop":
                    ApplyLocalContractAccept("CAPTURE MODE");
                    ApplyLocalPreview("balanced", "efficient", "safe",
                        "적재량과 보행자 안전을 먼저 확인하고 충돌 위험에는 즉시 안전 정지한다.",
                        "CAPTURE MODE");
                    WindowManager.Open(WindowId.Workshop);
                    break;
                case "product-complete":
                case "product":
                    PrepareCaptureProduct(false, false);
                    WindowManager.Open(WindowId.Product);
                    break;
                case "city-news":
                case "news":
                    PrepareCaptureProduct(true, false);
                    WindowManager.OpenDrawer(WindowId.News);
                    break;
                case "company":
                    PrepareCaptureProduct(true, true);
                    WindowManager.Open(WindowId.Company);
                    break;
                case "housing":
                case "home":
                    WindowManager.Open(WindowId.Home);
                    break;
                case "job":
                    WindowManager.Open(WindowId.Job);
                    break;
                case "inventory":
                    PrepareCaptureProduct(false, false);
                    WindowManager.Open(WindowId.Inventory);
                    break;
                case "recruitment":
                    PrepareCaptureProduct(true, true);
                    WindowManager.Open(WindowId.Recruitment);
                    break;
                case "stock-market":
                    WindowManager.Open(WindowId.StockMarket);
                    break;
                case "ranking":
                    WindowManager.Open(WindowId.Ranking);
                    break;
                case "life-history":
                    PrepareCaptureProduct(true, true);
                    WindowManager.Open(WindowId.LifeHistory);
                    break;
            }
        }

        private IEnumerator HydrateSocietyForCapture()
        {
            yield return api.GetSocietySnapshot((success, snapshot, error) =>
            {
                if (success) State.ApplySocietySnapshot(snapshot);
                else AddLog("CITY TICK 캡처 동기화 실패 · " + error, ProceduralPixelArt.Cream);
            });
        }

        private void PrepareCaptureProduct(bool deliver, bool createCompany)
        {
            ApplyLocalContractAccept("CAPTURE MODE");
            ApplyLocalPreview("balanced", "efficient", "safe",
                "적재량과 보행자 안전을 먼저 확인하고 충돌 위험에는 즉시 안전 정지한다.",
                "CAPTURE MODE");
            if (State.TryCompleteOfflineProduct(out string error))
                AddLog("CAPTURE MODE · " + State.ProductName + " 제작 완료", ProceduralPixelArt.Mint);
            else AddLog("CAPTURE MODE · 제품 준비 실패: " + error, ProceduralPixelArt.Cream);

            if (!deliver) return;
            ApplyLocalDelivery("CAPTURE MODE");
            if (createCompany) ApplyLocalCompany("LIFE 모빌리티", "CAPTURE MODE");
        }

        private void ParseCommandLine()
        {
            string[] args = Environment.GetCommandLineArgs();
            for (int index = 0; index < args.Length; index++)
            {
                if ((args[index] == "--capture" || args[index] == "-capturePath") && index + 1 < args.Length)
                {
                    capturePath = Path.GetFullPath(args[index + 1]);
                    index++;
                }
                else if (args[index] == "--capture-stage" && index + 1 < args.Length)
                {
                    captureStage = args[index + 1].Trim().ToLowerInvariant();
                    index++;
                }
                else if (args[index] == "-smokeTest" || args[index] == "--smoke-test") runtimeSmoke = true;
            }
        }

        private IEnumerator CaptureAndExit(string path)
        {
            yield return new WaitForSecondsRealtime(3f);
            string directory = Path.GetDirectoryName(path);
            if (!string.IsNullOrWhiteSpace(directory)) Directory.CreateDirectory(directory);
            ScreenCapture.CaptureScreenshot(path, 1);
            float deadline = Time.realtimeSinceStartup + 6f;
            while (Time.realtimeSinceStartup < deadline)
            {
                if (File.Exists(path) && new FileInfo(path).Length > 0)
                {
                    Debug.Log("UNITY_CAPTURE_PASS: " + path);
                    Application.Quit(0);
                    yield break;
                }
                yield return new WaitForSecondsRealtime(0.2f);
            }
            Debug.LogError("UNITY_CAPTURE_FAIL: screenshot was not written: " + path);
            Application.Quit(12);
        }

        private IEnumerator RuntimeSmokeAndExit()
        {
            yield return new WaitForSecondsRealtime(1.25f);
            int citizenCount = World == null ? 0 : World.Citizens.Count;
            int colliderCount = FindObjectsByType<Collider2D>(FindObjectsSortMode.None).Length;
            bool worldReady = World != null && World.Player != null && World.Camera != null;
            bool citizensReady = citizenCount >= 10;
            bool collisionsReady = colliderCount >= 20;
            bool hudReady = hud != null;
            bool koreanGlyphReady = KoreanFont != null && KoreanFont.HasCharacter('인');
            bool nullGraphics = SystemInfo.graphicsDeviceType == UnityEngine.Rendering.GraphicsDeviceType.Null;
            bool textureReady = nullGraphics || (KoreanFont != null && KoreanFont.material != null && KoreanFont.material.mainTexture != null);
            bool valid = worldReady && citizensReady && collisionsReady && hudReady && koreanGlyphReady && textureReady;
            if (valid)
            {
                Debug.Log("UNITY_RUNTIME_SMOKE_PASS: world=" + worldReady + ", citizens=" + citizenCount
                    + ", colliders=" + colliderCount + ", hud=" + hudReady + ", koreanGlyph=" + koreanGlyphReady
                    + ", graphics=" + SystemInfo.graphicsDeviceType + ", texture=" + textureReady);
                Application.Quit(0);
            }
            else
            {
                Debug.LogError("UNITY_RUNTIME_SMOKE_FAIL: world=" + worldReady + ", citizens=" + citizenCount
                    + ", colliders=" + colliderCount + ", hud=" + hudReady + ", koreanGlyph=" + koreanGlyphReady
                    + ", graphics=" + SystemInfo.graphicsDeviceType + ", texture=" + textureReady);
                Application.Quit(13);
            }
        }

        private static Font CreateKoreanFont()
        {
            string[] installed = Font.GetOSInstalledFontNames();
            string[] preferred = { "Malgun Gothic", "맑은 고딕", "Apple SD Gothic Neo", "Noto Sans CJK KR", "Arial" };
            foreach (string candidate in preferred)
            {
                foreach (string name in installed)
                {
                    if (string.Equals(candidate, name, StringComparison.OrdinalIgnoreCase))
                    {
                        Font font = Font.CreateDynamicFontFromOSFont(name, 32);
                        WarmKoreanGlyphs(font);
                        Debug.Log("KOREAN_FONT_READY: " + name);
                        return font;
                    }
                }
            }
            Font fallback = Font.CreateDynamicFontFromOSFont(new[] { "Malgun Gothic", "Arial" }, 32);
            WarmKoreanGlyphs(fallback);
            Debug.LogWarning("Malgun Gothic enumeration failed; OS fallback chain is active.");
            return fallback;
        }

        private static void WarmKoreanGlyphs(Font font)
        {
            if (font == null) return;
            const string essential = "인생 이회차 리버스 시티 시민 직업 목표 현금 에너지 평판 계약 작업 제품 집 회사 뉴스 설정 윤슬";
            font.RequestCharactersInTexture(essential, 32, FontStyle.Normal);
            font.RequestCharactersInTexture(essential, 32, FontStyle.Bold);
        }
    }
}
