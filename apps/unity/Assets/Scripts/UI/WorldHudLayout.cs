using System;
using UnityEngine;

namespace SecondLife.UnityClient
{
    /// <summary>
    /// Immutable result of the world HUD layout policy. Rectangles are expressed
    /// in the same logical coordinate space used by the legacy IMGUI HUD.
    /// </summary>
    public readonly struct WorldHudLayoutResult
    {
        public float Scale { get; }
        public float LogicalWidth { get; }
        public float LogicalHeight { get; }
        public Rect LogicalScreen { get; }
        public Rect SafeView { get; }
        public Rect PlayerHud { get; }
        public Rect LocationPill { get; }
        public Rect QuestTracker { get; }
        public Rect CityLog { get; }
        public Rect InteractionPrompt { get; }
        public Rect Hotbar { get; }

        public int PermanentRectCount => 5;

        public float PermanentHudArea =>
            WorldHudLayout.Area(PlayerHud)
            + WorldHudLayout.Area(LocationPill)
            + WorldHudLayout.Area(QuestTracker)
            + WorldHudLayout.Area(CityLog)
            + WorldHudLayout.Area(Hotbar);

        public float PermanentHudAreaRatio => PermanentHudArea / WorldHudLayout.Area(LogicalScreen);
        public float SafeViewAreaRatio => WorldHudLayout.Area(SafeView) / WorldHudLayout.Area(LogicalScreen);

        internal WorldHudLayoutResult(
            float scale,
            float logicalWidth,
            float logicalHeight,
            Rect safeView,
            Rect playerHud,
            Rect locationPill,
            Rect questTracker,
            Rect cityLog,
            Rect interactionPrompt,
            Rect hotbar)
        {
            Scale = scale;
            LogicalWidth = logicalWidth;
            LogicalHeight = logicalHeight;
            LogicalScreen = new Rect(0f, 0f, logicalWidth, logicalHeight);
            SafeView = safeView;
            PlayerHud = playerHud;
            LocationPill = locationPill;
            QuestTracker = questTracker;
            CityLog = cityLog;
            InteractionPrompt = interactionPrompt;
            Hotbar = hotbar;
        }

        public Rect PermanentRectAt(int index)
        {
            switch (index)
            {
                case 0: return PlayerHud;
                case 1: return LocationPill;
                case 2: return QuestTracker;
                case 3: return CityLog;
                case 4: return Hotbar;
                default: throw new ArgumentOutOfRangeException(nameof(index));
            }
        }

        /// <summary>
        /// The interaction prompt is contextual, never part of the permanent HUD.
        /// Blocking windows suppress it even when an interactable is nearby.
        /// </summary>
        public Rect? VisibleInteractionPrompt(bool hasNearbyInteractable, bool worldInteractionBlocked)
        {
            return hasNearbyInteractable && !worldInteractionBlocked ? InteractionPrompt : (Rect?)null;
        }

        public Rect ToScreenRect(Rect logicalRect)
        {
            return new Rect(
                logicalRect.x * Scale,
                logicalRect.y * Scale,
                logicalRect.width * Scale,
                logicalRect.height * Scale);
        }
    }

    /// <summary>
    /// Pure, deterministic policy for a compact world HUD. It intentionally has
    /// no dependency on MonoBehaviour, GameObject, game state or render timing.
    /// </summary>
    public static class WorldHudLayout
    {
        public const float ReferenceWidth = 1280f;
        public const float ReferenceHeight = 720f;
        public const float MinimumScale = 0.72f;
        public const float SafeMargin = 24f;

        public const float PlayerMaxWidth = 320f;
        public const float PlayerMaxHeight = 120f;
        public const float QuestMaxWidth = 320f;
        public const float QuestMaxHeight = 140f;
        public const float LogMaxWidth = 380f;
        public const float LogMaxHeight = 120f;
        public const float HotbarMaxWidth = 520f;
        public const float HotbarMaxHeight = 70f;

        private const float PlayerWidth = 320f;
        private const float PlayerHeight = 116f;
        private const float LocationWidth = 280f;
        private const float LocationHeight = 44f;
        private const float QuestWidth = 320f;
        private const float QuestHeight = 136f;
        private const float LogWidth = 360f;
        private const float LogHeight = 120f;
        private const float InteractionWidth = 360f;
        private const float InteractionHeight = 36f;
        private const float HotbarWidth = 512f;
        private const float HotbarHeight = 64f;
        private const float SectionGap = 16f;
        private const float PromptGap = 8f;

        public static WorldHudLayoutResult Calculate(int screenWidth, int screenHeight)
        {
            if (screenWidth <= 0) throw new ArgumentOutOfRangeException(nameof(screenWidth));
            if (screenHeight <= 0) throw new ArgumentOutOfRangeException(nameof(screenHeight));

            float scale = Mathf.Max(
                MinimumScale,
                Mathf.Min(screenWidth / ReferenceWidth, screenHeight / ReferenceHeight));
            float logicalWidth = screenWidth / scale;
            float logicalHeight = screenHeight / scale;

            Rect player = new Rect(SafeMargin, SafeMargin, PlayerWidth, PlayerHeight);
            Rect location = new Rect(
                (logicalWidth - LocationWidth) * 0.5f,
                SafeMargin,
                LocationWidth,
                LocationHeight);
            Rect quest = new Rect(
                logicalWidth - SafeMargin - QuestWidth,
                SafeMargin,
                QuestWidth,
                QuestHeight);

            Rect cityLog = new Rect(
                SafeMargin,
                logicalHeight - SafeMargin - LogHeight,
                LogWidth,
                LogHeight);
            Rect hotbar = new Rect(
                (logicalWidth - HotbarWidth) * 0.5f,
                logicalHeight - SafeMargin - HotbarHeight,
                HotbarWidth,
                HotbarHeight);
            Rect interaction = new Rect(
                (logicalWidth - InteractionWidth) * 0.5f,
                hotbar.yMin - PromptGap - InteractionHeight,
                InteractionWidth,
                InteractionHeight);

            float safeTop = Mathf.Max(player.yMax, Mathf.Max(location.yMax, quest.yMax)) + SectionGap;
            float safeBottom = Mathf.Min(cityLog.yMin, interaction.yMin - SectionGap * 0.5f);
            Rect safeView = new Rect(
                SafeMargin,
                safeTop,
                logicalWidth - SafeMargin * 2f,
                Mathf.Max(0f, safeBottom - safeTop));

            return new WorldHudLayoutResult(
                scale,
                logicalWidth,
                logicalHeight,
                safeView,
                player,
                location,
                quest,
                cityLog,
                interaction,
                hotbar);
        }

        public static float Area(Rect rect)
        {
            return Mathf.Max(0f, rect.width) * Mathf.Max(0f, rect.height);
        }

        public static float IntersectionArea(Rect first, Rect second)
        {
            float width = Mathf.Max(0f, Mathf.Min(first.xMax, second.xMax) - Mathf.Max(first.xMin, second.xMin));
            float height = Mathf.Max(0f, Mathf.Min(first.yMax, second.yMax) - Mathf.Max(first.yMin, second.yMin));
            return width * height;
        }

        public static bool IsInside(Rect inner, Rect outer, float tolerance = 0.001f)
        {
            return inner.xMin >= outer.xMin - tolerance
                && inner.yMin >= outer.yMin - tolerance
                && inner.xMax <= outer.xMax + tolerance
                && inner.yMax <= outer.yMax + tolerance;
        }
    }
}
