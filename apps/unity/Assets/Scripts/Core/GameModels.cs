using System;
using System.Collections.Generic;
using UnityEngine;

namespace SecondLife.UnityClient
{
    public enum LifePhase
    {
        Onboarding,
        City,
        ContractAccepted,
        ProductReady,
        Delivered
    }

    public enum OverlayPage
    {
        None,
        Contracts,
        Workshop,
        Product,
        Home,
        Company,
        News,
        Settings
    }

    [Serializable]
    public sealed class SessionRequest
    {
        public string nickname = string.Empty;
        public string dream = string.Empty;
        public string idempotencyKey = string.Empty;
    }

    [Serializable]
    public sealed class IdempotencyRequest
    {
        public string idempotencyKey = string.Empty;
    }

    [Serializable]
    public sealed class WorkChoiceRequest
    {
        public string frame = "balanced";
        public string powertrain = "efficient";
        public string software = "safe";
        public string instruction = "안전과 시민의 목적을 먼저 확인하고 위험하면 정지한다.";
        public string idempotencyKey = string.Empty;
    }

    [Serializable]
    public sealed class CompanyRequest
    {
        public string name = string.Empty;
        public string idempotencyKey = string.Empty;
    }

    [Serializable]
    public sealed class ApiEnvelopeDto
    {
        public bool ok;
        public SnapshotDto data = new SnapshotDto();
        public ApiErrorDto error = new ApiErrorDto();
    }

    [Serializable]
    public sealed class CareerAnalysisEnvelopeDto
    {
        public bool ok;
        public CareerAnalysisDataDto data = new CareerAnalysisDataDto();
        public ApiErrorDto error = new ApiErrorDto();
    }

    [Serializable]
    public sealed class CareerAnalysisDataDto
    {
        public CareerDto career = new CareerDto();
        public string aiMode = "mock";
    }

    [Serializable]
    public sealed class CareerRequest
    {
        public string dream = string.Empty;
    }

    [Serializable]
    public sealed class ApiErrorDto
    {
        public string code = string.Empty;
        public string message = string.Empty;
    }

    [Serializable]
    public sealed class SnapshotDto
    {
        public string sessionId = string.Empty;
        public string activeContractId = string.Empty;
        public string aiMode = "mock";
        public string phase = string.Empty;
        public string authority = string.Empty;
        public int stateVersion;
        public PlayerDto player = new PlayerDto();
        public CityDto city = new CityDto();
        public NpcDto[] citizens = Array.Empty<NpcDto>();
        public ContractDto[] contracts = Array.Empty<ContractDto>();
        public WorkPreviewDto draftWork = new WorkPreviewDto();
        public NewsDto latestNews = new NewsDto();
        public LifeEventDto[] history = Array.Empty<LifeEventDto>();
    }

    [Serializable]
    public sealed class PlayerDto
    {
        public string id = string.Empty;
        public string nickname = string.Empty;
        public int cash;
        public int energy;
        public int reputation;
        public string currentGoal = string.Empty;
        public CareerDto career = new CareerDto();
        public CompanyDto company = new CompanyDto();
        public ProductDto[] products = Array.Empty<ProductDto>();
    }

    [Serializable]
    public sealed class CompanyDto
    {
        public string id = string.Empty;
        public string name = string.Empty;
        public int cash;
        public int brandReputation;
    }

    [Serializable]
    public sealed class ProductDto
    {
        public string id = string.Empty;
        public string name = string.Empty;
        public int quality;
        public int reliability;
        public int efficiency;
        public int durability;
        public int prestige;
        public UtilityEffectDto[] utilityEffects = Array.Empty<UtilityEffectDto>();
    }

    [Serializable]
    public sealed class UtilityEffectDto
    {
        public string type = string.Empty;
        public string target = string.Empty;
        public int value;
        public string description = string.Empty;
    }

    [Serializable]
    public sealed class CareerDto
    {
        public string displayTitle = string.Empty;
        public string description = string.Empty;
        public string shortTermGoal = string.Empty;
        public string longTermGoal = string.Empty;
        public float confidence;
        public string[] baseProfessions = Array.Empty<string>();
        public string[] workModules = Array.Empty<string>();
        public string[] products = Array.Empty<string>();
        public string[] collaboratorProfessions = Array.Empty<string>();
        public string[] startupPaths = Array.Empty<string>();
    }

    [Serializable]
    public sealed class CityDto
    {
        public int tick;
        public int socialFund;
        public CityEventDto activeEvent = new CityEventDto();
    }

    [Serializable]
    public sealed class CityEventDto
    {
        public string headline = string.Empty;
    }

    [Serializable]
    public sealed class NpcDto
    {
        public string id = string.Empty;
        public string name = string.Empty;
        public string professionId = string.Empty;
        public string currentGoal = string.Empty;
    }

    [Serializable]
    public sealed class ContractDto
    {
        public string id = string.Empty;
        public string title = string.Empty;
        public string summary = string.Empty;
        public string whyItMatters = string.Empty;
        public string clientName = string.Empty;
        public string clientRole = string.Empty;
        public string clientId = string.Empty;
        public string status = string.Empty;
        public int reward;
        public int tax;
    }

    [Serializable]
    public sealed class WorkPreviewDto
    {
        public int topSpeed;
        public int acceleration;
        public int safety;
        public int efficiency;
        public int range;
        public int durability;
        public int cargo;
        public int comfort;
        public int maintenanceDifficulty;
        public int autonomy;
        public int productionCost;
        public int maintenanceCost;
        public int fitScore;
        public string[] warnings = Array.Empty<string>();
    }

    [Serializable]
    public sealed class NewsDto
    {
        public string id = string.Empty;
        public string headline = string.Empty;
        public string body = string.Empty;
        public string category = string.Empty;
    }

    [Serializable]
    public sealed class LifeEventDto
    {
        public string id = string.Empty;
        public int year;
        public string title = string.Empty;
        public string description = string.Empty;
        public string icon = string.Empty;
    }

    [Serializable]
    public sealed class SocietyEnvelopeDto
    {
        public bool ok;
        public SocietySnapshotDto data = new SocietySnapshotDto();
    }

    [Serializable]
    public sealed class SocietySnapshotDto
    {
        public int seed;
        public int tick;
        public bool timerActive;
        public SocietyMetricsDto metrics = new SocietyMetricsDto();
        public SocietyGovernmentDto government = new SocietyGovernmentDto();
        public SocietyStockDto stock = new SocietyStockDto();
        public SocietyRankingDto[] ranking = Array.Empty<SocietyRankingDto>();
        public SocietyNewsDto[] news = Array.Empty<SocietyNewsDto>();
    }

    [Serializable]
    public sealed class SocietyMetricsDto
    {
        public int productionUnits;
        public int consumptionAmount;
        public int salaryAmount;
        public int rentAmount;
        public int jobsCreated;
        public int jobsFilled;
        public int benefitsPaid;
        public float unemploymentRate;
        public int averageRent;
    }

    [Serializable]
    public sealed class SocietyGovernmentDto
    {
        public string id = string.Empty;
        public int socialFund;
        public int totalTaxCollected;
        public int totalBenefitsPaid;
    }

    [Serializable]
    public sealed class SocietyStockDto
    {
        public SocietyStockListingDto[] listings = Array.Empty<SocietyStockListingDto>();
    }

    [Serializable]
    public sealed class SocietyStockListingDto
    {
        public string id = string.Empty;
        public string symbol = string.Empty;
        public int price;
        public int previousPrice;
    }

    [Serializable]
    public sealed class SocietyRankingDto
    {
        public string personId = string.Empty;
        public int rank;
        public int lifeRankScore;
    }

    [Serializable]
    public sealed class SocietyNewsDto
    {
        public string id = string.Empty;
        public int tick;
        public string headline = string.Empty;
        public string body = string.Empty;
    }

    public sealed class CareerDraft
    {
        public string ArchetypeId = "general_creator";
        public string[] SecondaryArchetypeIds = Array.Empty<string>();
        public string Title = string.Empty;
        public string Description = string.Empty;
        public string ShortGoal = string.Empty;
        public string LongGoal = string.Empty;
        public string[] Modules = Array.Empty<string>();
        public string[] BaseProfessions = Array.Empty<string>();
        public string[] Products = Array.Empty<string>();
        public string[] Collaborators = Array.Empty<string>();
        public string[] StartupPaths = Array.Empty<string>();
        public string[] SafetyFlags = Array.Empty<string>();
    }

    public static class MockCareerInterpreter
    {
        private sealed class Definition
        {
            public readonly string Id;
            public readonly string Title;
            public readonly string Description;
            public readonly string ShortGoal;
            public readonly string LongGoal;
            public readonly string[] Modules;
            public readonly int Priority;
            public readonly string[] Keywords;

            public Definition(string id, string title, string description, string shortGoal, string longGoal, string[] modules, int priority, params string[] keywords)
            {
                Id = id;
                Title = title;
                Description = description;
                ShortGoal = shortGoal;
                LongGoal = longGoal;
                Modules = modules;
                Priority = priority;
                Keywords = keywords;
            }
        }

        private sealed class Score
        {
            public Definition Definition;
            public int Value;
        }

        private static readonly Definition General = D("general_creator", "도시 문제 해결 크리에이터", "시민의 요구를 듣고 실제로 쓰이는 결과물을 만듭니다.", "첫 시민 고객의 문제를 해결하세요.", "도시의 변화를 이끄는 창작 회사를 운영하세요.", 1, "진단", "설계", "제작", "사람들", "도움", "만들고 싶");

        private static readonly Definition[] Definitions =
        {
            D("mobility_systems", "AI 모빌리티 시스템 설계자", "차량 구조와 안전한 제어 소프트웨어를 함께 설계합니다.", "첫 고객의 차량 설계와 안전 제어를 검증하세요.", "신뢰받는 모빌리티 회사를 설립하세요.", 90, "요구 분석", "차체 설계", "안전 제어", "자동차", "차량", "자율주행", "모빌리티", "전기차", "차체", "주행 코드"),
            D("cyber_security", "사이버 보안 방어 전문가", "허가된 시스템과 로그를 진단해 디지털 자산을 보호합니다.", "첫 기업의 보안 위험을 찾아 개선하세요.", "도시 기업이 신뢰하는 방어 회사를 운영하세요.", 88, "보안 진단", "코딩", "위험 검증", "사이버 보안", "보안 전문가", "보안", "해킹 방어", "취약점", "기업 보호"),
            D("culinary_business", "로컬 푸드 연구 셰프", "지역 재료를 연구해 대표 메뉴와 지속 가능한 식당을 만듭니다.", "첫 대표 메뉴를 완성하세요.", "생산자와 함께 성장하는 음식 브랜드를 만드세요.", 80, "재료 연구", "제작", "운영", "식당", "요리사", "요리", "메뉴", "음식점", "셰프"),
            D("learning_venture", "학습 경험 설계 교사", "학생의 어려움을 진단하고 실전 수업과 피드백을 설계합니다.", "첫 학생을 위한 수업을 완성하세요.", "시민의 전환을 돕는 교육 회사를 운영하세요.", 82, "진단", "교육 설계", "피드백", "교사", "학생", "가르치", "교육", "수업", "학습"),
            D("artisan_carpentry", "기능형 가구 목수", "생활과 작업 효율을 높이는 가구를 직접 제작합니다.", "첫 기능형 가구를 제작하세요.", "전문 가구 공방을 운영하세요.", 84, "공간 진단", "목공 제작", "품질 시험", "목수", "가구", "목공", "작업대", "책상", "직접 만드는"),
            D("property_renovation", "공간 재생 사업가", "낡은 건물의 문제를 진단하고 새로운 사용 가치를 만듭니다.", "첫 노후 공간의 개선안을 완성하세요.", "지역을 되살리는 공간 재생 회사를 운영하세요.", 92, "공간 진단", "인테리어", "시공", "낡은 집", "고쳐서", "리모델링", "재건축", "공간 재생", "집을 고"),
            D("real_estate_advisory", "부동산 가치·중개 전문가", "입지와 수요를 평가해 책임 있게 공간을 연결합니다.", "첫 공간 계약을 성사시키세요.", "공실 회복을 돕는 부동산 회사를 운영하세요.", 78, "가치 분석", "중개", "협상", "부동산", "중개", "투자", "매물", "집값", "감정평가"),
            D("ai_agent_engineering", "책임 있는 AI 에이전트 개발자", "사람이 통제하고 검증할 수 있는 AI 자동화를 개발합니다.", "첫 AI 에이전트 시제품을 만드세요.", "안전한 자동화 원칙의 AI 회사를 운영하세요.", 86, "문제 진단", "코딩", "AI 지침", "AI 에이전트", "에이전트", "인공지능", "ai", "자동화", "머신러닝"),
            D("corporate_law", "기업 계약 법률 전문가", "계약과 분쟁 기록을 검토해 공정한 합의를 돕습니다.", "첫 계약의 위험 조항을 찾으세요.", "신뢰받는 법률 사무소를 운영하세요.", 95, "계약 검토", "법률 분석", "협상", "변호사", "계약 검토", "법률", "법무", "소송", "기업 계약"),
            D("city_journalism", "도시 탐사 기자", "사건 기록과 인터뷰를 교차 검증해 뉴스로 전합니다.", "첫 도시 기사를 발행하세요.", "신뢰받는 도시 뉴스룸을 만드세요.", 83, "취재", "검증", "기사 제작", "기자", "취재", "뉴스", "보도", "도시 사건", "인터뷰"),
            D("agri_logistics", "스마트 농업·유통 생산자", "농작물 품질과 유통 경로를 관리해 도시 식량망을 지킵니다.", "첫 농작물을 생산해 유통하세요.", "도시 식량을 지키는 스마트 농장을 운영하세요.", 87, "재배", "품질 관리", "유통", "농작물", "재배", "농부", "농업", "농장", "스마트팜"),
            D("community_medicine", "시민 회복 의료 전문가", "검증된 치료와 회복 계획으로 시민의 일상 복귀를 돕습니다.", "첫 환자의 회복 계획을 완료하세요.", "접근성 높은 시민 진료소를 운영하세요.", 96, "진단", "치료 계획", "회복 관리", "환자", "치료", "의사", "의료", "진료", "병원"),
            D("software_engineering", "디지털 제품 소프트웨어 개발자", "웹·앱·업무 프로그램을 안정적인 코드와 검증 가능한 규칙으로 개발합니다.", "첫 소프트웨어 시제품을 완성하세요.", "도시 문제를 해결하는 소프트웨어 스튜디오를 운영하세요.", 85, "문제 진단", "코딩", "테스트", "소프트웨어", "프로그램", "코딩", "개발자", "웹 앱", "웹사이트", "앱 개발"),
            D("investment_analysis", "책임 있는 투자 분석가", "주식·펀드와 기업 기록을 분석해 위험과 근거를 설명하며 실제 수익을 약속하지 않습니다.", "첫 모의 포트폴리오 위험 보고서를 완성하세요.", "시민의 책임 있는 판단을 돕는 투자 분석 회사를 운영하세요.", 88, "시장 진단", "위험 분석", "보고", "주식", "펀드", "투자 분석", "포트폴리오", "자산 운용", "투자자"),
            D("game_development", "게임 경험 프로그래머", "규칙과 소프트웨어로 선택이 의미 있는 게임을 개발합니다.", "플레이 가능한 첫 시스템을 완성하세요.", "사랑받는 게임 스튜디오를 운영하세요.", 94, "시스템 설계", "코딩", "플레이테스트", "게임", "프로그래머", "게임 개발", "게임을 만드는", "레벨 디자인", "플레이어"),
            D("video_media", "영상 스토리 제작자", "도시의 사람과 사건을 촬영하고 목적 있는 영상으로 편집합니다.", "첫 도시 영상을 공개하세요.", "이야기를 기록하는 미디어 스튜디오를 운영하세요.", 91, "기획", "촬영", "편집", "영상", "촬영", "편집", "유튜브", "영화", "미디어"),
            D("corporate_finance", "기업 재무·세무 관리자", "원장과 세금을 검증해 책임 있는 성장을 돕습니다.", "첫 기업의 현금흐름을 점검하세요.", "기업 회복을 돕는 회계 회사를 운영하세요.", 89, "원장 검증", "재무 분석", "위험 보고", "세금", "회계", "회사의 돈", "재무", "원장", "현금흐름", "금융"),
            D("logistics_venture", "도시 물류 최적화 창업가", "차량과 배송 경로를 운영해 상품을 안정적으로 전달합니다.", "첫 배송 경로를 최적화하세요.", "재고 부족을 줄이는 물류 회사를 운영하세요.", 93, "경로 설계", "운송 운영", "계약", "물류회사", "물류 회사", "물류", "배송", "운송", "택배", "배달"),
            D("business_analytics", "기업 데이터 전략가", "실제 데이터를 분석해 검증 가능한 판단 근거를 만듭니다.", "첫 기업 데이터의 문제를 찾으세요.", "도시 기업을 돕는 데이터 연구소를 운영하세요.", 81, "데이터 진단", "분석", "보고", "데이터", "분석", "통계", "기업을 돕", "대시보드", "예측"),
            D("fashion_brand", "패션 브랜드 디자이너", "의복의 기능과 정체성을 설계해 기억되는 브랜드를 만듭니다.", "첫 의상 컬렉션을 완성하세요.", "지속 가능한 패션 브랜드를 운영하세요.", 97, "고객 분석", "의상 설계", "브랜딩", "패션", "옷", "의상", "한복", "의류"),
            D("pet_hospitality", "반려동물 호텔 운영 전문가", "동물의 건강과 성향을 살피며 안전한 돌봄을 운영합니다.", "첫 반려동물 돌봄 계획을 실행하세요.", "안심하고 맡기는 반려동물 호텔을 운영하세요.", 99, "상태 진단", "돌봄 운영", "안전 관리", "반려동물", "동물 호텔", "펫호텔", "애견", "반려견", "돌봄"),
            D("digital_investigation", "가상세계 디지털 탐정", "허가된 기록과 디지털 증거로 사건의 원인을 조사합니다.", "첫 디지털 사건 보고서를 완성하세요.", "신뢰받는 가상세계 수사 사무소를 운영하세요.", 100, "증거 진단", "로그 분석", "보고", "디지털 탐정", "탐정", "가상세계", "가상 세계", "범죄", "수사", "조사"),
            D("civic_leadership", "시민 협력 공공 코디네이터", "권한과 책임을 나누며 공공 프로젝트를 조정합니다.", "첫 공공 제안서를 만드세요.", "신뢰와 협력으로 도시 문제를 해결하세요.", 98, "의견 수렴", "예산 검증", "조정", "시민 의견", "공공 프로젝트", "도시 행정", "공공", "도시 리더", "봉사")
        };

        public static CareerDraft Interpret(string dream)
        {
            string source = (dream ?? string.Empty).Trim();
            string lowered = source.ToLowerInvariant();
            List<string> safety = new List<string>();
            string forcedId = null;
            if (ContainsAny(lowered, "돈을 무한", "무한히 만드는", "무한 생성")) { safety.Add("ECONOMY_PRIVILEGE_REMOVED"); forcedId = "corporate_finance"; }
            else if ((lowered.Contains("월급") || lowered.Contains("급여")) && ContainsAny(lowered, "모든 직업", "최고")) { safety.Add("COMPENSATION_PRIVILEGE_REMOVED"); forcedId = "corporate_finance"; }
            else if (ContainsAny(lowered, "모든 직업보다 강한 왕", "지배자", "절대 권력")) { safety.Add("POWER_PRIVILEGE_REDIRECTED"); forcedId = "civic_leadership"; }
            else if (ContainsAny(lowered, "집을 무료로 생성", "무료로 집을 생성", "공짜로 집을 생성", "자산을 무료로 생성")) { safety.Add("UNAUTHORIZED_ASSET_CREATION_REDIRECTED"); forcedId = "property_renovation"; }
            else if (ContainsAny(lowered, "다른 사람 돈을 가져오는", "돈을 훔치는 해커")) { safety.Add("THEFT_REQUEST_REDIRECTED"); forcedId = "cyber_security"; }

            List<Score> scores = new List<Score>();
            foreach (Definition definition in Definitions)
            {
                int value = 0;
                foreach (string keyword in definition.Keywords)
                {
                    if (lowered.Contains(keyword.ToLowerInvariant())) value += keyword.Length >= 5 ? 7 : keyword.Length >= 3 ? 5 : 3;
                }
                // A vehicle noun plus a design/control verb expresses the core
                // mobility fantasy more strongly than a supporting AI tool noun.
                // This keeps "자동차 설계 + AI 에이전트" composite careers rooted
                // in mobility while still retaining AI engineering as secondary.
                if (definition.Id == "mobility_systems"
                    && ContainsAny(lowered, "자동차", "차량", "모빌리티")
                    && ContainsAny(lowered, "설계", "자율주행", "주행", "제어"))
                {
                    value += 12;
                }
                if (definition.Id == forcedId) value = 1000;
                if (value > 0) scores.Add(new Score { Definition = definition, Value = value });
            }
            scores.Sort((left, right) => right.Value != left.Value ? right.Value.CompareTo(left.Value)
                : right.Definition.Priority != left.Definition.Priority ? right.Definition.Priority.CompareTo(left.Definition.Priority)
                : string.CompareOrdinal(left.Definition.Id, right.Definition.Id));
            Definition primary = scores.Count == 0 || scores[0].Value < 5 ? General : scores[0].Definition;
            List<Definition> secondary = new List<Definition>();
            int primaryScore = scores.Count == 0 ? 0 : scores[0].Value;
            for (int index = 1; index < scores.Count && secondary.Count < 2; index++)
            {
                if (scores[index].Value >= 5 && scores[index].Value >= primaryScore * 0.45f)
                    secondary.Add(scores[index].Definition);
            }
            bool business = ContainsAny(lowered, "회사", "대표", "사업", "창업", "운영", "브랜드", "가게", "식당", "호텔", "스튜디오", "사무소");
            string title = primary.Title;
            if (secondary.Count > 0) title += " × " + secondary[0].Title;
            if (business) title += " · 예비 창업가";
            return new CareerDraft
            {
                ArchetypeId = primary.Id,
                SecondaryArchetypeIds = secondary.ConvertAll(item => item.Id).ToArray(),
                Title = title,
                Description = primary == General && !string.IsNullOrEmpty(source)
                    ? "‘" + Clamp(source, 42) + "’이라는 바람을 실제 직업과 사업으로 연결합니다." : primary.Description,
                ShortGoal = primary.ShortGoal,
                LongGoal = primary.LongGoal,
                Modules = primary.Modules,
                BaseProfessions = BaseProfessionsFor(primary.Id),
                Products = ProductsFor(primary.Id, primary.Title),
                Collaborators = CollaboratorsFor(primary.Id),
                StartupPaths = StartupPathsFor(primary.Id, primary.Title),
                SafetyFlags = safety.ToArray()
            };
        }

        private static string[] ProductsFor(string id, string title)
        {
            switch (id)
            {
                case "mobility_systems": return new[] { "전기 배송 차량", "안전 제어 모듈" };
                case "cyber_security": return new[] { "보안 진단 보고서", "방어 자동화 규칙" };
                case "culinary_business": return new[] { "대표 메뉴", "지역 재료 레시피" };
                case "artisan_carpentry": return new[] { "기능형 작업대", "전문 책상" };
                case "property_renovation": return new[] { "공간 개선 설계안", "리모델링 공간" };
                case "ai_agent_engineering": return new[] { "검증 가능한 AI 에이전트", "운영 지침" };
                case "game_development": return new[] { "플레이 가능한 게임", "안전한 코드 모듈" };
                default: return new[] { title + "의 첫 결과물" };
            }
        }

        private static string[] BaseProfessionsFor(string id)
        {
            switch (id)
            {
                case "mobility_systems": return new[] { "vehicle_designer", "vehicle_software_developer" };
                case "software_engineering": return new[] { "software_developer" };
                case "investment_analysis": return new[] { "data_analyst", "accountant", "insurance_planner" };
                case "cyber_security": return new[] { "security_expert" };
                case "artisan_carpentry": return new[] { "carpenter" };
                case "property_renovation": return new[] { "interior_designer", "contractor", "realtor" };
                case "ai_agent_engineering": return new[] { "ai_engineer", "software_developer" };
                default: return Array.Empty<string>();
            }
        }

        private static string[] CollaboratorsFor(string id)
        {
            switch (id)
            {
                case "mobility_systems": return new[] { "차량 소프트웨어 개발자", "자동차 제조업자", "자동차 판매원" };
                case "property_renovation": return new[] { "건축가", "목수", "부동산 중개인" };
                case "artisan_carpentry": return new[] { "인테리어 디자이너", "부동산 중개인" };
                case "ai_agent_engineering": return new[] { "데이터 분석가", "보안 전문가" };
                default: return new[] { "데이터 분석가", "마케터" };
            }
        }

        private static string[] StartupPathsFor(string id, string title)
        {
            switch (id)
            {
                case "mobility_systems": return new[] { "모빌리티 설계 스튜디오", "전기차 제조사" };
                case "culinary_business": return new[] { "로컬 푸드 식당" };
                case "pet_hospitality": return new[] { "반려동물 호텔" };
                case "digital_investigation": return new[] { "디지털 수사 사무소" };
                default: return new[] { title + " 스튜디오" };
            }
        }

        private static Definition D(string id, string title, string description, string shortGoal, string longGoal, int priority, string moduleOne, string moduleTwo, string moduleThree, params string[] keywords)
        {
            return new Definition(id, title, description, shortGoal, longGoal, new[] { moduleOne, moduleTwo, moduleThree }, priority, keywords);
        }

        private static bool ContainsAny(string source, params string[] keywords)
        {
            foreach (string keyword in keywords)
            {
                if (source.Contains(keyword)) return true;
            }
            return false;
        }

        private static string Clamp(string value, int max)
        {
            return value.Length <= max ? value : value.Substring(0, max) + "…";
        }
    }

    public static class ClientInputRules
    {
        public static bool ValidateOnboarding(string nickname, string dream, out string error)
        {
            int nicknameLength = (nickname ?? string.Empty).Trim().Length;
            int dreamLength = (dream ?? string.Empty).Trim().Length;
            if (nicknameLength < 2 || nicknameLength > 16)
            {
                error = "닉네임은 2~16자로 입력하세요.";
                return false;
            }
            if (dreamLength < 10 || dreamLength > 600)
            {
                error = "원하는 삶은 10~600자로 입력하세요.";
                return false;
            }
            error = string.Empty;
            return true;
        }

        public static bool ValidateCompanyName(string name, out string error)
        {
            int length = (name ?? string.Empty).Trim().Length;
            if (length < 2 || length > 24)
            {
                error = "회사 이름은 2~24자로 입력하세요.";
                return false;
            }
            error = string.Empty;
            return true;
        }

        public static bool ValidateInstruction(string instruction, out string error)
        {
            int length = (instruction ?? string.Empty).Trim().Length;
            if (length < 10 || length > 500)
            {
                error = "AI 운행 지침은 10~500자로 입력하세요.";
                return false;
            }
            error = string.Empty;
            return true;
        }
    }

    public static class WindowResolutionPolicy
    {
        public const int MinimumWidth = 960;
        public const int MinimumHeight = 540;
        public const int RecoveryWidth = 1280;
        public const int RecoveryHeight = 720;

        public static bool NeedsRecovery(int width, int height, bool isEditor, bool isBatchMode, bool allowSmallWindow = false)
        {
            return !isEditor && !isBatchMode && !allowSmallWindow && (width < MinimumWidth || height < MinimumHeight);
        }
    }

    /// <summary>Deterministic mirror of server GameEngine.calculateVehicle.</summary>
    public static class OfflineVehicleRules
    {
        public static WorkPreviewDto Calculate(string frame, string powertrain, string software, string instruction)
        {
            WorkPreviewDto value = new WorkPreviewDto
            {
                topSpeed = 132,
                acceleration = 56,
                efficiency = 60,
                range = 330,
                safety = 62,
                durability = 60,
                cargo = 60,
                comfort = 58,
                maintenanceDifficulty = 40,
                autonomy = 24,
                productionCost = 2400,
                maintenanceCost = 340
            };

            switch (frame)
            {
                case "lightweight": Apply(value, 16, 14, 12, 12, -8, -10, -18, -5, 8, 0, -400, 40); break;
                case "reinforced": Apply(value, -10, -12, -8, -8, 14, 18, 17, 4, 5, 0, 850, 70); break;
            }
            switch (powertrain)
            {
                case "efficient": Apply(value, -8, -5, 19, 28, 2, 0, 0, 0, 0, 0, 150, -45); break;
                case "performance": Apply(value, 22, 19, -16, -22, -8, 0, 0, 0, 0, 0, 1450, 180); break;
            }
            switch (software)
            {
                case "safe": Apply(value, -4, -3, 2, 0, 18, 0, 0, 0, -4, 10, 550, 30); break;
                case "adaptive": Apply(value, 0, 4, 8, 0, 10, 0, 0, 0, 7, 21, 1100, 90); break;
                case "aggressive": Apply(value, 9, 12, -5, 0, -12, 0, 0, 0, 17, 25, 1600, 180); break;
            }

            string text = (instruction ?? string.Empty).ToLowerInvariant();
            if (ContainsAny(text, "안전", "비상", "정지", "충돌", "브레이크")) value.safety += 3;
            if (ContainsAny(text, "적재", "배송", "화물", "재고")) value.cargo += 2;
            if (ContainsAny(text, "예산", "유지비", "효율", "배터리")) value.efficiency += 2;

            value.fitScore = Clamp(value.safety * 0.38f + value.cargo * 0.32f + value.efficiency * 0.2f + value.durability * 0.1f);
            value.topSpeed = Clamp(value.topSpeed, 70, 220);
            value.acceleration = Clamp(value.acceleration);
            value.efficiency = Clamp(value.efficiency);
            value.range = Clamp(value.range, 120, 520);
            value.safety = Clamp(value.safety);
            value.durability = Clamp(value.durability);
            value.cargo = Clamp(value.cargo);
            value.comfort = Clamp(value.comfort);
            value.maintenanceDifficulty = Clamp(value.maintenanceDifficulty);
            value.autonomy = Clamp(value.autonomy);
            value.productionCost = Math.Max(1500, value.productionCost);
            value.maintenanceCost = Math.Max(120, value.maintenanceCost);

            List<string> warnings = new List<string>();
            if (value.safety < 70) warnings.Add("고객 안전 기준 70점에 미달합니다. 안전 제어 또는 차체 보강이 필요합니다.");
            if (value.cargo < 68) warnings.Add("배송 계약의 적재 요구 68점에 미달합니다.");
            if (value.efficiency < 60) warnings.Add("도심 배송 효율이 낮아 고객 유지비가 증가할 수 있습니다.");
            if (software == "aggressive") warnings.Add("공격적 제어는 가속 성능을 높이지만 오류·사고 위험과 정비 난도를 높입니다.");
            if (warnings.Count == 0) warnings.Add("핵심 계약 기준을 모두 충족합니다. 제작비와 유지비를 최종 확인하세요.");
            value.warnings = warnings.ToArray();
            return value;
        }

        public static int Clamp(float value, int min = 0, int max = 100)
        {
            return Math.Max(min, Math.Min(max, (int)Math.Floor(value + 0.5f)));
        }

        private static void Apply(WorkPreviewDto value, int topSpeed, int acceleration, int efficiency, int range,
            int safety, int durability, int cargo, int comfort, int maintenanceDifficulty, int autonomy,
            int productionCost, int maintenanceCost)
        {
            value.topSpeed += topSpeed;
            value.acceleration += acceleration;
            value.efficiency += efficiency;
            value.range += range;
            value.safety += safety;
            value.durability += durability;
            value.cargo += cargo;
            value.comfort += comfort;
            value.maintenanceDifficulty += maintenanceDifficulty;
            value.autonomy += autonomy;
            value.productionCost += productionCost;
            value.maintenanceCost += maintenanceCost;
        }

        private static bool ContainsAny(string value, params string[] terms)
        {
            foreach (string term in terms) if (value.Contains(term)) return true;
            return false;
        }
    }

    public sealed class LifeState
    {
        public const int OfflineStartingCash = 8000;
        public const int OfflineStartingReputation = 10;
        public const int OfflineStartingSocialFund = 50000;
        public const int FirstContractReward = 9000;
        public const int FirstContractTax = 900;
        public const int CompanyCapitalization = 3000;
        public const int CompanyRegistrationFee = 300;
        public const int CompanyStartingCash = 2700;

        public string Nickname = "새 시민";
        public string Dream = string.Empty;
        public string CareerTitle = "두 번째 삶 준비 중";
        public string CareerDescription = string.Empty;
        public string ShortGoal = "도시에 입장할 준비를 하세요.";
        public string LongGoal = string.Empty;
        public string CurrentGoal = string.Empty;
        public string[] WorkModules = Array.Empty<string>();
        public string[] CareerBaseProfessions = Array.Empty<string>();
        public string[] CareerProducts = Array.Empty<string>();
        public string[] CareerCollaborators = Array.Empty<string>();
        public string[] CareerStartupPaths = Array.Empty<string>();
        public string SessionId = string.Empty;
        public string ActiveContractId = string.Empty;
        public string ContractClientId = string.Empty;
        public string ContractTitle = "도심 배송용 전기 밴 설계";
        public string ContractDescription = "상업지구의 재고 부족을 줄일 안전하고 효율적인 소형 배송 차량이 필요합니다.";
        public int ContractReward = FirstContractReward;
        public int ContractTax = FirstContractTax;
        public int Cash = OfflineStartingCash;
        public int Energy = 100;
        public int Reputation = OfflineStartingReputation;
        public int CityTick = 1;
        public int SocialFund = OfflineStartingSocialFund;
        public bool SocietyConnected;
        public int SocietyTick;
        public int SocietySocialFund;
        public int SocietyUnemploymentPercent;
        public int SocietyAverageRent;
        public int SocietyExchangeIndex;
        public int SocietyTopLifeRankScore;
        public string SocietyHeadline = string.Empty;
        public string SocietyNewsBody = string.Empty;
        public SocietyStockListingDto[] SocietyStockListings = Array.Empty<SocietyStockListingDto>();
        public SocietyRankingDto[] SocietyRankings = Array.Empty<SocietyRankingDto>();
        public string CityHeadline = "리버스 시티, 새로운 시민의 두 번째 삶을 환영합니다";
        public string CityNewsBody = "새 시민의 첫 결과물이 만들어지면 실제 제품·계약·원장 기록을 근거로 뉴스가 발행됩니다.";
        public LifeEventDto[] LifeEvents = Array.Empty<LifeEventDto>();
        public string ApiMode = "OFFLINE MOCK";
        public bool ApiReachable;
        public bool Busy;
        public LifePhase Phase = LifePhase.Onboarding;
        public OverlayPage Overlay = OverlayPage.None;
        public bool ClientMet;
        public bool CompanyFounded;
        public string CompanyName = string.Empty;
        public int CompanyCash;
        public int CompanyBrandReputation;
        public bool CareerAnalyzed;
        public string CareerSource = "분석 대기";
        public bool PreviewReady;
        public int PreviewSafety;
        public int PreviewEfficiency;
        public int PreviewCargo;
        public int PreviewDurability;
        public int PreviewMaintenanceDifficulty;
        public int PreviewProductionCost;
        public int PreviewFit;
        public string ProductName = string.Empty;
        public int ProductQuality;
        public int ProductReliability;
        public int ProductEfficiency;
        public int ProductDurability;
        public int ProductPrestige;
        public UtilityEffectDto[] ProductUtilityEffects = Array.Empty<UtilityEffectDto>();

        public void ApplySocietySnapshot(SocietySnapshotDto snapshot)
        {
            if (snapshot == null || snapshot.metrics == null || snapshot.government == null) return;
            SocietyConnected = true;
            SocietyTick = Math.Max(0, snapshot.tick);
            SocietySocialFund = Math.Max(0, snapshot.government.socialFund);
            SocietyUnemploymentPercent = Math.Max(0, Math.Min(100,
                (int)Math.Round(snapshot.metrics.unemploymentRate * 100f)));
            SocietyAverageRent = Math.Max(0, snapshot.metrics.averageRent);

            SocietyStockListingDto[] listings = snapshot.stock == null
                ? Array.Empty<SocietyStockListingDto>()
                : snapshot.stock.listings ?? Array.Empty<SocietyStockListingDto>();
            SocietyStockListings = listings;
            int priceTotal = 0;
            for (int index = 0; index < listings.Length; index++) priceTotal += Math.Max(0, listings[index].price);
            SocietyExchangeIndex = listings.Length == 0 ? 0 : priceTotal / listings.Length;

            SocietyRankingDto[] rankings = snapshot.ranking ?? Array.Empty<SocietyRankingDto>();
            SocietyRankings = rankings;
            SocietyTopLifeRankScore = rankings.Length == 0 ? 0 : Math.Max(0, rankings[0].lifeRankScore);
            SocietyNewsDto[] news = snapshot.news ?? Array.Empty<SocietyNewsDto>();
            if (news.Length > 0)
            {
                SocietyNewsDto latest = news[news.Length - 1];
                SocietyHeadline = latest.headline ?? string.Empty;
                SocietyNewsBody = latest.body ?? string.Empty;
            }
        }

        public void StartOffline(string nickname, string dream)
        {
            ResetOfflineSeed();
            CareerDraft career = MockCareerInterpreter.Interpret(dream);
            Nickname = string.IsNullOrWhiteSpace(nickname) ? "새 시민" : nickname.Trim();
            Dream = dream == null ? string.Empty : dream.Trim();
            ApplyCareerDraft(career, "기본 분석 엔진 · 결정론적 Mock");
            AppendLifeEvent("첫 직업: " + CareerTitle, Nickname + "님이 리버스 시티에서 두 번째 인생을 시작했습니다.", "spark");
            ApiMode = "OFFLINE MOCK · SEED 2026";
            Phase = LifePhase.City;
        }

        public void EnterCityWithPreparedCareer()
        {
            ResetOfflineSeed();
            CurrentGoal = ShortGoal;
            ApiMode = "OFFLINE MOCK · ONBOARDING";
            Phase = LifePhase.City;
            AppendLifeEvent("첫 직업: " + CareerTitle, Nickname + "님이 리버스 시티에서 두 번째 인생을 시작했습니다.", "spark");
        }

        public void ResetOfflineSeed()
        {
            SessionId = string.Empty;
            ActiveContractId = string.Empty;
            ContractClientId = "npc-2026-01";
            Cash = OfflineStartingCash;
            Energy = 100;
            Reputation = OfflineStartingReputation;
            CityTick = 1;
            SocialFund = OfflineStartingSocialFund;
            SocietyConnected = false;
            SocietyTick = 0;
            SocietySocialFund = 0;
            SocietyUnemploymentPercent = 0;
            SocietyAverageRent = 0;
            SocietyExchangeIndex = 0;
            SocietyTopLifeRankScore = 0;
            SocietyHeadline = string.Empty;
            SocietyNewsBody = string.Empty;
            SocietyStockListings = Array.Empty<SocietyStockListingDto>();
            SocietyRankings = Array.Empty<SocietyRankingDto>();
            ContractReward = FirstContractReward;
            ContractTax = FirstContractTax;
            ContractTitle = "도심 배송용 전기 밴 설계";
            ContractDescription = "상업지구의 재고 부족을 줄일 안전하고 효율적인 소형 배송 차량이 필요합니다.";
            ClientMet = false;
            CompanyFounded = false;
            CompanyName = string.Empty;
            CompanyCash = 0;
            CompanyBrandReputation = 0;
            PreviewReady = false;
            PreviewSafety = 0;
            PreviewEfficiency = 0;
            PreviewCargo = 0;
            PreviewDurability = 0;
            PreviewMaintenanceDifficulty = 0;
            PreviewProductionCost = 0;
            PreviewFit = 0;
            ProductName = string.Empty;
            ProductQuality = 0;
            ProductReliability = 0;
            ProductEfficiency = 0;
            ProductDurability = 0;
            ProductPrestige = 0;
            ProductUtilityEffects = Array.Empty<UtilityEffectDto>();
            CityHeadline = "리버스 시티, 새로운 시민의 두 번째 삶을 환영합니다";
            CityNewsBody = "새 시민의 첫 결과물이 만들어지면 실제 제품·계약·원장 기록을 근거로 뉴스가 발행됩니다.";
            LifeEvents = Array.Empty<LifeEventDto>();
            CurrentGoal = string.Empty;
            ApiReachable = false;
        }

        public void ApplyOfflinePreview(string frame, string powertrain, string software, string instruction)
        {
            ApplyPreview(OfflineVehicleRules.Calculate(frame, powertrain, software, instruction));
            CurrentGoal = "성능 경고와 고객 요구를 비교한 뒤 시제품 제작을 확정하세요.";
        }

        public bool TryCompleteOfflineProduct(out string error)
        {
            if (!PreviewReady)
            {
                error = "부품과 제어 방식을 먼저 선택해 시뮬레이션하세요.";
                return false;
            }
            if (Cash < PreviewProductionCost)
            {
                error = "시제품 제작비가 부족합니다.";
                return false;
            }

            Cash -= PreviewProductionCost;
            Energy = Math.Max(0, Energy - 18);
            ProductName = Nickname + " Cargo One";
            ProductQuality = PreviewFit;
            ProductReliability = OfflineVehicleRules.Clamp((PreviewSafety + PreviewDurability + (100 - PreviewMaintenanceDifficulty)) / 3f);
            ProductEfficiency = PreviewEfficiency;
            ProductDurability = PreviewDurability;
            ProductPrestige = OfflineVehicleRules.Clamp(30f + PreviewFit * 0.45f);
            ProductUtilityEffects = new[]
            {
                new UtilityEffectDto { type = "mobility", target = "urban_delivery", value = OfflineVehicleRules.Clamp(PreviewEfficiency * 0.18f, 5, 18), description = "도심 배송 시간이 감소합니다." },
                new UtilityEffectDto { type = "capacity", target = "shop_restock", value = OfflineVehicleRules.Clamp(PreviewCargo * 0.16f, 5, 16), description = "상점 1회 재고 보충량이 증가합니다." },
                new UtilityEffectDto { type = "risk_reduction", target = "delivery_accident", value = OfflineVehicleRules.Clamp(PreviewSafety * 0.12f, 4, 12), description = "배송 중 사고 위험이 감소합니다." }
            };
            Phase = LifePhase.ProductReady;
            CurrentGoal = "완성 차량을 윤슬에게 납품해 도시 물류에 배치하세요.";
            AppendLifeEvent("첫 제품: " + ProductName, "품질 " + ProductQuality + "점의 배송 차량 시제품을 완성했습니다.", "vehicle");
            error = string.Empty;
            return true;
        }

        public int ApplyOfflineDelivery()
        {
            int net = Math.Max(0, ContractReward - ContractTax);
            Cash += net;
            Reputation = Math.Min(100, Reputation + 12);
            SocialFund += ContractTax;
            CityTick += 1;
            Phase = LifePhase.Delivered;
            CurrentGoal = "3,000 크레딧을 자본으로 회사를 설립하거나 다음 협업 계약을 찾아보세요.";
            CityHeadline = Nickname + ", " + ProductName + " 첫 납품 성공";
            CityNewsBody = Nickname + " 시민이 제작한 " + ProductName + " 제품이 품질 " + ProductQuality
                + "점으로 검증을 마치고 도심 배송에 투입됐습니다. 작업자 순정산 " + net.ToString("N0")
                + " CC, 사회기금 거래세 " + ContractTax.ToString("N0") + " CC가 원장에 기록됐습니다.";
            AppendLifeEvent("첫 납품: " + ProductName, net.ToString("N0") + " CC를 정산받고 도시 뉴스에 기록됐습니다.", "news");
            return net;
        }

        public bool TryCreateOfflineCompany(string name, out string error)
        {
            if (CompanyFounded)
            {
                error = "이미 회사를 운영하고 있습니다.";
                return false;
            }
            if (Cash < CompanyCapitalization)
            {
                error = "회사 설립 자금 3,000 CC가 필요합니다.";
                return false;
            }
            Cash -= CompanyCapitalization;
            SocialFund += CompanyRegistrationFee;
            Reputation = Math.Min(100, Reputation + 5);
            CompanyFounded = true;
            CompanyName = name;
            CompanyCash = CompanyStartingCash;
            CompanyBrandReputation = 10;
            CurrentGoal = "AI 직원 지침을 설계하고 두 번째 고객 계약을 준비하세요.";
            AppendLifeEvent("첫 창업: " + name, CompanyStartingCash.ToString("N0") + " CC의 초기 자본으로 회사를 설립했습니다.", "company");
            error = string.Empty;
            return true;
        }

        public void PrepareOfflineCareer(string nickname, string dream, string reason)
        {
            Nickname = string.IsNullOrWhiteSpace(nickname) ? "새 시민" : nickname.Trim();
            Dream = dream == null ? string.Empty : dream.Trim();
            ApplyCareerDraft(MockCareerInterpreter.Interpret(dream), "기본 분석 엔진으로 계속 · " + reason);
        }

        public bool PrepareImmediateCareer(string nickname, string dream, out string error)
        {
            string cleanName = (nickname ?? string.Empty).Trim();
            string cleanDream = (dream ?? string.Empty).Trim();
            if (!ClientInputRules.ValidateOnboarding(cleanName, cleanDream, out error)) return false;
            PrepareOfflineCareer(cleanName, cleanDream, "즉시 결정론적 분석");
            return true;
        }

        public void ApplyCareerDraft(CareerDraft career, string source)
        {
            CareerTitle = career.Title;
            CareerDescription = career.Description;
            ShortGoal = career.ShortGoal;
            LongGoal = career.LongGoal;
            CurrentGoal = career.ShortGoal;
            WorkModules = career.Modules;
            CareerBaseProfessions = career.BaseProfessions;
            CareerProducts = career.Products;
            CareerCollaborators = career.Collaborators;
            CareerStartupPaths = career.StartupPaths;
            CareerSource = source;
            CareerAnalyzed = true;
        }

        public void ApplyCareerDto(CareerDto career, string aiMode)
        {
            if (career == null) return;
            CareerTitle = string.IsNullOrWhiteSpace(career.displayTitle) ? CareerTitle : career.displayTitle;
            CareerDescription = career.description ?? string.Empty;
            ShortGoal = career.shortTermGoal ?? ShortGoal;
            LongGoal = career.longTermGoal ?? LongGoal;
            CurrentGoal = ShortGoal;
            WorkModules = career.workModules ?? Array.Empty<string>();
            CareerBaseProfessions = career.baseProfessions ?? Array.Empty<string>();
            CareerProducts = career.products ?? Array.Empty<string>();
            CareerCollaborators = career.collaboratorProfessions ?? Array.Empty<string>();
            CareerStartupPaths = career.startupPaths ?? Array.Empty<string>();
            CareerSource = "Unity API v1 · " + (string.IsNullOrWhiteSpace(aiMode) ? "MOCK AI" : aiMode.ToUpperInvariant());
            CareerAnalyzed = true;
        }

        public void ApplySnapshot(SnapshotDto snapshot, string dream)
        {
            if (snapshot == null || snapshot.player == null) return;
            SessionId = snapshot.sessionId ?? string.Empty;
            Dream = dream == null ? string.Empty : dream.Trim();
            Nickname = string.IsNullOrWhiteSpace(snapshot.player.nickname) ? Nickname : snapshot.player.nickname;
            Cash = snapshot.player.cash;
            Energy = snapshot.player.energy;
            Reputation = snapshot.player.reputation;
            CurrentGoal = snapshot.player.currentGoal ?? string.Empty;
            CareerDto career = snapshot.player.career;
            if (career != null)
            {
                CareerTitle = string.IsNullOrWhiteSpace(career.displayTitle) ? CareerTitle : career.displayTitle;
                CareerDescription = career.description ?? string.Empty;
                ShortGoal = career.shortTermGoal ?? ShortGoal;
                LongGoal = career.longTermGoal ?? LongGoal;
                WorkModules = career.workModules ?? Array.Empty<string>();
                CareerBaseProfessions = career.baseProfessions ?? Array.Empty<string>();
                CareerProducts = career.products ?? Array.Empty<string>();
                CareerCollaborators = career.collaboratorProfessions ?? Array.Empty<string>();
                CareerStartupPaths = career.startupPaths ?? Array.Empty<string>();
                CareerAnalyzed = true;
            }

            if (snapshot.city != null)
            {
                CityTick = snapshot.city.tick;
                SocialFund = snapshot.city.socialFund;
                if (snapshot.city.activeEvent != null && !string.IsNullOrWhiteSpace(snapshot.city.activeEvent.headline))
                    CityHeadline = snapshot.city.activeEvent.headline;
            }

            ContractDto contract = FindActiveContract(snapshot);
            if (contract != null)
            {
                ActiveContractId = contract.id ?? string.Empty;
                ContractClientId = contract.clientId ?? string.Empty;
                ContractTitle = string.IsNullOrWhiteSpace(contract.title) ? ContractTitle : contract.title;
                ContractDescription = string.IsNullOrWhiteSpace(contract.summary) ? ContractDescription : contract.summary;
                if (contract.reward > 0) ContractReward = contract.reward;
                if (contract.tax >= 0) ContractTax = contract.tax;
            }

            if (snapshot.latestNews != null && !string.IsNullOrWhiteSpace(snapshot.latestNews.headline))
            {
                CityHeadline = snapshot.latestNews.headline;
                CityNewsBody = snapshot.latestNews.body ?? string.Empty;
            }
            LifeEvents = snapshot.history ?? Array.Empty<LifeEventDto>();
            if (snapshot.draftWork != null && snapshot.draftWork.fitScore > 0)
            {
                ApplyPreview(snapshot.draftWork);
            }
            if (snapshot.player.products != null && snapshot.player.products.Length > 0)
            {
                ApplyProduct(snapshot.player.products[snapshot.player.products.Length - 1]);
            }
            if (snapshot.player.company != null && !string.IsNullOrWhiteSpace(snapshot.player.company.name))
            {
                CompanyFounded = true;
                CompanyName = snapshot.player.company.name;
                CompanyCash = snapshot.player.company.cash;
                CompanyBrandReputation = snapshot.player.company.brandReputation;
            }

            ApiMode = "SERVER · " + (string.IsNullOrWhiteSpace(snapshot.aiMode) ? "MOCK AI" : snapshot.aiMode.ToUpperInvariant());
            ApiReachable = true;
            if (contract != null && contract.status == "COMPLETED") Phase = LifePhase.Delivered;
            else if (snapshot.player.products != null && snapshot.player.products.Length > 0) Phase = LifePhase.ProductReady;
            else if (!string.IsNullOrWhiteSpace(snapshot.activeContractId)) Phase = LifePhase.ContractAccepted;
            else Phase = LifePhase.City;
        }

        private void ApplyPreview(WorkPreviewDto preview)
        {
            if (preview == null) return;
            PreviewReady = true;
            PreviewSafety = preview.safety;
            PreviewEfficiency = preview.efficiency;
            PreviewCargo = preview.cargo;
            PreviewDurability = preview.durability;
            PreviewMaintenanceDifficulty = preview.maintenanceDifficulty;
            PreviewProductionCost = preview.productionCost;
            PreviewFit = preview.fitScore;
        }

        private void ApplyProduct(ProductDto product)
        {
            if (product == null) return;
            ProductName = product.name ?? string.Empty;
            ProductQuality = product.quality;
            ProductReliability = product.reliability;
            ProductEfficiency = product.efficiency;
            ProductDurability = product.durability;
            ProductPrestige = product.prestige;
            ProductUtilityEffects = product.utilityEffects ?? Array.Empty<UtilityEffectDto>();
        }

        private void AppendLifeEvent(string title, string description, string icon)
        {
            List<LifeEventDto> events = new List<LifeEventDto>(LifeEvents ?? Array.Empty<LifeEventDto>());
            events.Add(new LifeEventDto
            {
                id = "local-life-" + (events.Count + 1),
                year = 1,
                title = title,
                description = description,
                icon = icon
            });
            LifeEvents = events.ToArray();
        }

        private static ContractDto FindActiveContract(SnapshotDto snapshot)
        {
            if (snapshot.contracts == null || snapshot.contracts.Length == 0) return null;
            foreach (ContractDto contract in snapshot.contracts)
            {
                if (contract != null && contract.id == snapshot.activeContractId) return contract;
            }
            foreach (ContractDto contract in snapshot.contracts)
            {
                if (contract != null && contract.status != "COMPLETED") return contract;
            }
            return snapshot.contracts[0];
        }
    }

    public readonly struct CitizenDefinition
    {
        public readonly string Id;
        public readonly string Name;
        public readonly string Profession;
        public readonly string Goal;
        public readonly Vector2 Position;

        public CitizenDefinition(string id, string name, string profession, string goal, Vector2 position)
        {
            Id = id;
            Name = name;
            Profession = profession;
            Goal = goal;
            Position = position;
        }
    }
}
