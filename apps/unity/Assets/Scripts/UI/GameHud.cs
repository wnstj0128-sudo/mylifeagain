using System;
using System.Collections.Generic;
using UnityEngine;

namespace SecondLife.UnityClient
{
    public readonly struct OnboardingPanelLayout
    {
        public readonly float Scale;
        public readonly float LogicalWidth;
        public readonly float LogicalHeight;
        public readonly Rect Panel;
        public readonly Rect Header;
        public readonly Rect Content;
        public readonly Rect Notice;
        public readonly Rect Actions;
        public readonly Rect Footer;

        public OnboardingPanelLayout(
            float scale,
            float logicalWidth,
            float logicalHeight,
            Rect panel,
            Rect header,
            Rect content,
            Rect notice,
            Rect actions,
            Rect footer)
        {
            Scale = scale;
            LogicalWidth = logicalWidth;
            LogicalHeight = logicalHeight;
            Panel = panel;
            Header = header;
            Content = content;
            Notice = notice;
            Actions = actions;
            Footer = footer;
        }
    }

    public sealed class GameHud : MonoBehaviour
    {
        private SecondLifeGame game;
        private Font font;
        private string nickname = "준서";
        private string dream = "자동차를 설계하고 AI 에이전트로 안전한 도시 배송을 만들며 내 회사를 운영하고 싶다.";
        private string notice = string.Empty;
        private string lastToastNotice = string.Empty;
        private string apiUrl = "http://127.0.0.1:4100";
        private string frame = "balanced";
        private string powertrain = "efficient";
        private string software = "safe";
        private string instruction = "적재량과 보행자 안전을 먼저 확인하고, 충돌 위험에는 즉시 안전 정지한다.";
        private string companyName = "준서 모빌리티";
        private bool soundEnabled = true;
        private Vector2 onboardingScroll;
        private readonly Dictionary<WindowId, Vector2> windowScroll = new Dictionary<WindowId, Vector2>();

        private GUIStyle titleStyle;
        private GUIStyle displayStyle;
        private GUIStyle subtitleStyle;
        private GUIStyle bodyStyle;
        private GUIStyle smallStyle;
        private GUIStyle tinyStyle;
        private GUIStyle panelStyle;
        private GUIStyle darkPanelStyle;
        private GUIStyle inputStyle;
        private GUIStyle primaryButton;
        private GUIStyle quietButton;
        private GUIStyle hotbarButton;
        private GUIStyle selectedButton;
        private GUIStyle statValue;
        private GUIStyle badgeStyle;
        private GUIStyle logStyle;
        private GUIStyle avatarStyle;
        private GUIStyle shadowPanelStyle;
        private GUIStyle progressTrackStyle;
        private GUIStyle energyBarStyle;
        private GUIStyle reputationBarStyle;
        private Texture2D inkTexture;
        private Texture2D panelTexture;
        private Texture2D mintTexture;
        private Texture2D dimTexture;
        private Texture2D quietHoverTexture;
        private Texture2D quietPressedTexture;
        private Texture2D accentHoverTexture;
        private Texture2D accentPressedTexture;
        private Texture2D shadowTexture;
        private Texture2D progressTrackTexture;
        private Texture2D energyTexture;
        private Texture2D reputationTexture;
        private bool stylesReady;
        private WindowId drawingWindowId = WindowId.None;

        public void Initialize(SecondLifeGame owner, Font koreanFont)
        {
            game = owner;
            font = koreanFont;
            apiUrl = game.ApiBaseUrl;
        }

        public void SetNotice(string value)
        {
            notice = value ?? string.Empty;
            if (game != null && game.State.Phase != LifePhase.Onboarding)
            {
                if (string.IsNullOrWhiteSpace(notice)) lastToastNotice = string.Empty;
                else if (!string.Equals(lastToastNotice, notice, StringComparison.Ordinal))
                {
                    lastToastNotice = notice;
                    game.ShowToast(notice);
                }
            }
        }

        private void Update()
        {
            if (game == null) return;
            game.WindowManager.Tick(Time.unscaledDeltaTime);
            if (game.State.Phase == LifePhase.Onboarding) return;
            if (Input.GetKeyDown(KeyCode.Escape))
            {
                game.CloseTopWindow();
                GUIUtility.keyboardControl = 0;
                return;
            }
            if (GUIUtility.keyboardControl != 0) return;
            if (Input.GetKeyDown(KeyCode.Alpha1)) game.TryInteract();
            if (Input.GetKeyDown(KeyCode.Alpha2)) game.OpenDrawer(WindowId.Contracts);
            if (Input.GetKeyDown(KeyCode.Alpha3)) game.OpenWindow(WindowId.Job);
            if (Input.GetKeyDown(KeyCode.Alpha4)) game.OpenWindow(WindowId.Inventory);
            if (Input.GetKeyDown(KeyCode.Alpha5)) game.OpenWindow(WindowId.Company);
            if (Input.GetKeyDown(KeyCode.Alpha6)) game.OpenWindow(WindowId.Home);
            if (Input.GetKeyDown(KeyCode.Alpha7)) game.OpenWindow(WindowId.StockMarket);
            if (Input.GetKeyDown(KeyCode.Alpha8)) game.OpenWindow(WindowId.LifeHistory);
            if (Input.GetKeyDown(KeyCode.F10)) game.OpenDrawer(WindowId.Settings);
        }

        private void OnGUI()
        {
            if (game == null) return;
            EnsureStyles();
            float scale = Mathf.Max(0.72f, Mathf.Min(Screen.width / 1280f, Screen.height / 720f));
            Matrix4x4 previous = GUI.matrix;
            GUI.matrix = Matrix4x4.TRS(Vector3.zero, Quaternion.identity, new Vector3(scale, scale, 1f));
            float width = Screen.width / scale;
            float height = Screen.height / scale;

            if (game.State.Phase == LifePhase.Onboarding) DrawOnboarding(width, height);
            else DrawWorldHud(width, height);
            GUI.matrix = previous;
        }

        public static OnboardingPanelLayout CalculateOnboardingLayout(int screenWidth, int screenHeight)
        {
            float scale = Mathf.Max(0.72f, Mathf.Min(screenWidth / 1280f, screenHeight / 720f));
            float logicalWidth = screenWidth / scale;
            float logicalHeight = screenHeight / scale;
            float top = logicalHeight < 560f ? 18f : 32f;
            float panelWidth = Mathf.Min(620f, logicalWidth * 0.49f);
            Rect panel = new Rect(logicalWidth - panelWidth - 38f, top, panelWidth, logicalHeight - top * 2f);
            Rect header = new Rect(panel.x + 24f, panel.y + 18f, panel.width - 48f, 72f);
            Rect footer = new Rect(panel.x + 24f, panel.yMax - 28f, panel.width - 48f, 20f);
            Rect actions = new Rect(panel.x + 24f, footer.y - 62f, panel.width - 48f, 54f);
            Rect notice = new Rect(panel.x + 24f, actions.y - 42f, panel.width - 48f, 36f);
            float contentY = header.yMax + 8f;
            Rect content = new Rect(panel.x + 24f, contentY, panel.width - 48f, Mathf.Max(80f, notice.y - contentY - 8f));
            return new OnboardingPanelLayout(scale, logicalWidth, logicalHeight, panel, header, content, notice, actions, footer);
        }

        private void DrawOnboarding(float width, float height)
        {
            if (game.TitleConcept != null)
                GUI.DrawTexture(new Rect(0f, 0f, width, height), game.TitleConcept, ScaleMode.ScaleAndCrop, false);
            else GUI.DrawTexture(new Rect(0f, 0f, width, height), inkTexture, ScaleMode.StretchToFill);
            GUI.DrawTexture(new Rect(0f, 0f, width, height), dimTexture, ScaleMode.StretchToFill);

            Rect brandRect = new Rect(54f, 47f, Mathf.Min(540f, width * 0.44f), height - 90f);
            GUI.BeginGroup(brandRect);
            GUI.Label(new Rect(0f, 0f, brandRect.width, 28f), "NAN 2026 · AI LIFE SIMULATION", badgeStyle);
            GUI.Label(new Rect(0f, 48f, brandRect.width, 112f), "LIFE AGAIN", displayStyle);
            GUI.Label(new Rect(0f, 136f, brandRect.width, 28f), "BUILD YOUR SECOND LIFE", badgeStyle);
            GUI.Label(new Rect(0f, 176f, brandRect.width, 70f), "또 하나의 캐릭터가 아니라,\n또 하나의 인생을 살아간다.", subtitleStyle);
            GUI.Label(new Rect(0f, brandRect.height - 95f, brandRect.width, 86f), "따뜻한 근미래 도시의 생활형 MMORPG\nAI 직업 설계 · 살아 있는 시민 · 세계에 남는 기록", smallStyle);
            GUI.EndGroup();

            OnboardingPanelLayout layout = CalculateOnboardingLayout(Screen.width, Screen.height);
            bool compactOnboarding = layout.Header.width < 430f;
            string onboardingTitle = game.State.CareerAnalyzed
                ? "당신의 두 번째 삶"
                : compactOnboarding ? "이번 생에는 누구로 살고 싶나요?" : "이번 생에서는 어떤 사람이 되고 싶나요?";
            GUI.Box(layout.Panel, GUIContent.none, darkPanelStyle);
            GUI.Label(new Rect(layout.Header.x, layout.Header.y, layout.Header.width, 34f), onboardingTitle, subtitleStyle);
            GUI.Label(new Rect(layout.Header.x, layout.Header.y + 36f, layout.Header.width, 36f), game.State.CareerAnalyzed ? "AI는 직업 이름만 제안합니다. 돈과 성능은 도시 규칙이 결정합니다." : "하고 싶은 일, 만들고 싶은 것, 운영하고 싶은 사업을 자유롭게 적어 주세요.", smallStyle);

            GUILayout.BeginArea(layout.Content);
            onboardingScroll = GUILayout.BeginScrollView(onboardingScroll, false, true);

            if (!game.State.CareerAnalyzed)
            {
                GUILayout.Label("도시에서 불릴 이름", tinyStyle);
                GUI.SetNextControlName("NicknameInput");
                nickname = GUILayout.TextField(nickname, 16, inputStyle, GUILayout.Height(42f));
                GUILayout.Space(10f);
                GUILayout.Label("원하는 삶", tinyStyle);
                GUI.SetNextControlName("DreamInput");
                dream = GUILayout.TextArea(dream, 360, inputStyle, GUILayout.Height(154f));
                GUILayout.Space(10f);
                GUILayout.Label("예: 자동차를 설계하고 안전한 자율주행 회사를 운영하고 싶다.", tinyStyle);
            }
            else
            {
                GUILayout.BeginVertical(panelStyle);
                GUILayout.Label("GENERATED CAREER · 직업 신분증", badgeStyle);
                GUILayout.Space(5f);
                GUILayout.Label(game.State.CareerTitle, subtitleStyle);
                GUILayout.Label(game.State.CareerDescription, bodyStyle);
                GUILayout.Space(10f);
                GUILayout.Label("첫 목표", tinyStyle);
                GUILayout.Label(game.State.ShortGoal, bodyStyle);
                GUILayout.Space(8f);
                GUILayout.Label("게임에서 체험할 작업", tinyStyle);
                GUILayout.Label("• " + CompactList(game.State.WorkModules), smallStyle);
                GUILayout.Space(6f);
                GUILayout.Label("장기 목표", tinyStyle);
                GUILayout.Label(game.State.LongGoal, smallStyle);
                GUILayout.Space(5f);
                GUILayout.Label("기반 직업 · " + CompactList(game.State.CareerBaseProfessions), tinyStyle);
                GUILayout.Label("생산 상품 · " + CompactList(game.State.CareerProducts), tinyStyle);
                GUILayout.Label("협력 직업 · " + CompactList(game.State.CareerCollaborators), tinyStyle);
                GUILayout.Label("창업 경로 · " + CompactList(game.State.CareerStartupPaths), tinyStyle);
                GUILayout.Space(8f);
                GUILayout.Label(game.State.CareerSource, badgeStyle);
                GUILayout.EndVertical();
                GUILayout.Space(10f);
                GUILayout.Label("AI는 급여·자산·상품 성능·시장 가격을 변경할 권한이 없습니다.", tinyStyle);
            }

            GUILayout.EndScrollView();
            GUILayout.EndArea();

            if (!string.IsNullOrWhiteSpace(notice))
                GUI.Label(layout.Notice, notice, smallStyle);

            GUILayout.BeginArea(layout.Actions);
            if (!game.State.CareerAnalyzed)
            {
                bool oldEnabled = GUI.enabled;
                GUI.enabled = !game.State.Busy;
                if (GUILayout.Button(game.State.Busy ? "AI 분석 중…" : "AI 직업 신분증 만들기", primaryButton, GUILayout.Height(50f)))
                {
                    onboardingScroll = Vector2.zero;
                    GUIUtility.keyboardControl = 0;
                    game.AnalyzeCareer(nickname, dream);
                }
                GUI.enabled = oldEnabled;
            }
            else
            {
                GUILayout.BeginHorizontal();
                if (GUILayout.Button("다시 작성", quietButton, GUILayout.Width(116f), GUILayout.Height(48f)))
                {
                    onboardingScroll = Vector2.zero;
                    game.ResetCareerAnalysis();
                }
                bool oldEnabled = GUI.enabled;
                GUI.enabled = !game.State.Busy;
                if (GUILayout.Button(game.State.Busy ? "도시 준비 중…" : "이 신분증으로 게임 입장하기", primaryButton, GUILayout.Height(48f))) game.ConfirmLifeStart();
                GUI.enabled = oldEnabled;
                GUILayout.EndHorizontal();
            }
            GUILayout.EndArea();

            GUILayout.BeginArea(layout.Footer);
            GUILayout.Label(compactOnboarding ? game.State.ApiMode + " · API 키 미저장" : game.State.ApiMode + " · API 키는 클라이언트에 저장하지 않습니다.", tinyStyle);
            GUILayout.EndArea();
        }

        private void DrawWorldHud(float width, float height)
        {
            WorldHudLayoutResult layout = WorldHudLayout.Calculate(Screen.width, Screen.height);
            ManagedWindowLayoutResult managedLayout = ManagedWindowLayout.Calculate(width, height, game.WindowManager, layout);
            DrawPlayerCard(layout.PlayerHud);
            DrawLocationPill(layout.LocationPill);

            bool mainPanelOpen = game.WindowManager.ActiveMainPanel != WindowId.None;
            bool drawerOpen = game.WindowManager.ActiveRightDrawer != WindowId.None;
            bool contextOpen = game.WindowManager.ActiveContext != WindowId.None;
            if (!mainPanelOpen)
            {
                if (!drawerOpen) DrawQuestCard(layout.QuestTracker);
                if (!contextOpen) DrawLogs(layout.CityLog);
                Rect? interaction = layout.VisibleInteractionPrompt(
                    !contextOpen && game.FindNearestCitizen() != null,
                    game.WindowManager.BlocksWorldInput);
                if (interaction.HasValue) DrawInteraction(interaction.Value);
            }
            DrawManagedWindows(width, height, managedLayout);
            DrawHotbar(layout.Hotbar);
            if (!mainPanelOpen && !drawerOpen) DrawQuickSettings(width, height);
            DrawToastQueue(managedLayout);
        }

        private void DrawLocationPill(Rect pill)
        {
            DrawPanel(pill, darkPanelStyle);
            GUI.Label(new Rect(pill.x + 14f, pill.y + 2f, pill.width - 28f, 20f), "LIFE AGAIN · 중앙광장", badgeStyle);
            string pulse = game.State.SocietyConnected
                ? game.State.SocietyTick.ToString("0000") + "일 · 실업 " + game.State.SocietyUnemploymentPercent
                    + "% · 기금 " + game.State.SocietySocialFund.ToString("N0")
                : game.State.CityTick.ToString("0000") + "일 · 사회기금 " + game.State.SocialFund.ToString("N0") + " CC";
            GUI.Label(new Rect(pill.x + 14f, pill.y + 21f, pill.width - 28f, 20f), pulse, tinyStyle);
        }

        private void DrawPlayerCard(Rect card)
        {
            DrawPanel(card, darkPanelStyle);
            Rect portrait = new Rect(card.x + 12f, card.y + 12f, 52f, 52f);
            GUI.Box(portrait, GUIContent.none, selectedButton);
            GUI.Label(portrait, PlayerInitial(), avatarStyle);
            GUI.Label(new Rect(card.x + 76f, card.y + 10f, card.width - 88f, 25f), game.State.Nickname, subtitleStyle);
            GUI.Label(new Rect(card.x + 76f, card.y + 35f, card.width - 88f, 21f), CompactHudText(game.State.CareerTitle, 19), badgeStyle);

            GUI.Label(new Rect(card.x + 76f, card.y + 58f, 80f, 16f), "생활 에너지", tinyStyle);
            DrawProgressBar(new Rect(card.x + 158f, card.y + 63f, 48f, 8f), game.State.Energy / 100f, energyBarStyle);
            GUI.Label(new Rect(card.x + 214f, card.y + 58f, 34f, 16f), "평판", tinyStyle);
            DrawProgressBar(new Rect(card.x + 250f, card.y + 63f, 54f, 8f), game.State.Reputation / 100f, reputationBarStyle);
            GUI.Label(new Rect(card.x + 76f, card.y + 80f, card.width - 88f, 24f), "보유 자금  " + game.State.Cash.ToString("N0") + " CC", statValue);
        }

        private void DrawQuestCard(Rect card)
        {
            DrawPanel(card, darkPanelStyle);
            GUI.Label(new Rect(card.x + 14f, card.y + 10f, card.width - 28f, 19f), "현재 인생 목표", badgeStyle);
            GUI.Label(new Rect(card.x + 14f, card.y + 33f, card.width - 28f, 42f), CurrentQuestTitle(), subtitleStyle);
            GUI.Label(new Rect(card.x + 14f, card.y + 76f, card.width - 28f, 38f), CurrentQuestDetail(), smallStyle);
            GUI.Label(new Rect(card.x + 14f, card.y + 116f, card.width - 28f, 16f), "J 상세 목표 · 최대 3개 추적", tinyStyle);
        }

        private void DrawLogs(Rect logRect)
        {
            DrawPanel(logRect, darkPanelStyle);
            GUI.Label(new Rect(logRect.x + 12f, logRect.y + 8f, logRect.width - 24f, 18f), "도시 기록   전체  ·  거래  ·  도시  ·  회사", badgeStyle);
            int count = game.Logs.Count;
            int first = Mathf.Max(0, count - 3);
            float y = logRect.y + 34f;
            for (int index = first; index < count; index++)
            {
                WorldLogEntry entry = game.Logs[index];
                GUIStyle tinted = new GUIStyle(logStyle) { normal = { textColor = entry.Color } };
                GUI.Label(new Rect(logRect.x + 12f, y, logRect.width - 24f, 23f), entry.Time + "  " + entry.Message, tinted);
                y += 25f;
            }
        }

        private void DrawInteraction(Rect rect)
        {
            DrawPanel(rect, darkPanelStyle);
            GUI.Label(new Rect(rect.x + 12f, rect.y + 8f, rect.width - 24f, 22f), game.InteractionHint(), smallStyle);
        }

        private void DrawHotbar(Rect bar)
        {
            string[] labels = { "상호", "계약", "직업", "가방", "회사", "주거", "거래소", "인생" };
            WindowId[] windows = { WindowId.None, WindowId.Contracts, WindowId.Job, WindowId.Inventory, WindowId.Company, WindowId.Home, WindowId.StockMarket, WindowId.LifeHistory };
            DrawPanel(bar, darkPanelStyle);
            float buttonWidth = (bar.width - 18f) / labels.Length;
            for (int index = 0; index < labels.Length; index++)
            {
                Rect buttonRect = new Rect(bar.x + 9f + index * buttonWidth, bar.y + 7f, buttonWidth - 2f, bar.height - 14f);
                WindowId id = windows[index];
                bool active = id == WindowId.None
                    ? game.WindowManager.ActiveContext != WindowId.None
                    : game.WindowManager.IsOpen(id);
                if (GUI.Button(buttonRect, (index + 1) + "  " + labels[index], active ? selectedButton : hotbarButton))
                {
                    if (id == WindowId.None) game.TryInteract();
                    else if (id == WindowId.Contracts) game.OpenDrawer(id);
                    else game.OpenWindow(id);
                    GUIUtility.keyboardControl = 0;
                }
            }
        }

        private void DrawQuickSettings(float width, float height)
        {
            Rect button = new Rect(width - 106f, height - 46f, 92f, 32f);
            if (GUI.Button(button, "F10  설정", quietButton)) game.OpenDrawer(WindowId.Settings);
        }

        private void DrawManagedWindows(float width, float height, ManagedWindowLayoutResult layout)
        {
            WindowId main = game.WindowManager.ActiveMainPanel;
            WindowId drawer = game.WindowManager.ActiveRightDrawer;
            WindowId context = game.WindowManager.ActiveContext;

            if (main != WindowId.None)
            {
                WindowMetadata mainMetadata = game.WindowManager.GetMetadata(main);
                if (mainMetadata.DimWorld) GUI.DrawTexture(new Rect(0f, 0f, width, height), dimTexture, ScaleMode.StretchToFill);
            }

            if (context != WindowId.None)
            {
                if (layout.Context.HasValue) DrawWindowPanel(context, layout.Context.Value);
            }
            if (drawer != WindowId.None && layout.Drawer.HasValue) DrawWindowPanel(drawer, layout.Drawer.Value);
            if (main != WindowId.None)
            {
                if (layout.Main.HasValue) DrawWindowPanel(main, layout.Main.Value);
            }

            WindowId top = game.WindowManager.TopWindow;
            if (top != WindowId.None && game.WindowManager.GetMetadata(top).Layer == UILayer.Modal)
            {
                GUI.DrawTexture(new Rect(0f, 0f, width, height), dimTexture, ScaleMode.StretchToFill);
                if (layout.Modal.HasValue) DrawWindowPanel(top, layout.Modal.Value);
            }
        }

        private void DrawWindowPanel(WindowId id, Rect panel)
        {
            DrawPanel(panel, panelStyle);
            if (GUI.Button(new Rect(panel.xMax - 66f, panel.y + 12f, 52f, 28f), "닫기", quietButton)) game.CloseWindow(id);
            float inset = game.WindowManager.GetMetadata(id).Layer == UILayer.Drawer ? 20f : 27f;
            GUILayout.BeginArea(new Rect(panel.x + inset, panel.y + 48f, panel.width - inset * 2f, panel.height - 66f));
            if (!windowScroll.TryGetValue(id, out Vector2 scroll)) scroll = Vector2.zero;
            scroll = GUILayout.BeginScrollView(scroll, false, false);
            WindowId previousDrawingWindow = drawingWindowId;
            drawingWindowId = id;
            switch (id)
            {
                case WindowId.Contracts: DrawContracts(); break;
                case WindowId.Workshop: DrawWorkshop(); break;
                case WindowId.Product: DrawProduct(); break;
                case WindowId.Home: DrawHome(); break;
                case WindowId.Company: DrawCompany(); break;
                case WindowId.News: DrawNews(); break;
                case WindowId.Settings: DrawSettings(); break;
                case WindowId.NpcConversation: DrawNpcConversation(); break;
                case WindowId.Job: DrawJob(); break;
                case WindowId.Inventory: DrawInventory(); break;
                case WindowId.Recruitment: DrawRecruitment(); break;
                case WindowId.Housing: DrawHome(); break;
                case WindowId.StockMarket: DrawStockMarket(); break;
                case WindowId.Ranking: DrawRanking(); break;
                case WindowId.LifeHistory: DrawLifeHistory(); break;
                default:
                    WindowMetadata metadata = game.WindowManager.GetMetadata(id);
                    OverlayHeader(metadata.Title, "이 기능은 공통 창 관리자에 등록됐으며 사회 시스템 연결 단계에서 활성화됩니다.");
                    break;
            }
            drawingWindowId = previousDrawingWindow;
            GUILayout.EndScrollView();
            windowScroll[id] = scroll;
            GUILayout.EndArea();
        }

        private void DrawToastQueue(ManagedWindowLayoutResult layout)
        {
            IReadOnlyList<ToastNotification> toasts = game.WindowManager.Toasts;
            for (int index = 0; index < toasts.Count; index++)
            {
                Rect toast = new Rect(
                    layout.ToastColumn.x,
                    layout.ToastColumn.y + index * (ManagedWindowLayout.ToastItemHeight + ManagedWindowLayout.ToastItemGap),
                    layout.ToastColumn.width,
                    ManagedWindowLayout.ToastItemHeight);
                DrawPanel(toast, darkPanelStyle);
                GUI.Label(new Rect(toast.x + 13f, toast.y + 8f, toast.width - 26f, toast.height - 14f),
                    CompactHudText(toasts[index].Message, 44), smallStyle);
            }
        }

        private void DrawNpcConversation()
        {
            NpcCitizen citizen = game.FindNearestCitizen();
            if (citizen == null && game.World != null)
            {
                foreach (NpcCitizen candidate in game.World.Citizens)
                {
                    if (candidate.Id == game.State.ContractClientId)
                    {
                        citizen = candidate;
                        break;
                    }
                }
                if (citizen == null && game.World.Citizens.Count > 0) citizen = game.World.Citizens[0];
            }

            if (citizen == null)
            {
                OverlayHeader("시민 대화", "주변에 대화할 시민이 없습니다.");
                return;
            }

            GUILayout.Label(citizen.CitizenName, subtitleStyle);
            GUILayout.Label(citizen.Profession, badgeStyle);
            GUILayout.Space(4f);
            GUILayout.Label("“" + citizen.CurrentGoal + "”", bodyStyle);
            GUILayout.FlexibleSpace();
            GUILayout.BeginHorizontal();
            if (citizen.Id == game.State.ContractClientId && game.State.Phase != LifePhase.Delivered)
            {
                if (GUILayout.Button("계약 내용 보기", primaryButton, GUILayout.Height(38f))) game.OpenDrawer(WindowId.Contracts);
            }
            if (GUILayout.Button("대화 마치기", quietButton, GUILayout.Height(38f))) game.CloseWindow(WindowId.NpcConversation);
            GUILayout.EndHorizontal();
        }

        private void DrawContracts()
        {
            OverlayHeader("계약 게시판", "시민의 실제 문제와 결과물의 도시 영향을 확인하세요.");
            GUILayout.BeginVertical(darkPanelStyle);
            GUILayout.Label("FIRST PUBLIC CONTRACT", badgeStyle);
            GUILayout.Label(game.State.ContractTitle, subtitleStyle);
            GUILayout.Label(game.State.ContractDescription, bodyStyle);
            GUILayout.Space(9f);
            GUILayout.Label("왜 중요한가 · 배송 시간이 줄면 상점의 재고 부족과 시민의 대기 시간이 감소합니다.", smallStyle);
            GUILayout.Space(9f);
            GUILayout.Label("보상 " + game.State.ContractReward.ToString("N0") + " CC   ·   사회기금/세금 " + game.State.ContractTax.ToString("N0") + " CC", statValue);
            GUILayout.Space(12f);
            if (game.State.Phase == LifePhase.City)
            {
                bool old = GUI.enabled;
                GUI.enabled = !game.State.Busy;
                if (GUILayout.Button(game.State.Busy ? "서버 승인 중…" : "첫 의뢰 수락하기", primaryButton, GUILayout.Height(48f))) game.AcceptContract();
                GUI.enabled = old;
            }
            else GUILayout.Label("✓ 계약이 원장에 등록되었습니다. 작업 화면에서 설계를 시작하세요.", bodyStyle);
            GUILayout.EndVertical();
        }

        private void DrawWorkshop()
        {
            OverlayHeader("도심 배송차 설계 스튜디오", "모든 수치를 최고로 만들 수 없습니다. 목적에 맞는 균형을 선택하세요.");
            GUILayout.Label("01 · 차체", badgeStyle);
            frame = ChoiceRow(frame, new[] { "lightweight", "balanced", "reinforced" }, new[] { "경량 · 효율↑ 안전↓", "균형 · 안정적", "강화 · 안전↑ 효율↓" });
            GUILayout.Space(9f);
            GUILayout.Label("02 · 동력", badgeStyle);
            powertrain = ChoiceRow(powertrain, new[] { "efficient", "standard", "performance" }, new[] { "고효율 · 주행거리↑", "표준 · 유지비 균형", "고출력 · 가속↑ 전비↓" });
            GUILayout.Space(9f);
            GUILayout.Label("03 · 제어 소프트웨어", badgeStyle);
            software = ChoiceRow(software, new[] { "safe", "adaptive", "aggressive" }, new[] { "안전 우선", "상황 적응", "성능 우선 · 위험↑" });
            GUILayout.Space(10f);
            GUILayout.Label("AI 운행 지침 · 서버는 허용 명령만 실행합니다", badgeStyle);
            instruction = GUILayout.TextArea(instruction, 300, inputStyle, GUILayout.Height(70f));
            GUILayout.Space(10f);
            bool old = GUI.enabled;
            GUI.enabled = !game.State.Busy && game.State.Phase == LifePhase.ContractAccepted;
            if (GUILayout.Button(game.State.Busy ? "규칙 검증 중…" : "설계 시뮬레이션 시작", primaryButton, GUILayout.Height(46f)))
                game.PreviewWork(frame, powertrain, software, instruction);
            GUI.enabled = old;

            if (game.State.PreviewReady)
            {
                GUILayout.Space(14f);
                GUILayout.BeginHorizontal();
                Metric("안전", game.State.PreviewSafety);
                Metric("효율", game.State.PreviewEfficiency);
                Metric("적재", game.State.PreviewCargo);
                Metric("고객 적합도", game.State.PreviewFit);
                GUILayout.EndHorizontal();
                GUILayout.Label("TRADE-OFF · 강화 차체는 안전과 적재량을 높이지만 전비와 생산비에 부담을 줍니다.", smallStyle);
                GUILayout.Label("제작비 " + game.State.PreviewProductionCost.ToString("N0") + " CC · 에너지 18 · 현재 현금 " + game.State.Cash.ToString("N0") + " CC", statValue);
                old = GUI.enabled;
                GUI.enabled = !game.State.Busy && game.State.Phase == LifePhase.ContractAccepted && game.State.Cash >= game.State.PreviewProductionCost;
                if (GUILayout.Button("이 설계로 RC–D01 시제품 제작", primaryButton, GUILayout.Height(46f))) game.CompleteProduct();
                GUI.enabled = old;
                if (game.State.Cash < game.State.PreviewProductionCost) GUILayout.Label("시제품 제작비가 부족합니다. 다른 설계 조합을 선택하세요.", smallStyle);
            }
        }

        private void DrawProduct()
        {
            OverlayHeader("RC–D01 제품 이력", "제작자와 기여, 테스트, 소유 이력이 도시에 영구히 남습니다.");
            GUILayout.BeginVertical(darkPanelStyle);
            GUILayout.Label("ELECTRIC URBAN DELIVERY VEHICLE", badgeStyle);
            GUILayout.Label(string.IsNullOrWhiteSpace(game.State.ProductName) ? "RC–D01 · 첫 전기 배송차" : game.State.ProductName, titleStyle);
            GUILayout.Label("제작자 " + game.State.Nickname + " · 품질 " + game.State.ProductQuality + " · 신뢰성 " + game.State.ProductReliability
                + " · 효율 " + game.State.ProductEfficiency + " · 내구성 " + game.State.ProductDurability + " · 명성 " + game.State.ProductPrestige, bodyStyle);
            GUILayout.Space(9f);
            GUILayout.Label("효용 · " + ProductUtilitySummary(), smallStyle);
            GUILayout.Label("테스트 · 안전 " + game.State.PreviewSafety + " · 효율 " + game.State.PreviewEfficiency + " · 적재 " + game.State.PreviewCargo, statValue);
            GUILayout.Space(12f);
            bool old = GUI.enabled;
            GUI.enabled = !game.State.Busy && game.State.Phase == LifePhase.ProductReady;
            if (GUILayout.Button(game.State.Phase == LifePhase.Delivered ? "납품 완료" : "고객에게 납품하고 서버 원장 정산", primaryButton, GUILayout.Height(48f))) game.DeliverProduct();
            GUI.enabled = old;
            GUILayout.EndVertical();
        }

        private string ProductUtilitySummary()
        {
            UtilityEffectDto[] effects = game.State.ProductUtilityEffects;
            if (effects == null || effects.Length == 0) return "제품 제작 후 서버 검증 효용이 표시됩니다.";
            string[] labels = new string[effects.Length];
            for (int index = 0; index < effects.Length; index++)
            {
                UtilityEffectDto effect = effects[index];
                labels[index] = effect.description + " (" + effect.value + "%)";
            }
            return string.Join(" · ", labels);
        }

        private void DrawHome()
        {
            OverlayHeader("새봄 하우스 · 생활과 작업", "집은 장식이 아니라 회복, 제작, 사업 운영을 위한 기능 공간입니다.");
            GUILayout.BeginHorizontal();
            InfoCard("침실", "회복 효율 +15%\n미접속 보호 모드");
            InfoCard("서재", "지식 작업 실수 −8%\n대형 제작 해금");
            InfoCard("차고", "차량 보관 1칸\n정비 기능 해금");
            GUILayout.EndHorizontal();
            GUILayout.Space(10f);
            GUILayout.Label("유지비가 있는 강한 공간 · 월 유지비 420 CC · 인터넷/전력 A · 상업지구 이동 2분", bodyStyle);
        }

        private void DrawJob()
        {
            OverlayHeader("직업과 노동시장", "직업은 클래스가 아니라 도시의 수요, 기술, 생산과 연결된 현재의 역할입니다.");
            GUILayout.BeginVertical(darkPanelStyle);
            GUILayout.Label("CURRENT CAREER", badgeStyle);
            GUILayout.Label(game.State.CareerTitle, titleStyle);
            GUILayout.Label(game.State.CareerDescription, bodyStyle);
            GUILayout.Space(9f);
            GUILayout.Label("주요 활동 · " + CompactList(game.State.WorkModules), smallStyle);
            GUILayout.Label("연결 직업 · " + CompactList(game.State.CareerCollaborators), smallStyle);
            GUILayout.Label("첫 목표 · " + game.State.ShortGoal, statValue);
            GUILayout.EndVertical();
            GUILayout.Space(12f);

            if (game.State.SocietyConnected)
            {
                GUILayout.Label("CITY LABOR PULSE", badgeStyle);
                GUILayout.Label("City Tick " + game.State.SocietyTick.ToString("0000") + " · 실업률 "
                    + game.State.SocietyUnemploymentPercent + "% · LIFE 최고점 "
                    + game.State.SocietyTopLifeRankScore.ToString("N0"), bodyStyle);
            }
            else GUILayout.Label("도시 서버 연결 전에는 개인 직업 설계와 데모 계약만 표시합니다.", smallStyle);

            GUILayout.Space(12f);
            if (game.State.Phase == LifePhase.City)
            {
                if (GUILayout.Button("현재 수요와 첫 계약 확인", primaryButton, GUILayout.Height(46f)))
                    game.OpenDrawer(WindowId.Contracts);
            }
            else if (game.State.Phase == LifePhase.ContractAccepted)
            {
                if (GUILayout.Button("진행 중인 설계 작업으로 이동", primaryButton, GUILayout.Height(46f)))
                    game.OpenWindow(WindowId.Workshop);
            }
            else if (game.State.Phase == LifePhase.ProductReady)
            {
                if (GUILayout.Button("완성 제품과 납품 확인", primaryButton, GUILayout.Height(46f)))
                    game.OpenWindow(WindowId.Product);
            }
        }

        private void DrawInventory()
        {
            OverlayHeader("가방과 소유 기록", "필요한 제작 자산만 보여 주며, 제품의 효용과 소유 이력은 별도 상세에서 확인합니다.");
            if (string.IsNullOrWhiteSpace(game.State.ProductName))
            {
                GUILayout.Label("아직 소유한 제작품이 없습니다. 첫 계약을 완료하면 이곳에 시제품이 등록됩니다.", bodyStyle);
                GUILayout.Space(12f);
                if (game.State.Phase == LifePhase.ContractAccepted
                    && GUILayout.Button("현재 작업 열기", primaryButton, GUILayout.Height(46f)))
                    game.OpenWindow(WindowId.Workshop);
                return;
            }

            GUILayout.BeginVertical(darkPanelStyle);
            GUILayout.Label("OWNED PRODUCT · 1", badgeStyle);
            GUILayout.Label(game.State.ProductName, subtitleStyle);
            GUILayout.Label("품질 " + game.State.ProductQuality + " · 신뢰성 " + game.State.ProductReliability
                + " · 효율 " + game.State.ProductEfficiency + " · 내구성 " + game.State.ProductDurability, statValue);
            GUILayout.Label(ProductUtilitySummary(), smallStyle);
            GUILayout.EndVertical();
            GUILayout.Space(12f);
            if (GUILayout.Button("제품 제작·소유 이력 열기", primaryButton, GUILayout.Height(46f)))
                game.OpenWindow(WindowId.Product);
        }

        private void DrawRecruitment()
        {
            OverlayHeader("채용과 조직", "채용공고, 지원, 검증, 협상은 노동시장 수요와 회사 현금흐름을 함께 확인합니다.");
            GUILayout.BeginVertical(darkPanelStyle);
            GUILayout.Label(game.State.CompanyFounded ? game.State.CompanyName : "아직 설립한 회사 없음", subtitleStyle);
            if (game.State.SocietyConnected)
                GUILayout.Label("도시 실업률 " + game.State.SocietyUnemploymentPercent
                    + "% · City Tick " + game.State.SocietyTick.ToString("0000"), statValue);
            GUILayout.Label(game.State.CompanyFounded
                ? "AI 직원은 지원자를 제안할 수 있지만 급여 지급과 채용 확정은 서버 규칙 검증을 거칩니다."
                : "회사를 설립한 뒤 채용공고를 만들 수 있습니다. NPC 회사의 구직 흐름은 City Tick에서 계속됩니다.", bodyStyle);
            GUILayout.EndVertical();
            GUILayout.Space(12f);
            if (GUILayout.Button("직업·노동시장 브리핑 보기", quietButton, GUILayout.Height(42f)))
                game.OpenWindow(WindowId.Job);
        }

        private void DrawStockMarket()
        {
            OverlayHeader("CITY EXCHANGE", "가격은 랜덤 그래프가 아니라 기업 실적, 부채, 성장, 평판과 실제 도시 사건에서 계산됩니다.");
            SocietyStockListingDto[] listings = game.State.SocietyStockListings ?? Array.Empty<SocietyStockListingDto>();
            if (!game.State.SocietyConnected || listings.Length == 0)
            {
                GUILayout.Label("도시 시뮬레이션 서버에 연결되면 검증된 기업 종목과 Tick 가격이 표시됩니다.", bodyStyle);
                return;
            }

            GUILayout.Label("CITY TICK " + game.State.SocietyTick.ToString("0000") + " · 시장 평균 "
                + game.State.SocietyExchangeIndex.ToString("N0"), badgeStyle);
            GUILayout.Space(8f);
            for (int index = 0; index < listings.Length; index++)
            {
                SocietyStockListingDto listing = listings[index];
                int delta = listing.price - listing.previousPrice;
                string direction = delta > 0 ? "▲" : delta < 0 ? "▼" : "―";
                GUILayout.BeginHorizontal(darkPanelStyle);
                GUILayout.Label(listing.symbol, subtitleStyle, GUILayout.Width(120f));
                GUILayout.Label(listing.price.ToString("N0") + " CC", statValue, GUILayout.Width(150f));
                GUILayout.Label(direction + " " + Math.Abs(delta).ToString("N0") + " · 이전 "
                    + listing.previousPrice.ToString("N0"), bodyStyle);
                GUILayout.EndHorizontal();
                GUILayout.Space(5f);
            }
            GUILayout.Space(8f);
            GUILayout.Label("현재 Unity 화면은 시세 관찰 단계입니다. 매수·매도는 보유현금과 주식 원장 API 연결 후 활성화합니다.", smallStyle);
        }

        private void DrawRanking()
        {
            OverlayHeader("LIFE RANK", "돈 하나가 아니라 경력, 신뢰, 도시 기여, 재기와 인생 업적을 함께 평가합니다.");
            SocietyRankingDto[] rankings = game.State.SocietyRankings ?? Array.Empty<SocietyRankingDto>();
            if (!game.State.SocietyConnected || rankings.Length == 0)
            {
                GUILayout.Label("첫 City Tick 이후 시민 랭킹이 표시됩니다. 플레이어 시즌 등록은 계정 영속화와 함께 연결합니다.", bodyStyle);
                return;
            }

            int count = Math.Min(6, rankings.Length);
            for (int index = 0; index < count; index++)
            {
                SocietyRankingDto entry = rankings[index];
                GUILayout.BeginHorizontal(index < 3 ? darkPanelStyle : panelStyle);
                GUILayout.Label("#" + entry.rank, subtitleStyle, GUILayout.Width(70f));
                GUILayout.Label(SocietyPersonLabel(entry.personId), bodyStyle, GUILayout.Width(180f));
                GUILayout.Label(entry.lifeRankScore.ToString("N0") + " LIFE", statValue);
                GUILayout.EndHorizontal();
                GUILayout.Space(4f);
            }
        }

        private void DrawLifeHistory()
        {
            OverlayHeader("나의 인생 기록", "레벨보다 첫 직업, 첫 계약, 첫 제품, 실패와 재기의 사건을 기억합니다.");
            LifeEventDto[] events = game.State.LifeEvents ?? Array.Empty<LifeEventDto>();
            if (events.Length == 0)
            {
                GUILayout.Label("도시에서 첫 행동을 완료하면 이곳에 인생의 사건이 기록됩니다.", bodyStyle);
            }
            else
            {
                for (int index = 0; index < events.Length; index++)
                {
                    LifeEventDto item = events[index];
                    GUILayout.BeginHorizontal();
                    GUILayout.Label((index + 1).ToString("00"), badgeStyle, GUILayout.Width(45f));
                    GUILayout.BeginVertical();
                    GUILayout.Label(item.title, subtitleStyle);
                    if (!string.IsNullOrWhiteSpace(item.description)) GUILayout.Label(item.description, smallStyle);
                    GUILayout.EndVertical();
                    GUILayout.EndHorizontal();
                    GUILayout.Space(9f);
                }
            }
            GUILayout.Space(10f);
            if (GUILayout.Button("도시 LIFE RANK 보기", quietButton, GUILayout.Height(42f)))
                game.OpenWindow(WindowId.Ranking);
        }

        private static string SocietyPersonLabel(string id)
        {
            switch (id)
            {
                case "person-haeun": return "하은 · 자동차 설계자";
                case "person-sora": return "소라 · 요리사";
                case "person-minjun": return "민준 · 정비사";
                case "person-jiho": return "지호 · 차량 SW 개발자";
                case "person-doyun": return "도윤 · 운송업자";
                case "person-yuna": return "유나 · 기자";
                default: return id ?? "시민";
            }
        }

        private void DrawCompany()
        {
            OverlayHeader("리버스 웍스 · 회사 관리", "직업을 유지하면서 창업할 수 있고, AI 직원은 제안만 하며 돈과 재고는 서버가 변경합니다.");
            if (game.State.CompanyFounded)
            {
                GUILayout.BeginVertical(darkPanelStyle);
                GUILayout.Label("BUSINESS REGISTRATION COMPLETE", badgeStyle);
                GUILayout.Label(game.State.CompanyName, titleStyle);
                GUILayout.Label("회사 현금 " + game.State.CompanyCash.ToString("N0") + " CC · 개인 현금 " + game.State.Cash.ToString("N0")
                    + " CC · 브랜드 평판 " + game.State.CompanyBrandReputation + " · 생산능력 1", statValue);
                GUILayout.Space(8f);
                GUILayout.Label("AI 직원 지침", badgeStyle);
                GUILayout.Label("고객의 예산과 사용 목적을 먼저 묻고, 안전 기준 미달 상품은 추천하지 않는다. 재고와 대금은 서버 승인을 기다린다.", bodyStyle);
                GUILayout.EndVertical();
            }
            else
            {
                GUILayout.Label(game.State.Phase == LifePhase.Delivered ? "첫 납품 기록으로 창업 자격이 열렸습니다." : "첫 제품을 납품하면 창업 등록이 열립니다.", bodyStyle);
                GUILayout.Space(10f);
                GUILayout.Label("회사 이름", tinyStyle);
                companyName = GUILayout.TextField(companyName, 24, inputStyle, GUILayout.Height(44f));
                GUILayout.Label("설립 자금 3,000 CC → 회사 현금 2,700 CC + 사회기금 등록비 300 CC · Pay-to-Win 결제 없음", smallStyle);
                bool old = GUI.enabled;
                GUI.enabled = !game.State.Busy && game.State.Phase == LifePhase.Delivered;
                if (GUILayout.Button(game.State.Busy ? "서버 등록 중…" : "회사 설립 확정", primaryButton, GUILayout.Height(48f))) game.CreateCompany(companyName);
                GUI.enabled = old;
            }
            GUILayout.Space(12f);
            if (GUILayout.Button("채용과 조직 보기", quietButton, GUILayout.Height(42f)))
                game.OpenWindow(WindowId.Recruitment);
        }

        private void DrawNews()
        {
            OverlayHeader("LIFE AGAIN CITY JOURNAL", "실제 게임 로그와 원장만 근거로 뉴스를 작성합니다.");
            if (game.State.SocietyConnected)
            {
                GUILayout.Label("CITY TICK · 실업 " + game.State.SocietyUnemploymentPercent + "%  /  평균 월세 "
                    + game.State.SocietyAverageRent.ToString("N0") + " CC  /  CITY EXCHANGE "
                    + game.State.SocietyExchangeIndex.ToString("N0") + "  /  TOP LIFE "
                    + game.State.SocietyTopLifeRankScore.ToString("N0"), badgeStyle);
                if (!string.IsNullOrWhiteSpace(game.State.SocietyHeadline))
                    GUILayout.Label(game.State.SocietyHeadline + " · " + game.State.SocietyNewsBody, smallStyle);
                GUILayout.Space(10f);
            }
            GUILayout.BeginVertical(darkPanelStyle);
            GUILayout.Label("PLAYER · CITY ECONOMY", badgeStyle);
            GUILayout.Label(game.State.CityHeadline, titleStyle);
            GUILayout.Label(string.IsNullOrWhiteSpace(game.State.CityNewsBody)
                ? "첫 시민 의뢰가 등록됐습니다. 결과물이 완성되면 실제 수치와 원장 근거가 이 지면에 기록됩니다."
                : game.State.CityNewsBody, bodyStyle);
            GUILayout.EndVertical();
            GUILayout.Space(10f);
            GUILayout.Label("나의 두 번째 인생", subtitleStyle);
            LifeEventDto[] events = game.State.LifeEvents;
            if (events == null || events.Length == 0)
            {
                GUILayout.Label("첫 기록이 만들어지면 이곳에 표시됩니다.", bodyStyle);
            }
            else
            {
                for (int index = 0; index < events.Length; index++)
                {
                    LifeEventDto item = events[index];
                    GUILayout.Label((index + 1).ToString("00") + "  " + item.title, bodyStyle);
                    if (!string.IsNullOrWhiteSpace(item.description)) GUILayout.Label("      " + item.description, smallStyle);
                }
            }
        }

        private void DrawSettings()
        {
            OverlayHeader("설정 · AI 사용 정보", "API가 없어도 동일한 첫 15분 루프가 결정론적 Mock으로 계속됩니다.");
            GUILayout.BeginVertical(darkPanelStyle);
            GUILayout.Label("사운드", badgeStyle);
            GUILayout.Label(soundEnabled ? "ON · 도시 사운드 활성" : "OFF · 전체 음소거", bodyStyle);
            GUILayout.Space(6f);
            if (GUILayout.Button(soundEnabled ? "사운드 끄기" : "사운드 켜기", soundEnabled ? selectedButton : quietButton, GUILayout.Height(40f)))
            {
                soundEnabled = !soundEnabled;
                AudioListener.volume = soundEnabled ? 1f : 0f;
                game.AddLog(soundEnabled ? "사운드가 켜졌습니다." : "사운드가 꺼졌습니다.", soundEnabled ? ProceduralPixelArt.Mint : ProceduralPixelArt.Cream);
            }
            GUILayout.EndVertical();
            GUILayout.Space(12f);
            GUILayout.Label("Unity API v1 주소", tinyStyle);
            apiUrl = GUILayout.TextField(apiUrl, 180, inputStyle, GUILayout.Height(42f));
            bool old = GUI.enabled;
            GUI.enabled = !game.State.Busy;
            if (GUILayout.Button("연결 상태 다시 확인", primaryButton, GUILayout.Height(44f))) game.SetApiBaseUrl(apiUrl);
            GUI.enabled = old;
            GUILayout.Space(12f);
            GUILayout.Label("입력", badgeStyle);
            GUILayout.Label("WASD / 방향키 이동 · E 상호작용 · 1–8 화면 · ESC 닫기", bodyStyle);
            GUILayout.Space(8f);
            GUILayout.Label("AI 경계", badgeStyle);
            GUILayout.Label("Career Interpreter와 뉴스/시민 서사는 AI가 제안합니다. 돈·재고·상품 성능·사회기금은 서버 규칙 엔진만 변경합니다.", bodyStyle);
            GUILayout.Space(8f);
            GUILayout.Label("아트 출처", badgeStyle);
            GUILayout.Label("상호작용 월드: 프로젝트 코드로 생성한 독창적 픽셀 도형. 타이틀 콘셉트: OpenAI ImageGen 생성 원본(2026-07-29), 게임 내 타이틀 용도.", bodyStyle);
            if (!string.IsNullOrWhiteSpace(notice)) GUILayout.Label(notice, smallStyle);
        }

        private string ChoiceRow(string current, string[] values, string[] labels)
        {
            GUILayout.BeginHorizontal();
            for (int index = 0; index < values.Length; index++)
            {
                if (GUILayout.Button(labels[index], current == values[index] ? selectedButton : quietButton, GUILayout.Height(44f)))
                    current = values[index];
            }
            GUILayout.EndHorizontal();
            return current;
        }

        private void Metric(string label, int value)
        {
            GUILayout.BeginVertical(darkPanelStyle, GUILayout.MinWidth(130f));
            GUILayout.Label(label, tinyStyle);
            GUILayout.Label(value.ToString(), statValue);
            GUILayout.EndVertical();
        }

        private void InfoCard(string title, string description)
        {
            GUILayout.BeginVertical(darkPanelStyle, GUILayout.MinWidth(190f), GUILayout.Height(115f));
            GUILayout.Label(title, subtitleStyle);
            GUILayout.Label(description, bodyStyle);
            GUILayout.EndVertical();
        }

        private void OverlayHeader(string title, string description)
        {
            bool compact = drawingWindowId != WindowId.None
                && game.WindowManager.GetMetadata(drawingWindowId).Layer != UILayer.Window;
            GUILayout.Label(title, compact ? subtitleStyle : titleStyle);
            GUILayout.Label(description, compact ? smallStyle : bodyStyle);
            GUILayout.Space(compact ? 9f : 13f);
        }

        private string CurrentQuestTitle()
        {
            switch (game.State.Phase)
            {
                case LifePhase.City: return game.State.ContractTitle;
                case LifePhase.ContractAccepted: return "RC–D01 설계와 안전 검증";
                case LifePhase.ProductReady: return "첫 제품을 고객에게 납품";
                case LifePhase.Delivered: return game.State.CompanyFounded ? game.State.CompanyName + " 성장" : "내 이름의 회사 설립";
                default: return game.State.ShortGoal;
            }
        }

        private string CurrentQuestDetail()
        {
            if (!string.IsNullOrWhiteSpace(game.State.CurrentGoal)) return game.State.CurrentGoal;
            switch (game.State.Phase)
            {
                case LifePhase.City: return "퀘스트 표식이 있는 시민을 만나거나 계약 화면을 여세요.";
                case LifePhase.ContractAccepted: return "3번 작업 화면에서 성능 트레이드오프를 선택하세요.";
                case LifePhase.ProductReady: return "4번 제품 이력을 확인하고 서버 원장으로 정산하세요.";
                case LifePhase.Delivered: return game.State.CompanyFounded ? "도시에 남은 제품과 관계를 확장하세요." : "6번 회사 화면에서 첫 창업을 등록하세요.";
                default: return game.State.ShortGoal;
            }
        }

        private static string CompactList(string[] values)
        {
            if (values == null || values.Length == 0) return "도시 데이터 연결 대기";
            string[] labels = new string[values.Length];
            for (int index = 0; index < values.Length; index++) labels[index] = CareerDataLabel(values[index]);
            return string.Join(" · ", labels);
        }

        private static string CareerDataLabel(string id)
        {
            switch (id)
            {
                case "knowledge_diagnosis": return "지식·진단";
                case "design": return "설계";
                case "craft_assembly": return "제작·조립";
                case "coding_automation": return "코딩·자동화";
                case "operations": return "운영";
                case "logistics_routing": return "물류·경로";
                case "negotiation_trade": return "협상·거래";
                case "creative_prompting": return "창작·프롬프트";
                case "research_experiment": return "연구·실험";
                case "management_decision": return "경영·의사결정";
                case "vehicle_blueprint": return "차량 설계도";
                case "electric_delivery_vehicle": return "전기 배송 차량";
                case "vehicle_control_system": return "차량 제어 시스템";
                case "vehicle_manufacturer": return "자동차 제조업자";
                case "vehicle_software_developer": return "차량 소프트웨어 개발자";
                case "vehicle_designer": return "자동차 설계자";
                case "software_developer": return "소프트웨어 개발자";
                case "data_analyst": return "데이터 분석가";
                case "accountant": return "회계사";
                case "insurance_planner": return "보험 설계사";
                case "security_expert": return "보안 전문가";
                case "transporter": return "운송업자";
                case "mobility_studio": return "모빌리티 설계 스튜디오";
                case "mobility_software_company": return "모빌리티 소프트웨어 회사";
                case "vehicle_factory": return "자동차 제조사";
                default: return id.Replace('_', ' ');
            }
        }

        private string PlayerInitial()
        {
            string value = string.IsNullOrWhiteSpace(game.State.Nickname) ? "L" : game.State.Nickname.Trim();
            return value.Substring(0, 1);
        }

        private static string CompactHudText(string value, int maximumCharacters)
        {
            string clean = (value ?? string.Empty).Trim();
            if (clean.Length <= maximumCharacters) return clean;
            return clean.Substring(0, Mathf.Max(1, maximumCharacters - 1)).TrimEnd() + "…";
        }

        private void DrawPanel(Rect rect, GUIStyle style)
        {
            GUI.Box(new Rect(rect.x + 3f, rect.y + 5f, rect.width, rect.height), GUIContent.none, shadowPanelStyle);
            GUI.Box(rect, GUIContent.none, style);
        }

        private void DrawProgressBar(Rect rect, float normalized, GUIStyle fillStyle)
        {
            GUI.Box(rect, GUIContent.none, progressTrackStyle);
            float width = Mathf.Max(0f, rect.width * Mathf.Clamp01(normalized));
            if (width > 1f) GUI.Box(new Rect(rect.x, rect.y, width, rect.height), GUIContent.none, fillStyle);
        }

        private void EnsureStyles()
        {
            if (stylesReady) return;

            Color32 outline = new Color32(92, 104, 105, 150);
            inkTexture = RoundedTexture(new Color32(24, 28, 30, 235), outline, 11);
            panelTexture = RoundedTexture(new Color32(37, 42, 44, 246), new Color32(113, 124, 123, 172), 12);
            quietHoverTexture = RoundedTexture(new Color32(52, 59, 60, 250), new Color32(132, 145, 143, 190), 10);
            quietPressedTexture = RoundedTexture(new Color32(30, 35, 37, 255), new Color32(154, 165, 162, 205), 10);
            mintTexture = RoundedTexture(new Color32(87, 166, 148, 255), new Color32(142, 209, 188, 235), 10);
            accentHoverTexture = RoundedTexture(new Color32(105, 184, 163, 255), new Color32(175, 226, 208, 245), 10);
            accentPressedTexture = RoundedTexture(new Color32(69, 139, 126, 255), new Color32(128, 193, 174, 235), 10);
            shadowTexture = RoundedTexture(new Color32(0, 0, 0, 116), new Color32(0, 0, 0, 0), 12);
            progressTrackTexture = RoundedTexture(new Color32(9, 12, 13, 220), new Color32(77, 86, 87, 180), 6);
            energyTexture = RoundedTexture(new Color32(91, 164, 132, 255), new Color32(91, 164, 132, 255), 6);
            reputationTexture = RoundedTexture(new Color32(207, 157, 86, 255), new Color32(207, 157, 86, 255), 6);
            dimTexture = SolidTexture(new Color32(7, 9, 10, 132));

            GUI.skin.font = font;
            displayStyle = Style(38, FontStyle.Bold, new Color32(244, 242, 234, 255));
            displayStyle.wordWrap = true;
            titleStyle = Style(29, FontStyle.Bold, new Color32(244, 242, 234, 255));
            titleStyle.wordWrap = true;
            subtitleStyle = Style(22, FontStyle.Bold, new Color32(239, 237, 229, 255));
            subtitleStyle.wordWrap = true;
            bodyStyle = Style(16, FontStyle.Normal, new Color32(220, 221, 215, 255));
            bodyStyle.wordWrap = true;
            bodyStyle.richText = true;
            smallStyle = Style(14, FontStyle.Normal, new Color32(190, 198, 194, 255));
            smallStyle.wordWrap = true;
            tinyStyle = Style(12, FontStyle.Normal, new Color32(157, 169, 166, 255));
            tinyStyle.wordWrap = true;
            badgeStyle = Style(13, FontStyle.Bold, new Color32(128, 201, 181, 255));
            badgeStyle.wordWrap = true;
            statValue = Style(19, FontStyle.Bold, new Color32(231, 188, 115, 255));
            avatarStyle = Style(22, FontStyle.Bold, new Color32(18, 40, 37, 255));
            avatarStyle.alignment = TextAnchor.MiddleCenter;

            panelStyle = RoundedStyle(panelTexture, 12, new RectOffset(18, 18, 18, 18));
            darkPanelStyle = RoundedStyle(inkTexture, 11, new RectOffset(14, 14, 14, 14));
            shadowPanelStyle = RoundedStyle(shadowTexture, 12, new RectOffset(0, 0, 0, 0));
            progressTrackStyle = RoundedStyle(progressTrackTexture, 6, new RectOffset(0, 0, 0, 0));
            energyBarStyle = RoundedStyle(energyTexture, 6, new RectOffset(0, 0, 0, 0));
            reputationBarStyle = RoundedStyle(reputationTexture, 6, new RectOffset(0, 0, 0, 0));

            inputStyle = new GUIStyle(GUI.skin.textArea)
            {
                font = font,
                fontSize = 16,
                wordWrap = true,
                padding = new RectOffset(13, 13, 11, 11),
                border = new RectOffset(11, 11, 11, 11),
                normal = { background = inkTexture, textColor = new Color32(235, 234, 228, 255) },
                focused = { background = quietHoverTexture, textColor = Color.white }
            };
            primaryButton = ButtonStyle(mintTexture, accentHoverTexture, accentPressedTexture, new Color32(16, 42, 38, 255), 15);
            quietButton = ButtonStyle(inkTexture, quietHoverTexture, quietPressedTexture, new Color32(218, 220, 214, 255), 14);
            hotbarButton = ButtonStyle(inkTexture, quietHoverTexture, quietPressedTexture, new Color32(188, 196, 192, 255), 12);
            selectedButton = ButtonStyle(mintTexture, accentHoverTexture, accentPressedTexture, new Color32(16, 42, 38, 255), 12);
            logStyle = Style(12, FontStyle.Normal, new Color32(195, 205, 200, 255));
            logStyle.clipping = TextClipping.Clip;
            stylesReady = true;
        }

        private GUIStyle Style(int size, FontStyle fontStyle, Color color)
        {
            return new GUIStyle(GUI.skin.label)
            {
                font = font,
                fontSize = size,
                fontStyle = fontStyle,
                normal = { textColor = color },
                richText = true
            };
        }

        private GUIStyle RoundedStyle(Texture2D background, int border, RectOffset padding)
        {
            return new GUIStyle(GUI.skin.box)
            {
                normal = { background = background },
                border = new RectOffset(border, border, border, border),
                padding = padding
            };
        }

        private GUIStyle ButtonStyle(Texture2D background, Texture2D hover, Texture2D pressed, Color color, int size)
        {
            GUIStyle style = new GUIStyle(GUI.skin.button)
            {
                font = font,
                fontSize = size,
                fontStyle = FontStyle.Bold,
                alignment = TextAnchor.MiddleCenter,
                wordWrap = true,
                padding = new RectOffset(8, 8, 7, 7),
                border = new RectOffset(10, 10, 10, 10)
            };
            style.normal.background = background;
            style.normal.textColor = color;
            style.hover.background = hover;
            style.hover.textColor = Color.white;
            style.active.background = pressed;
            style.active.textColor = Color.white;
            style.focused.background = hover;
            style.focused.textColor = Color.white;
            style.onNormal.background = accentPressedTexture;
            style.onNormal.textColor = color;
            style.onHover.background = accentHoverTexture;
            style.onHover.textColor = Color.white;
            style.onActive.background = accentPressedTexture;
            style.onActive.textColor = Color.white;
            return style;
        }

        private static Texture2D RoundedTexture(Color32 fill, Color32 border, int radius)
        {
            const int size = 48;
            Texture2D texture = new Texture2D(size, size, TextureFormat.RGBA32, false)
            {
                filterMode = FilterMode.Bilinear,
                wrapMode = TextureWrapMode.Clamp
            };
            Color32 transparent = new Color32(0, 0, 0, 0);
            int innerRadius = Mathf.Max(1, radius - 1);
            for (int y = 0; y < size; y++)
            {
                for (int x = 0; x < size; x++)
                {
                    float px = x + 0.5f;
                    float py = y + 0.5f;
                    bool inside = InsideRoundedRect(px, py, size, size, radius);
                    bool insideInner = InsideRoundedRect(px - 1f, py - 1f, size - 2f, size - 2f, innerRadius);
                    texture.SetPixel(x, y, insideInner ? fill : inside ? border : transparent);
                }
            }
            texture.Apply(false, true);
            return texture;
        }

        private static bool InsideRoundedRect(float x, float y, float width, float height, float radius)
        {
            if (width <= 0f || height <= 0f) return false;
            float clampedRadius = Mathf.Min(radius, Mathf.Min(width, height) * 0.5f);
            float nearestX = Mathf.Clamp(x, clampedRadius, width - clampedRadius);
            float nearestY = Mathf.Clamp(y, clampedRadius, height - clampedRadius);
            float dx = x - nearestX;
            float dy = y - nearestY;
            return dx * dx + dy * dy <= clampedRadius * clampedRadius;
        }

        private static Texture2D SolidTexture(Color32 color)
        {
            Texture2D texture = new Texture2D(1, 1, TextureFormat.RGBA32, false)
            {
                filterMode = FilterMode.Point,
                wrapMode = TextureWrapMode.Clamp
            };
            texture.SetPixel(0, 0, color);
            texture.Apply(false, true);
            return texture;
        }
    }
}
