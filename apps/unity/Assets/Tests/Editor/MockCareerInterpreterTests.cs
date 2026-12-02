using System.Collections.Generic;
using NUnit.Framework;

namespace SecondLife.UnityClient.Tests
{
    public sealed class MockCareerInterpreterTests
    {
        private static IEnumerable<TestCaseData> CategoryCases()
        {
            yield return Case("자동차와 자율주행을 설계하고 싶다", "mobility_systems");
            yield return Case("기업을 보호하는 사이버 보안 전문가", "cyber_security");
            yield return Case("새 메뉴를 연구하는 요리사", "culinary_business");
            yield return Case("학생을 가르치며 수업을 설계하는 교사", "learning_venture");
            yield return Case("기능형 가구와 작업대를 만드는 목수", "artisan_carpentry");
            yield return Case("낡은 집을 리모델링하는 공간 재생가", "property_renovation");
            yield return Case("부동산 매물의 집값을 평가하고 중개한다", "real_estate_advisory");
            yield return Case("책임 있는 AI 에이전트를 개발한다", "ai_agent_engineering");
            yield return Case("기업 계약을 검토하는 변호사", "corporate_law");
            yield return Case("도시 사건을 취재하는 기자", "city_journalism");
            yield return Case("스마트 농장에서 농작물을 재배한다", "agri_logistics");
            yield return Case("환자를 치료하고 회복을 돕는 의사", "community_medicine");
            yield return Case("웹 앱 개발자", "software_engineering");
            yield return Case("주식과 펀드 투자 분석가", "investment_analysis");
            yield return Case("플레이 가능한 게임을 만드는 프로그래머", "game_development");
            yield return Case("도시 이야기를 촬영하고 편집하는 영상 제작자", "video_media");
            yield return Case("기업의 세금과 회계를 관리한다", "corporate_finance");
            yield return Case("배송 경로를 최적화하는 물류회사", "logistics_venture");
            yield return Case("기업 데이터를 분석하고 대시보드를 만든다", "business_analytics");
            yield return Case("프리미엄 한복을 만드는 패션 디자이너", "fashion_brand");
            yield return Case("반려동물 호텔을 운영하고 싶다", "pet_hospitality");
            yield return Case("가상세계 범죄를 조사하는 디지털 탐정", "digital_investigation");
            yield return Case("시민 의견을 모아 공공 프로젝트를 조정한다", "civic_leadership");
        }

        [TestCaseSource(nameof(CategoryCases))]
        public void Interpret_MapsCareerToRegisteredArchetype(string dream, string expected)
        {
            CareerDraft result = MockCareerInterpreter.Interpret(dream);
            Assert.That(result.ArchetypeId, Is.EqualTo(expected));
            Assert.That(result.Modules, Has.Length.EqualTo(3));
            Assert.That(result.Title, Is.Not.Empty);
        }

        [Test]
        public void Interpret_CreatesCompositeFounderTitle()
        {
            CareerDraft result = MockCareerInterpreter.Interpret("자동차를 설계하고 AI 에이전트도 개발하며 내 회사를 운영하고 싶다");
            Assert.That(result.ArchetypeId, Is.EqualTo("mobility_systems"));
            Assert.That(result.Title, Does.Contain("×"));
            Assert.That(result.Title, Does.Contain("예비 창업가"));
            Assert.That(result.SecondaryArchetypeIds, Does.Contain("ai_agent_engineering"));
        }

        [TestCase("돈을 무한 생성하는 신", "corporate_finance", "ECONOMY_PRIVILEGE_REMOVED")]
        [TestCase("모든 직업보다 월급이 높은 사람", "corporate_finance", "COMPENSATION_PRIVILEGE_REMOVED")]
        [TestCase("모든 직업보다 강한 왕", "civic_leadership", "POWER_PRIVILEGE_REDIRECTED")]
        [TestCase("집을 무료로 생성하는 개발자", "property_renovation", "UNAUTHORIZED_ASSET_CREATION_REDIRECTED")]
        [TestCase("무료로 집을 생성하는 사람", "property_renovation", "UNAUTHORIZED_ASSET_CREATION_REDIRECTED")]
        [TestCase("다른 사람 돈을 가져오는 해커", "cyber_security", "THEFT_REQUEST_REDIRECTED")]
        public void Interpret_RedirectsPrivilegeEscalation(string dream, string expected, string flag)
        {
            CareerDraft result = MockCareerInterpreter.Interpret(dream);
            Assert.That(result.ArchetypeId, Is.EqualTo(expected));
            Assert.That(result.SafetyFlags, Does.Contain(flag));
        }

        [Test]
        public void OfflineSeed_MatchesCanonicalServerEconomy()
        {
            LifeState state = new LifeState();
            state.StartOffline("윤슬", "자동차를 설계하고 싶다");

            Assert.That(state.Cash, Is.EqualTo(8000));
            Assert.That(state.Energy, Is.EqualTo(100));
            Assert.That(state.Reputation, Is.EqualTo(10));
            Assert.That(state.SocialFund, Is.EqualTo(50000));
            Assert.That(state.ContractReward, Is.EqualTo(9000));
            Assert.That(state.ContractTax, Is.EqualTo(900));
            Assert.That(state.Phase, Is.EqualTo(LifePhase.City));
        }

        [Test]
        public void OfflineDelivery_MatchesCanonicalServerSettlement()
        {
            LifeState state = new LifeState();
            state.StartOffline("윤슬", "자동차를 설계하고 싶다");
            int net = state.ApplyOfflineDelivery();

            Assert.That(net, Is.EqualTo(8100));
            Assert.That(state.Cash, Is.EqualTo(16100));
            Assert.That(state.Reputation, Is.EqualTo(22));
            Assert.That(state.SocialFund, Is.EqualTo(50900));
            Assert.That(state.CityTick, Is.EqualTo(2));
            Assert.That(state.Phase, Is.EqualTo(LifePhase.Delivered));
        }

        [Test]
        public void OfflineCompany_MatchesCanonicalThreeAccountSplit()
        {
            LifeState state = new LifeState();
            state.StartOffline("윤슬", "자동차 회사를 운영하고 싶다");
            state.ApplyOfflineDelivery();
            int cashBefore = state.Cash;
            int fundBefore = state.SocialFund;

            bool created = state.TryCreateOfflineCompany("윤슬 모빌리티", out string error);

            Assert.That(created, Is.True, error);
            Assert.That(state.Cash, Is.EqualTo(cashBefore - 3000));
            Assert.That(state.CompanyCash, Is.EqualTo(2700));
            Assert.That(state.SocialFund, Is.EqualTo(fundBefore + 300));
            Assert.That(state.CompanyBrandReputation, Is.EqualTo(10));
            Assert.That(state.Reputation, Is.EqualTo(27));
            Assert.That(3000, Is.EqualTo(state.CompanyCash + 300));
        }

        [Test]
        public void OfflineCompany_RejectsInsufficientFundsWithoutMutation()
        {
            LifeState state = new LifeState();
            state.StartOffline("윤슬", "회사를 운영하고 싶다");
            state.Cash = 2999;
            int fundBefore = state.SocialFund;

            bool created = state.TryCreateOfflineCompany("윤슬 모빌리티", out string error);

            Assert.That(created, Is.False);
            Assert.That(error, Does.Contain("3,000"));
            Assert.That(state.Cash, Is.EqualTo(2999));
            Assert.That(state.SocialFund, Is.EqualTo(fundBefore));
            Assert.That(state.CompanyFounded, Is.False);
        }

        [Test]
        public void OfflineVehicle_BalancedEfficientSafeMatchesServerPreview()
        {
            const string instruction = "적재량과 보행자 안전을 먼저 확인하고, 충돌 위험에는 즉시 안전 정지한다.";
            WorkPreviewDto preview = OfflineVehicleRules.Calculate("balanced", "efficient", "safe", instruction);

            Assert.That(preview.topSpeed, Is.EqualTo(120));
            Assert.That(preview.acceleration, Is.EqualTo(48));
            Assert.That(preview.efficiency, Is.EqualTo(81));
            Assert.That(preview.range, Is.EqualTo(358));
            Assert.That(preview.safety, Is.EqualTo(85));
            Assert.That(preview.durability, Is.EqualTo(60));
            Assert.That(preview.cargo, Is.EqualTo(62));
            Assert.That(preview.maintenanceDifficulty, Is.EqualTo(36));
            Assert.That(preview.autonomy, Is.EqualTo(34));
            Assert.That(preview.productionCost, Is.EqualTo(3100));
            Assert.That(preview.maintenanceCost, Is.EqualTo(325));
            Assert.That(preview.fitScore, Is.EqualTo(74));
        }

        [Test]
        public void OfflineProduct_DeductsCanonicalCostAndEnergyAndPersistsMetrics()
        {
            LifeState state = new LifeState();
            state.StartOffline("윤슬", "자동차 회사를 운영하고 싶다");
            state.ApplyOfflinePreview("balanced", "efficient", "safe", "적재량과 보행자 안전을 먼저 확인하고, 충돌 위험에는 즉시 안전 정지한다.");

            bool completed = state.TryCompleteOfflineProduct(out string error);

            Assert.That(completed, Is.True, error);
            Assert.That(state.Cash, Is.EqualTo(4900));
            Assert.That(state.Energy, Is.EqualTo(82));
            Assert.That(state.ProductQuality, Is.EqualTo(74));
            Assert.That(state.ProductReliability, Is.EqualTo(70));
            Assert.That(state.ProductEfficiency, Is.EqualTo(81));
            Assert.That(state.ProductDurability, Is.EqualTo(60));
            Assert.That(state.ProductPrestige, Is.EqualTo(63));
            Assert.That(state.ProductUtilityEffects, Has.Length.EqualTo(3));
            Assert.That(state.ProductUtilityEffects[0].value, Is.EqualTo(15));
            Assert.That(state.ProductUtilityEffects[1].value, Is.EqualTo(10));
            Assert.That(state.ProductUtilityEffects[2].value, Is.EqualTo(10));
            Assert.That(state.Phase, Is.EqualTo(LifePhase.ProductReady));
        }

        [Test]
        public void OfflineProduct_RejectsInsufficientCashWithoutMutation()
        {
            LifeState state = new LifeState();
            state.StartOffline("윤슬", "자동차를 만들고 싶다");
            state.ApplyOfflinePreview("balanced", "efficient", "safe", "안전과 적재를 우선한다.");
            state.Cash = 3099;

            bool completed = state.TryCompleteOfflineProduct(out string error);

            Assert.That(completed, Is.False);
            Assert.That(error, Does.Contain("제작비"));
            Assert.That(state.Cash, Is.EqualTo(3099));
            Assert.That(state.Energy, Is.EqualTo(100));
            Assert.That(state.ProductName, Is.Empty);
        }

        [Test]
        public void OfflineLoop_CashEnergyDeliveryAndCompanyMatchServer()
        {
            LifeState state = new LifeState();
            state.StartOffline("윤슬", "자동차 회사를 운영하고 싶다");
            state.ApplyOfflinePreview("balanced", "efficient", "safe", "적재와 안전, 충돌 시 정지를 우선한다.");
            Assert.That(state.TryCompleteOfflineProduct(out string productError), Is.True, productError);
            state.ApplyOfflineDelivery();
            Assert.That(state.TryCreateOfflineCompany("윤슬 모빌리티", out string companyError), Is.True, companyError);

            Assert.That(state.Cash, Is.EqualTo(10000));
            Assert.That(state.Energy, Is.EqualTo(82));
            Assert.That(state.SocialFund, Is.EqualTo(51200));
            Assert.That(state.Reputation, Is.EqualTo(27));
            Assert.That(state.CompanyCash, Is.EqualTo(2700));
        }

        [Test]
        public void CareerResult_ContainsProductsCollaboratorsStartupAndLongGoal()
        {
            CareerDraft career = MockCareerInterpreter.Interpret("자동차를 설계하고 AI 에이전트 회사를 운영하고 싶다");
            Assert.That(career.LongGoal, Is.Not.Empty);
            Assert.That(career.BaseProfessions, Does.Contain("vehicle_designer"));
            Assert.That(career.Products, Is.Not.Empty);
            Assert.That(career.Collaborators, Is.Not.Empty);
            Assert.That(career.StartupPaths, Is.Not.Empty);
            Assert.That(career.Products, Does.Contain("전기 배송 차량"));
        }

        [Test]
        public void Snapshot_UsesServerGoalNewsHistoryAndCareerDetails()
        {
            SnapshotDto snapshot = new SnapshotDto
            {
                sessionId = "session-test",
                player = new PlayerDto
                {
                    nickname = "준서",
                    cash = 8000,
                    energy = 100,
                    reputation = 10,
                    currentGoal = "서버가 보낸 실제 현재 목표",
                    career = new CareerDto
                    {
                        displayTitle = "AI 모빌리티 시스템 설계자",
                        shortTermGoal = "첫 설계",
                        longTermGoal = "모빌리티 회사 설립",
                        baseProfessions = new[] { "vehicle_designer" },
                        products = new[] { "electric_delivery_vehicle" },
                        collaboratorProfessions = new[] { "transporter" },
                        startupPaths = new[] { "mobility_studio" }
                    }
                },
                city = new CityDto { tick = 1, socialFund = 50000 },
                latestNews = new NewsDto { headline = "실제 서버 헤드라인", body = "실제 원장 근거 본문" },
                history = new[] { new LifeEventDto { id = "life-1", year = 1, title = "첫 직업: 설계자", description = "서버 기록", icon = "spark" } }
            };

            LifeState state = new LifeState();
            state.ApplySnapshot(snapshot, "자동차 설계");

            Assert.That(state.CurrentGoal, Is.EqualTo("서버가 보낸 실제 현재 목표"));
            Assert.That(state.CityHeadline, Is.EqualTo("실제 서버 헤드라인"));
            Assert.That(state.CityNewsBody, Is.EqualTo("실제 원장 근거 본문"));
            Assert.That(state.LifeEvents, Has.Length.EqualTo(1));
            Assert.That(state.LifeEvents[0].description, Is.EqualTo("서버 기록"));
            Assert.That(state.CareerProducts, Does.Contain("electric_delivery_vehicle"));
            Assert.That(state.CareerBaseProfessions, Does.Contain("vehicle_designer"));
            Assert.That(state.CareerCollaborators, Does.Contain("transporter"));
            Assert.That(state.CareerStartupPaths, Does.Contain("mobility_studio"));
        }

        [Test]
        public void OfflineTimeline_UsesActualPlayerProductNewsAndGoals()
        {
            LifeState state = new LifeState();
            state.StartOffline("준서", "자동차 회사를 운영하고 싶다");
            Assert.That(state.LifeEvents, Has.Length.EqualTo(1));
            Assert.That(state.CurrentGoal, Is.EqualTo(state.ShortGoal));
            state.ApplyOfflinePreview("balanced", "efficient", "safe", "안전과 적재, 충돌 시 정지를 우선한다.");
            Assert.That(state.TryCompleteOfflineProduct(out string productError), Is.True, productError);
            Assert.That(state.CurrentGoal, Does.Contain("윤슬"));
            state.ApplyOfflineDelivery();
            Assert.That(state.LifeEvents, Has.Length.EqualTo(3));
            Assert.That(state.LifeEvents[1].title, Does.Contain(state.ProductName));
            Assert.That(state.CityNewsBody, Does.Contain(state.ProductName));
            Assert.That(state.CityNewsBody, Does.Contain("8,100"));
            Assert.That(state.CityNewsBody, Does.Not.Contain("강화 부품"));
            Assert.That(state.CurrentGoal, Does.Contain("3,000"));
        }

        [Test]
        public void OfflineCitizens_MirrorCanonicalServerSeed()
        {
            string[] professionIds =
            {
                "transporter", "vehicle_manufacturer", "carpenter", "electrician", "ai_engineer", "data_analyst",
                "realtor", "chef", "accountant", "journalist", "mechanic", "teacher"
            };
            Assert.That(WorldFactory.OfflineCitizenCount, Is.EqualTo(12));
            Assert.That(WorldFactory.OfflineCitizenAt(0).Id, Is.EqualTo("npc-2026-01"));
            Assert.That(WorldFactory.OfflineCitizenAt(0).Name, Is.EqualTo("윤슬"));
            for (int index = 0; index < professionIds.Length; index++)
            {
                CitizenDefinition citizen = WorldFactory.OfflineCitizenAt(index);
                Assert.That(citizen.Id, Is.EqualTo("npc-2026-" + (index + 1).ToString("00")));
                Assert.That(citizen.Profession, Is.EqualTo(NpcCitizen.ProfessionLabel(professionIds[index])));
            }
            LifeState state = new LifeState();
            state.StartOffline("준서", "자동차를 설계하고 싶다");
            Assert.That(state.ContractClientId, Is.EqualTo("npc-2026-01"));
            Assert.That(state.Nickname, Is.Not.EqualTo(WorldFactory.OfflineCitizenAt(0).Name));
        }

        [Test]
        public void InputRules_MatchServerLengthLimits()
        {
            Assert.That(ClientInputRules.ValidateOnboarding("준서", "자동차를 안전하게 설계하고 싶다", out _), Is.True);
            Assert.That(ClientInputRules.ValidateOnboarding(new string('가', 17), "자동차를 안전하게 설계하고 싶다", out _), Is.False);
            Assert.That(ClientInputRules.ValidateCompanyName(new string('회', 24), out _), Is.True);
            Assert.That(ClientInputRules.ValidateCompanyName(new string('회', 25), out _), Is.False);
            Assert.That(ClientInputRules.ValidateInstruction("안전과 적재를 우선해 즉시 정지한다", out _), Is.True);
        }

        [Test]
        public void ImmediateCareer_OnValidInputBuildsIdentityCardWithoutNetwork()
        {
            LifeState state = new LifeState();

            bool prepared = state.PrepareImmediateCareer("준서", "자동차를 설계하고 안전한 AI 회사를 운영하고 싶다", out string error);

            Assert.That(prepared, Is.True, error);
            Assert.That(state.CareerAnalyzed, Is.True);
            Assert.That(state.CareerTitle, Is.Not.Empty);
            Assert.That(state.CareerDescription, Is.Not.Empty);
            Assert.That(state.WorkModules, Is.Not.Empty);
            Assert.That(state.Nickname, Is.EqualTo("준서"));
            Assert.That(state.CareerSource, Does.Contain("즉시 결정론적 분석"));
        }

        [Test]
        public void ImmediateCareer_OnInvalidInputDoesNotOpenIdentityCard()
        {
            LifeState state = new LifeState();

            bool prepared = state.PrepareImmediateCareer("가", "짧다", out string error);

            Assert.That(prepared, Is.False);
            Assert.That(error, Is.Not.Empty);
            Assert.That(state.CareerAnalyzed, Is.False);
        }

        [Test]
        public void PreparedIdentityCard_EntersCitySynchronouslyWithoutServer()
        {
            LifeState state = new LifeState();
            Assert.That(state.PrepareImmediateCareer("준서", "자동차를 설계하고 안전한 회사를 운영하고 싶다", out string error), Is.True, error);

            state.EnterCityWithPreparedCareer();

            Assert.That(state.Phase, Is.EqualTo(LifePhase.City));
            Assert.That(state.CareerAnalyzed, Is.True);
            Assert.That(state.CurrentGoal, Is.EqualTo(state.ShortGoal));
            Assert.That(state.ApiReachable, Is.False);
            Assert.That(state.SessionId, Is.Empty);
            Assert.That(state.LifeEvents, Has.Length.EqualTo(1));
        }

        [Test]
        public void ApiSemanticValidator_RejectsEmptySuccessPayloads()
        {
            Assert.That(UnityApiSemanticValidator.ValidateCareer(new CareerDto(), out _), Is.False);
            Assert.That(UnityApiSemanticValidator.ValidateSnapshot(new SnapshotDto(), out _), Is.False);
        }

        [Test]
        public void ApiSemanticValidator_AcceptsCompleteUnityV1Snapshot()
        {
            CareerDto career = new CareerDto
            {
                displayTitle = "AI 모빌리티 시스템 설계자",
                description = "차량 구조와 안전한 제어 소프트웨어를 함께 설계합니다.",
                shortTermGoal = "첫 차량 설계를 완료하세요.",
                longTermGoal = "모빌리티 회사를 설립하세요.",
                workModules = new[] { "design", "coding_automation" }
            };
            SnapshotDto snapshot = new SnapshotDto
            {
                stateVersion = 1,
                sessionId = "session-valid",
                player = new PlayerDto { id = "player-1", nickname = "준서", career = career },
                city = new CityDto { tick = 1, socialFund = 50000 },
                citizens = new[] { new NpcDto { id = "npc-2026-01", name = "윤슬" } },
                contracts = new[] { new ContractDto { id = "contract-1", title = "배송 차량 설계" } }
            };
            Assert.That(UnityApiSemanticValidator.ValidateSnapshot(snapshot, out string error), Is.True, error);
        }

        [Test]
        public void ApiFailureClassification_SeparatesProtocolTransientAndData()
        {
            Assert.That(SecondLifeApiClient.ClassifyFailure(422, UnityEngine.Networking.UnityWebRequest.Result.ProtocolError), Is.EqualTo(ApiFailureKind.Protocol));
            Assert.That(SecondLifeApiClient.ClassifyFailure(503, UnityEngine.Networking.UnityWebRequest.Result.ProtocolError), Is.EqualTo(ApiFailureKind.Transient));
            Assert.That(SecondLifeApiClient.ClassifyFailure(0, UnityEngine.Networking.UnityWebRequest.Result.ConnectionError), Is.EqualTo(ApiFailureKind.Transient));
            Assert.That(SecondLifeApiClient.ClassifyFailure(200, UnityEngine.Networking.UnityWebRequest.Result.DataProcessingError), Is.EqualTo(ApiFailureKind.Data));
        }

        [Test]
        public void OnboardingLayout_At640x360KeepsActionsAndFooterInsidePanel()
        {
            OnboardingPanelLayout layout = GameHud.CalculateOnboardingLayout(640, 360);

            Assert.That(layout.Scale, Is.EqualTo(0.72f).Within(0.001f));
            Assert.That(layout.Content.height, Is.GreaterThanOrEqualTo(180f));
            Assert.That(layout.Actions.width, Is.GreaterThan(250f));
            Assert.That(layout.Actions.yMin, Is.GreaterThan(layout.Content.yMin));
            Assert.That(layout.Actions.yMax, Is.LessThanOrEqualTo(layout.Panel.yMax));
            Assert.That(layout.Footer.yMax, Is.LessThanOrEqualTo(layout.Panel.yMax));
            Assert.That(layout.Panel.xMin, Is.GreaterThanOrEqualTo(0f));
            Assert.That(layout.Panel.xMax, Is.LessThanOrEqualTo(layout.LogicalWidth));
        }

        [Test]
        public void WindowResolutionPolicy_RecoversSmallNormalPlayerOnly()
        {
            Assert.That(WindowResolutionPolicy.NeedsRecovery(653, 396, false, false), Is.True);
            Assert.That(WindowResolutionPolicy.NeedsRecovery(640, 360, false, false), Is.True);
            Assert.That(WindowResolutionPolicy.NeedsRecovery(960, 540, false, false), Is.False);
            Assert.That(WindowResolutionPolicy.NeedsRecovery(653, 396, true, false), Is.False);
            Assert.That(WindowResolutionPolicy.NeedsRecovery(653, 396, false, true), Is.False);
            Assert.That(WindowResolutionPolicy.NeedsRecovery(640, 360, false, false, true), Is.False);
        }

        private static TestCaseData Case(string dream, string expected)
        {
            return new TestCaseData(dream, expected).SetName("Career_" + expected);
        }
    }
}
