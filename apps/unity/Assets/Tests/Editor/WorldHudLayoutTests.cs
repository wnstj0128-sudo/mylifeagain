using NUnit.Framework;
using UnityEngine;

namespace SecondLife.UnityClient.Tests
{
    public sealed class WorldHudLayoutTests
    {
        private static readonly TestCaseData[] SupportedResolutions =
        {
            Resolution(1280, 720),
            Resolution(1366, 768),
            Resolution(1920, 1080),
            Resolution(2560, 1440),
            Resolution(3440, 1440)
        };

        [TestCaseSource(nameof(SupportedResolutions))]
        public void PermanentHud_StaysOutsideSafeViewAndInsideScreen(int width, int height)
        {
            WorldHudLayoutResult layout = WorldHudLayout.Calculate(width, height);

            for (int index = 0; index < layout.PermanentRectCount; index++)
            {
                Rect rect = layout.PermanentRectAt(index);
                Assert.That(WorldHudLayout.IsInside(rect, layout.LogicalScreen), Is.True,
                    "Permanent HUD rect " + index + " overflowed at " + width + "x" + height + ": " + rect);
                Assert.That(WorldHudLayout.IntersectionArea(rect, layout.SafeView), Is.EqualTo(0f).Within(0.001f),
                    "Permanent HUD rect " + index + " entered SafeView at " + width + "x" + height);
            }
        }

        [TestCaseSource(nameof(SupportedResolutions))]
        public void PermanentHud_UsesLessThanQuarterOfScreen(int width, int height)
        {
            WorldHudLayoutResult layout = WorldHudLayout.Calculate(width, height);

            Assert.That(layout.PermanentHudAreaRatio, Is.LessThan(0.25f),
                "Permanent HUD area was " + layout.PermanentHudAreaRatio.ToString("P1") + " at " + width + "x" + height);
        }

        [TestCaseSource(nameof(SupportedResolutions))]
        public void SafeView_IsCenteredAndApproximatelyHalfOfScreen(int width, int height)
        {
            WorldHudLayoutResult layout = WorldHudLayout.Calculate(width, height);
            Vector2 safeCenter = layout.SafeView.center;
            Vector2 screenCenter = layout.LogicalScreen.center;

            Assert.That(layout.SafeViewAreaRatio, Is.InRange(0.50f, 0.56f));
            Assert.That(Mathf.Abs(safeCenter.x - screenCenter.x), Is.LessThanOrEqualTo(WorldHudLayout.SafeMargin));
            Assert.That(Mathf.Abs(safeCenter.y - screenCenter.y), Is.LessThanOrEqualTo(WorldHudLayout.SafeMargin));
        }

        [TestCaseSource(nameof(SupportedResolutions))]
        public void PermanentHudRects_DoNotOverlapEachOther(int width, int height)
        {
            WorldHudLayoutResult layout = WorldHudLayout.Calculate(width, height);

            for (int first = 0; first < layout.PermanentRectCount; first++)
            {
                for (int second = first + 1; second < layout.PermanentRectCount; second++)
                {
                    Assert.That(
                        WorldHudLayout.IntersectionArea(layout.PermanentRectAt(first), layout.PermanentRectAt(second)),
                        Is.EqualTo(0f).Within(0.001f),
                        "Permanent HUD rects " + first + " and " + second + " overlap at " + width + "x" + height);
                }
            }
        }

        [TestCaseSource(nameof(SupportedResolutions))]
        public void ContextualPrompt_IsConditionalAndDoesNotEnterSafeView(int width, int height)
        {
            WorldHudLayoutResult layout = WorldHudLayout.Calculate(width, height);

            Assert.That(layout.VisibleInteractionPrompt(false, false), Is.Null);
            Assert.That(layout.VisibleInteractionPrompt(true, true), Is.Null);
            Rect? visible = layout.VisibleInteractionPrompt(true, false);
            Assert.That(visible.HasValue, Is.True);
            Assert.That(WorldHudLayout.IsInside(visible.Value, layout.LogicalScreen), Is.True);
            Assert.That(WorldHudLayout.IntersectionArea(visible.Value, layout.SafeView), Is.EqualTo(0f).Within(0.001f));
        }

        [Test]
        public void Baseline1280_UsesRequiredSafeMarginAndCompactBounds()
        {
            WorldHudLayoutResult layout = WorldHudLayout.Calculate(1280, 720);

            Assert.That(layout.Scale, Is.EqualTo(1f).Within(0.001f));
            Assert.That(layout.PlayerHud.xMin, Is.EqualTo(WorldHudLayout.SafeMargin).Within(0.001f));
            Assert.That(layout.PlayerHud.yMin, Is.EqualTo(WorldHudLayout.SafeMargin).Within(0.001f));
            Assert.That(layout.PlayerHud.width, Is.LessThanOrEqualTo(WorldHudLayout.PlayerMaxWidth));
            Assert.That(layout.PlayerHud.height, Is.LessThanOrEqualTo(WorldHudLayout.PlayerMaxHeight));
            Assert.That(layout.QuestTracker.width, Is.LessThanOrEqualTo(WorldHudLayout.QuestMaxWidth));
            Assert.That(layout.QuestTracker.height, Is.LessThanOrEqualTo(WorldHudLayout.QuestMaxHeight));
            Assert.That(layout.CityLog.width, Is.LessThanOrEqualTo(WorldHudLayout.LogMaxWidth));
            Assert.That(layout.CityLog.height, Is.LessThanOrEqualTo(WorldHudLayout.LogMaxHeight));
            Assert.That(layout.Hotbar.width, Is.LessThanOrEqualTo(WorldHudLayout.HotbarMaxWidth));
            Assert.That(layout.Hotbar.height, Is.LessThanOrEqualTo(WorldHudLayout.HotbarMaxHeight));
        }

        [TestCase(1280, 720, 1f)]
        [TestCase(1366, 768, 1.0666667f)]
        [TestCase(1920, 1080, 1.5f)]
        [TestCase(2560, 1440, 2f)]
        [TestCase(3440, 1440, 2f)]
        public void Scale_MatchesLegacyImGuiLogicalPolicy(int width, int height, float expectedScale)
        {
            WorldHudLayoutResult layout = WorldHudLayout.Calculate(width, height);

            Assert.That(layout.Scale, Is.EqualTo(expectedScale).Within(0.0001f));
            Assert.That(layout.LogicalWidth * layout.Scale, Is.EqualTo(width).Within(0.01f));
            Assert.That(layout.LogicalHeight * layout.Scale, Is.EqualTo(height).Within(0.01f));
        }

        [TestCaseSource(nameof(SupportedResolutions))]
        public void LogicalRects_MapBackInsidePhysicalScreen(int width, int height)
        {
            WorldHudLayoutResult layout = WorldHudLayout.Calculate(width, height);
            Rect physicalScreen = new Rect(0f, 0f, width, height);

            Assert.That(WorldHudLayout.IsInside(layout.ToScreenRect(layout.SafeView), physicalScreen, 0.01f), Is.True);
            for (int index = 0; index < layout.PermanentRectCount; index++)
            {
                Assert.That(
                    WorldHudLayout.IsInside(layout.ToScreenRect(layout.PermanentRectAt(index)), physicalScreen, 0.01f),
                    Is.True);
            }
        }

        [Test]
        public void InvalidResolution_IsRejected()
        {
            Assert.Throws<System.ArgumentOutOfRangeException>(() => WorldHudLayout.Calculate(0, 720));
            Assert.Throws<System.ArgumentOutOfRangeException>(() => WorldHudLayout.Calculate(1280, 0));
        }

        private static TestCaseData Resolution(int width, int height)
        {
            return new TestCaseData(width, height).SetName("WorldHud_" + width + "x" + height);
        }
    }
}
