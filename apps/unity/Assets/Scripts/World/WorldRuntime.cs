using System;
using System.Collections.Generic;
using UnityEngine;

namespace SecondLife.UnityClient
{
    public sealed class TitleConceptAsset : MonoBehaviour
    {
        public Texture2D Texture;
    }

    public sealed class WorldObjects
    {
        public PlayerController Player;
        public Camera Camera;
        public readonly List<NpcCitizen> Citizens = new List<NpcCitizen>();
    }

    public static class WorldFactory
    {
        private static readonly CitizenDefinition[] CitizenSeed =
        {
            new CitizenDefinition("npc-2026-01", "윤슬", "운송업자", "도심 배송 시간을 줄일 안전한 적재 차량 확보", new Vector2(-7.2f, 0.2f)),
            new CitizenDefinition("npc-2026-02", "민준", "자동차 제조업자", "소량 생산 가능한 전기차 플랫폼 확보", new Vector2(-3.8f, -0.7f)),
            new CitizenDefinition("npc-2026-03", "서아", "목수", "디지털 지구용 전문 작업대 주문 수주", new Vector2(3.8f, 0.5f)),
            new CitizenDefinition("npc-2026-04", "도윤", "전기 기술자", "노후 상가의 전력 안전 점검 완료", new Vector2(7.1f, -0.8f)),
            new CitizenDefinition("npc-2026-05", "지우", "AI 엔지니어", "상점 재고 부족을 예측하는 자동화 검증", new Vector2(11.0f, 0.6f)),
            new CitizenDefinition("npc-2026-06", "하린", "데이터 분석가", "상업지구 유동인구 변화 원인 분석", new Vector2(0.8f, 4.0f)),
            new CitizenDefinition("npc-2026-07", "현우", "부동산 중개인", "빈 작업실과 신규 창업가 연결", new Vector2(-0.8f, -4.7f)),
            new CitizenDefinition("npc-2026-08", "나래", "요리사", "지역 농산물로 점심 대표 메뉴 개발", new Vector2(-9.8f, 1.0f)),
            new CitizenDefinition("npc-2026-09", "시온", "회계사", "초기 기업 세 곳의 현금흐름 점검", new Vector2(-12.0f, -0.8f)),
            new CitizenDefinition("npc-2026-10", "유진", "기자", "물류 수요 급증의 실제 근거 취재", new Vector2(8.2f, -1.1f)),
            new CitizenDefinition("npc-2026-11", "태오", "정비사", "배송 차량 정비 시간을 줄이는 표준 절차 제작", new Vector2(1.4f, -5.1f)),
            new CitizenDefinition("npc-2026-12", "가은", "교사", "직업 전환 시민을 위한 설계 기초 수업 준비", new Vector2(-6.0f, -1.0f))
        };

        public static int OfflineCitizenCount => CitizenSeed.Length;

        public static CitizenDefinition OfflineCitizenAt(int index)
        {
            return CitizenSeed[index];
        }

        public static WorldObjects Build(SecondLifeGame game, Font worldFont)
        {
            WorldObjects result = new WorldObjects();
            GameObject root = new GameObject("Procedural Reverse City");

            CreateSprite("Warm Future City Ground", root.transform, Vector2.zero, ProceduralPixelArt.WorldMap(), -2000);
            CreateBoundaries(root.transform);

            CreateBuilding(root.transform, worldFont, "새봄 하우스", "HOME · 회복과 작업", new Vector2(-13.8f, 6.2f), "home", ProceduralPixelArt.Coral);
            CreateBuilding(root.transform, worldFont, "리버스 웍스", "COMPANY · 창업 허브", new Vector2(10.4f, 6.4f), "company", ProceduralPixelArt.Mint);
            CreateBuilding(root.transform, worldFont, "모빌리티 랩", "GARAGE · 차량 제작", new Vector2(13.0f, -6.0f), "garage", ProceduralPixelArt.Lavender);
            CreateBuilding(root.transform, worldFont, "시민 기록소", "CIVIC · 뉴스와 역사", new Vector2(0f, 8.7f), "civic", ProceduralPixelArt.Cream);
            CreateBuilding(root.transform, worldFont, "온기 식탁", "CAFE · 지역 생활", new Vector2(-11.4f, -6.4f), "home", new Color32(225, 159, 91, 255));
            CreateBuilding(root.transform, worldFont, "배움 연구실", "ACADEMY · 직업 학습", new Vector2(0.8f, -7.0f), "company", new Color32(137, 157, 211, 255));

            Vector2[] treePositions =
            {
                new Vector2(-18f, 9.5f), new Vector2(-17f, 5.0f), new Vector2(-9.3f, 8.8f),
                new Vector2(17.6f, 9.1f), new Vector2(17.2f, 4.7f), new Vector2(8.0f, 10.0f),
                new Vector2(-17.5f, -8.7f), new Vector2(-7.2f, -10.8f), new Vector2(7.0f, -10.6f),
                new Vector2(18.1f, -8.8f), new Vector2(-5.8f, 6.8f), new Vector2(6.3f, 6.6f)
            };
            for (int index = 0; index < treePositions.Length; index++)
            {
                GameObject tree = CreateSprite("City Tree " + index, root.transform, treePositions[index], ProceduralPixelArt.Tree(index % 2), SortForY(treePositions[index].y));
                CircleCollider2D collider = tree.AddComponent<CircleCollider2D>();
                collider.radius = 0.42f;
                collider.offset = new Vector2(0f, 0.35f);
            }

            GameObject beacon = CreateSprite("Life Archive Beacon", root.transform, new Vector2(0f, 1.2f), ProceduralPixelArt.CityBeacon(), 960);
            beacon.AddComponent<PixelPulse>();
            CircleCollider2D beaconCollider = beacon.AddComponent<CircleCollider2D>();
            beaconCollider.radius = 0.85f;
            beaconCollider.offset = new Vector2(0f, 1.3f);
            CreateWorldLabel(beacon.transform, worldFont, "LIFE ARCHIVE · 삶의 기록", new Vector3(0f, 4.0f, 0f), 2400, new Color32(214, 255, 240, 255), 0.026f);

            GameObject car = CreateSprite("D01 Electric Delivery Car", root.transform, new Vector2(8.8f, -1.3f), ProceduralPixelArt.Vehicle(), 930);
            BoxCollider2D carCollider = car.AddComponent<BoxCollider2D>();
            carCollider.size = new Vector2(2.7f, 1.05f);
            carCollider.offset = new Vector2(0f, 0.45f);
            CreateWorldLabel(car.transform, worldFont, "RC–D01 · CITY TEST VEHICLE", new Vector3(0f, 2.2f, 0f), 2400, ProceduralPixelArt.Cream, 0.023f);

            GameObject playerObject = new GameObject("Player");
            playerObject.transform.SetParent(root.transform);
            playerObject.transform.position = new Vector3(0f, -1.1f, 0f);
            GameObject playerVisual = new GameObject("Player Pixel Visual");
            playerVisual.transform.SetParent(playerObject.transform, false);
            SpriteRenderer playerRenderer = playerVisual.AddComponent<SpriteRenderer>();
            playerRenderer.sprite = ProceduralPixelArt.Character(true, 0);
            playerRenderer.sortingOrder = 1200;
            PixelCharacterMotion playerMotion = playerVisual.AddComponent<PixelCharacterMotion>();
            playerMotion.Initialize(0f);
            AddShadow(playerObject.transform);
            PlayerController player = playerObject.AddComponent<PlayerController>();
            player.Initialize(game, playerRenderer, playerMotion, worldFont);
            result.Player = player;

            for (int index = 0; index < CitizenSeed.Length; index++)
            {
                CitizenDefinition definition = CitizenSeed[index];
                GameObject npcObject = new GameObject("Citizen " + definition.Name);
                npcObject.transform.SetParent(root.transform);
                npcObject.transform.position = new Vector3(definition.Position.x, definition.Position.y, 0f);
                GameObject npcVisual = new GameObject("Citizen Pixel Visual");
                npcVisual.transform.SetParent(npcObject.transform, false);
                SpriteRenderer renderer = npcVisual.AddComponent<SpriteRenderer>();
                renderer.sprite = ProceduralPixelArt.Character(false, index + 1);
                renderer.sortingOrder = 1100;
                PixelCharacterMotion motion = npcVisual.AddComponent<PixelCharacterMotion>();
                motion.Initialize(index * 0.41f);
                AddShadow(npcObject.transform);
                NpcCitizen citizen = npcObject.AddComponent<NpcCitizen>();
                citizen.Initialize(game, definition, renderer, motion, worldFont, index);
                result.Citizens.Add(citizen);
            }

            result.Camera = CreateCamera(result.Player.transform);
            return result;
        }

        private static Camera CreateCamera(Transform target)
        {
            GameObject cameraObject = new GameObject("Main Camera");
            cameraObject.tag = "MainCamera";
            Camera camera = cameraObject.AddComponent<Camera>();
            camera.orthographic = true;
            camera.orthographicSize = 7.5f;
            camera.backgroundColor = new Color32(15, 35, 43, 255);
            camera.clearFlags = CameraClearFlags.SolidColor;
            camera.nearClipPlane = 0.1f;
            camera.farClipPlane = 100f;
            cameraObject.transform.position = new Vector3(0f, 0f, -10f);
            cameraObject.AddComponent<AudioListener>();
            CameraFollow follow = cameraObject.AddComponent<CameraFollow>();
            follow.Target = target;
            return camera;
        }

        private static void CreateBoundaries(Transform parent)
        {
            CreateBoundary(parent, "North Boundary", new Vector2(0f, 13.3f), new Vector2(41f, 0.5f));
            CreateBoundary(parent, "South Boundary", new Vector2(0f, -13.3f), new Vector2(41f, 0.5f));
            CreateBoundary(parent, "West Boundary", new Vector2(-20.3f, 0f), new Vector2(0.5f, 27f));
            CreateBoundary(parent, "East Boundary", new Vector2(20.3f, 0f), new Vector2(0.5f, 27f));
        }

        private static void CreateBoundary(Transform parent, string name, Vector2 position, Vector2 size)
        {
            GameObject boundary = new GameObject(name);
            boundary.transform.SetParent(parent);
            boundary.transform.position = position;
            BoxCollider2D collider = boundary.AddComponent<BoxCollider2D>();
            collider.size = size;
        }

        private static void CreateBuilding(Transform parent, Font font, string name, string subtitle, Vector2 position, string type, Color32 accent)
        {
            GameObject building = CreateSprite(name, parent, position, ProceduralPixelArt.Building(type, accent), SortForY(position.y));
            BoxCollider2D collider = building.AddComponent<BoxCollider2D>();
            collider.size = new Vector2(5.1f, 3.55f);
            collider.offset = new Vector2(0f, 2.0f);
            CreateWorldLabel(building.transform, font, name, new Vector3(0f, 5.55f, 0f), 2450, new Color32(238, 249, 239, 255), 0.032f);
            CreateWorldLabel(building.transform, font, subtitle, new Vector3(0f, 5.18f, 0f), 2449, accent, 0.021f);
        }

        private static GameObject CreateSprite(string name, Transform parent, Vector2 position, Sprite sprite, int order)
        {
            GameObject value = new GameObject(name);
            value.transform.SetParent(parent);
            value.transform.position = new Vector3(position.x, position.y, 0f);
            SpriteRenderer renderer = value.AddComponent<SpriteRenderer>();
            renderer.sprite = sprite;
            renderer.sortingOrder = order;
            return value;
        }

        private static void AddShadow(Transform parent)
        {
            GameObject shadow = new GameObject("Pixel Shadow");
            shadow.transform.SetParent(parent, false);
            shadow.transform.localPosition = new Vector3(0f, -0.08f, 0f);
            SpriteRenderer renderer = shadow.AddComponent<SpriteRenderer>();
            renderer.sprite = ProceduralPixelArt.Shadow();
            renderer.sortingOrder = 900;
        }

        public static TextMesh CreateWorldLabel(Transform parent, Font font, string text, Vector3 localPosition, int order, Color color, float characterSize)
        {
            GameObject label = new GameObject("Label " + text);
            label.transform.SetParent(parent, false);
            label.transform.localPosition = localPosition;
            TextMesh mesh = label.AddComponent<TextMesh>();
            mesh.text = text;
            mesh.font = font;
            mesh.fontSize = 48;
            mesh.characterSize = characterSize;
            mesh.anchor = TextAnchor.LowerCenter;
            mesh.alignment = TextAlignment.Center;
            mesh.color = color;
            MeshRenderer renderer = label.GetComponent<MeshRenderer>();
            if (font != null && font.material != null) renderer.sharedMaterial = font.material;
            renderer.sortingOrder = order;
            return mesh;
        }

        public static int SortForY(float y)
        {
            return 1000 - Mathf.RoundToInt(y * 12f);
        }
    }

    public sealed class PlayerController : MonoBehaviour
    {
        private SecondLifeGame game;
        private SpriteRenderer spriteRenderer;
        private PixelCharacterMotion characterMotion;
        private Rigidbody2D body;
        private TextMesh nameplate;
        private Vector2 movement;
        private const float Speed = 4.5f;

        public void Initialize(SecondLifeGame owner, SpriteRenderer renderer, PixelCharacterMotion motion, Font font)
        {
            game = owner;
            spriteRenderer = renderer;
            characterMotion = motion;
            body = gameObject.AddComponent<Rigidbody2D>();
            body.gravityScale = 0f;
            body.freezeRotation = true;
            body.interpolation = RigidbodyInterpolation2D.Interpolate;
            body.collisionDetectionMode = CollisionDetectionMode2D.Continuous;
            CapsuleCollider2D collider = gameObject.AddComponent<CapsuleCollider2D>();
            collider.size = new Vector2(0.72f, 1.05f);
            collider.offset = new Vector2(0f, 0.48f);
            nameplate = WorldFactory.CreateWorldLabel(transform, font, "새 시민", new Vector3(0f, 2.05f, 0f), 2600, Color.white, 0.036f);
        }

        public void SetIdentity(string nickname, string careerTitle)
        {
            if (nameplate != null) nameplate.text = nickname + "\n<color=#71E3C1>" + careerTitle + "</color>";
        }

        private void Update()
        {
            if (game == null || !game.WorldInputEnabled)
            {
                movement = Vector2.zero;
                if (characterMotion != null) characterMotion.SetMoving(false);
                return;
            }
            float horizontal = 0f;
            float vertical = 0f;
            if (Input.GetKey(KeyCode.A) || Input.GetKey(KeyCode.LeftArrow)) horizontal -= 1f;
            if (Input.GetKey(KeyCode.D) || Input.GetKey(KeyCode.RightArrow)) horizontal += 1f;
            if (Input.GetKey(KeyCode.S) || Input.GetKey(KeyCode.DownArrow)) vertical -= 1f;
            if (Input.GetKey(KeyCode.W) || Input.GetKey(KeyCode.UpArrow)) vertical += 1f;
            movement = new Vector2(horizontal, vertical).normalized;
            if (characterMotion != null) characterMotion.SetMoving(movement.sqrMagnitude > 0.01f);
            if (Mathf.Abs(movement.x) > 0.01f) spriteRenderer.flipX = movement.x < 0f;
            if (Input.GetKeyDown(KeyCode.E)) game.TryInteract();
        }

        private void FixedUpdate()
        {
            if (body == null) return;
            body.MovePosition(body.position + movement * Speed * Time.fixedDeltaTime);
            spriteRenderer.sortingOrder = WorldFactory.SortForY(transform.position.y) + 200;
        }
    }

    public sealed class NpcCitizen : MonoBehaviour
    {
        private SecondLifeGame game;
        private SpriteRenderer spriteRenderer;
        private PixelCharacterMotion characterMotion;
        private Rigidbody2D body;
        private TextMesh nameplate;
        private SpriteRenderer questMarker;
        private Vector2 anchor;
        private Vector2 target;
        private float waitUntil;
        private float speed;
        private System.Random random;

        public string Id { get; private set; }
        public string CitizenName { get; private set; }
        public string Profession { get; private set; }
        public string CurrentGoal { get; private set; }

        public void Initialize(SecondLifeGame owner, CitizenDefinition definition, SpriteRenderer renderer, PixelCharacterMotion motion, Font font, int seedOffset)
        {
            game = owner;
            spriteRenderer = renderer;
            characterMotion = motion;
            Id = definition.Id;
            CitizenName = definition.Name;
            Profession = definition.Profession;
            CurrentGoal = definition.Goal;
            anchor = definition.Position;
            target = anchor;
            random = new System.Random(2026 + seedOffset * 137);
            speed = 0.65f + (float)random.NextDouble() * 0.35f;
            waitUntil = Time.time + 0.4f + (float)random.NextDouble();

            body = gameObject.AddComponent<Rigidbody2D>();
            body.gravityScale = 0f;
            body.freezeRotation = true;
            body.interpolation = RigidbodyInterpolation2D.Interpolate;
            body.collisionDetectionMode = CollisionDetectionMode2D.Continuous;
            CircleCollider2D collider = gameObject.AddComponent<CircleCollider2D>();
            collider.radius = 0.38f;
            collider.offset = new Vector2(0f, 0.45f);
            nameplate = WorldFactory.CreateWorldLabel(transform, font, CitizenName + "\n<color=#F5D58B>" + Profession + "</color>", new Vector3(0f, 1.95f, 0f), 2550, Color.white, 0.035f);

            GameObject markerObject = new GameObject("Quest Marker");
            markerObject.transform.SetParent(transform, false);
            markerObject.transform.localPosition = new Vector3(0f, 2.65f, 0f);
            questMarker = markerObject.AddComponent<SpriteRenderer>();
            questMarker.sprite = ProceduralPixelArt.QuestMarker();
            questMarker.sortingOrder = 2700;
            questMarker.enabled = false;
            markerObject.AddComponent<PixelPulse>();
        }

        public void ApplyServerData(NpcDto dto)
        {
            if (dto == null) return;
            if (!string.IsNullOrWhiteSpace(dto.id)) Id = dto.id;
            if (!string.IsNullOrWhiteSpace(dto.name)) CitizenName = dto.name;
            if (!string.IsNullOrWhiteSpace(dto.professionId)) Profession = ProfessionLabel(dto.professionId);
            if (!string.IsNullOrWhiteSpace(dto.currentGoal)) CurrentGoal = dto.currentGoal;
            if (nameplate != null) nameplate.text = CitizenName + "\n<color=#F5D58B>" + Profession + "</color>";
        }

        public void SetQuestClient(bool active)
        {
            if (questMarker != null) questMarker.enabled = active;
        }

        public void SetCurrentGoal(string goal)
        {
            if (!string.IsNullOrWhiteSpace(goal)) CurrentGoal = goal.Trim();
        }

        public string InteractionLine()
        {
            return CitizenName + " · " + Profession + ": “" + CurrentGoal + "”";
        }

        private void Update()
        {
            if (body == null || game == null) return;
            if (game.State.Phase == LifePhase.Onboarding || game.State.Busy)
            {
                body.linearVelocity = Vector2.zero;
                if (characterMotion != null) characterMotion.SetMoving(false);
                return;
            }
            if (Time.time < waitUntil)
            {
                body.linearVelocity = Vector2.zero;
                if (characterMotion != null) characterMotion.SetMoving(false);
                return;
            }
            Vector2 position = body.position;
            Vector2 delta = target - position;
            if (delta.sqrMagnitude < 0.12f)
            {
                waitUntil = Time.time + 0.8f + (float)random.NextDouble() * 1.8f;
                target = anchor + new Vector2(((float)random.NextDouble() - 0.5f) * 3.4f, ((float)random.NextDouble() - 0.5f) * 1.4f);
                body.linearVelocity = Vector2.zero;
                if (characterMotion != null) characterMotion.SetMoving(false);
            }
            else
            {
                Vector2 direction = delta.normalized;
                body.linearVelocity = direction * speed;
                if (characterMotion != null) characterMotion.SetMoving(true);
                if (Mathf.Abs(direction.x) > 0.05f) spriteRenderer.flipX = direction.x < 0f;
            }
            spriteRenderer.sortingOrder = WorldFactory.SortForY(transform.position.y) + 100;
        }

        private void OnCollisionStay2D(Collision2D collision)
        {
            if (random == null) return;
            target = anchor + new Vector2(((float)random.NextDouble() - 0.5f) * 2.8f, ((float)random.NextDouble() - 0.5f) * 1.1f);
            waitUntil = Time.time + 0.45f;
        }

        public static string ProfessionLabel(string id)
        {
            switch (id)
            {
                case "carpenter": return "목수";
                case "vehicle_manufacturer": return "자동차 제조업자";
                case "electrician": return "전기 기술자";
                case "mechanic": return "정비사";
                case "vehicle_software_developer": return "차량 소프트웨어 개발자";
                case "data_analyst": return "데이터 분석가";
                case "realtor": return "부동산 중개인";
                case "car_salesperson": return "자동차 판매원";
                case "ai_engineer": return "AI 엔지니어";
                case "accountant": return "회계사";
                case "journalist": return "기자";
                case "interior_designer": return "인테리어 디자이너";
                case "transporter": return "운송업자";
                case "teacher": return "교사";
                case "chef": return "요리사";
                default: return id.Replace('_', ' ');
            }
        }
    }

    public sealed class CameraFollow : MonoBehaviour
    {
        public Transform Target;
        private Vector3 velocity;
        private float compositionOffsetX;
        private float compositionVelocity;

        public static float CalculateCompositionOffset(UIWindowManager windows)
        {
            if (windows == null || windows.ActiveMainPanel == WindowId.None) return 0f;
            return windows.ActiveRightDrawer == WindowId.None ? 3.4f : 5.2f;
        }

        private void LateUpdate()
        {
            if (Target == null) return;
            float targetOffset = CalculateCompositionOffset(SecondLifeGame.Instance == null ? null : SecondLifeGame.Instance.WindowManager);
            compositionOffsetX = Mathf.SmoothDamp(
                compositionOffsetX,
                targetOffset,
                ref compositionVelocity,
                0.18f,
                40f,
                Time.unscaledDeltaTime);
            Vector3 desired = new Vector3(
                Mathf.Clamp(Target.position.x + compositionOffsetX, -6.5f, 6.5f),
                Mathf.Clamp(Target.position.y, -5.2f, 5.2f),
                -10f);
            transform.position = Vector3.SmoothDamp(transform.position, desired, ref velocity, 0.16f, 40f, Time.unscaledDeltaTime);
        }
    }

    /// <summary>
    /// Two-beat pixel walk plus a quiet idle breath. This component lives on the
    /// visual child so animation can never move or resize the physics collider.
    /// </summary>
    public sealed class PixelCharacterMotion : MonoBehaviour
    {
        private Vector3 origin;
        private Vector3 baseScale;
        private float phase;
        private bool moving;

        public void Initialize(float phaseOffset)
        {
            origin = transform.localPosition;
            baseScale = transform.localScale;
            phase = phaseOffset;
        }

        public void SetMoving(bool value)
        {
            moving = value;
        }

        private void Awake()
        {
            origin = transform.localPosition;
            baseScale = transform.localScale;
        }

        private void Update()
        {
            if (moving)
            {
                float step = Mathf.Sin(Time.time * 10f + phase);
                float beat = step >= 0f ? 1f : -1f;
                transform.localPosition = origin + new Vector3(beat * 0.025f, Mathf.Abs(step) * 0.075f, 0f);
                transform.localScale = Vector3.Scale(baseScale, new Vector3(1f + beat * 0.025f, 1f - beat * 0.018f, 1f));
            }
            else
            {
                float breath = Mathf.Sin(Time.time * 2.25f + phase);
                transform.localPosition = origin + new Vector3(0f, breath * 0.012f, 0f);
                transform.localScale = Vector3.Scale(baseScale, new Vector3(1f - breath * 0.006f, 1f + breath * 0.009f, 1f));
            }
        }
    }

    public sealed class PixelPulse : MonoBehaviour
    {
        private Vector3 origin;

        private void Awake()
        {
            origin = transform.localPosition;
        }

        private void Update()
        {
            float wave = Mathf.Sin(Time.time * 3f) * 0.08f;
            transform.localPosition = origin + new Vector3(0f, wave, 0f);
        }
    }
}
