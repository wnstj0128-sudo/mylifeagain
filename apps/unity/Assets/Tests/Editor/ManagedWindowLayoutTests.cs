using NUnit.Framework;
using UnityEngine;

namespace SecondLife.UnityClient.Tests
{
    public sealed class ManagedWindowLayoutTests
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
        public void DrawerAndMain_DoNotOverlapOrLeaveScreen(int screenWidth, int screenHeight)
        {
            WorldHudLayoutResult hud = WorldHudLayout.Calculate(screenWidth, screenHeight);
            UIWindowManager windows = UIWindowManager.CreateDefault();
            windows.Open(WindowId.Company);
            windows.OpenDrawer(WindowId.Contracts);

            ManagedWindowLayoutResult layout = ManagedWindowLayout.Calculate(
                hud.LogicalWidth, hud.LogicalHeight, windows, hud);

            Assert.That(layout.Main.HasValue, Is.True);
            Assert.That(layout.Drawer.HasValue, Is.True);
            Assert.That(WorldHudLayout.IsInside(layout.Main.Value, hud.LogicalScreen), Is.True);
            Assert.That(WorldHudLayout.IsInside(layout.Drawer.Value, hud.LogicalScreen), Is.True);
            Assert.That(WorldHudLayout.IntersectionArea(layout.Main.Value, layout.Drawer.Value), Is.EqualTo(0f).Within(0.001f));
        }

        [TestCaseSource(nameof(SupportedResolutions))]
        public void ToastColumn_AvoidsManagedWindowsAndScreenEdges(int screenWidth, int screenHeight)
        {
            WorldHudLayoutResult hud = WorldHudLayout.Calculate(screenWidth, screenHeight);
            UIWindowManager windows = UIWindowManager.CreateDefault();
            windows.Open(WindowId.Company);
            windows.OpenDrawer(WindowId.Contracts);

            ManagedWindowLayoutResult layout = ManagedWindowLayout.Calculate(
                hud.LogicalWidth, hud.LogicalHeight, windows, hud);

            Assert.That(WorldHudLayout.IsInside(layout.ToastColumn, hud.LogicalScreen), Is.True);
            Assert.That(WorldHudLayout.IntersectionArea(layout.ToastColumn, layout.Main.Value), Is.EqualTo(0f).Within(0.001f));
            Assert.That(WorldHudLayout.IntersectionArea(layout.ToastColumn, layout.Drawer.Value), Is.EqualTo(0f).Within(0.001f));
        }

        [TestCaseSource(nameof(SupportedResolutions))]
        public void DrawerToastColumn_AvoidsLocationAndDrawer(int screenWidth, int screenHeight)
        {
            WorldHudLayoutResult hud = WorldHudLayout.Calculate(screenWidth, screenHeight);
            UIWindowManager windows = UIWindowManager.CreateDefault();
            windows.OpenDrawer(WindowId.News);

            ManagedWindowLayoutResult layout = ManagedWindowLayout.Calculate(
                hud.LogicalWidth, hud.LogicalHeight, windows, hud);

            Assert.That(WorldHudLayout.IntersectionArea(layout.ToastColumn, layout.Drawer.Value), Is.EqualTo(0f).Within(0.001f));
            Assert.That(WorldHudLayout.IntersectionArea(layout.ToastColumn, hud.LocationPill), Is.EqualTo(0f).Within(0.001f));
        }

        [TestCaseSource(nameof(SupportedResolutions))]
        public void ConversationAndDrawer_CanCoexistWithoutOverlap(int screenWidth, int screenHeight)
        {
            WorldHudLayoutResult hud = WorldHudLayout.Calculate(screenWidth, screenHeight);
            UIWindowManager windows = UIWindowManager.CreateDefault();
            windows.Open(WindowId.NpcConversation);
            windows.OpenDrawer(WindowId.Contracts);

            ManagedWindowLayoutResult layout = ManagedWindowLayout.Calculate(
                hud.LogicalWidth, hud.LogicalHeight, windows, hud);

            Assert.That(layout.Context.HasValue, Is.True);
            Assert.That(layout.Drawer.HasValue, Is.True);
            Assert.That(WorldHudLayout.IsInside(layout.Context.Value, hud.LogicalScreen), Is.True);
            Assert.That(WorldHudLayout.IntersectionArea(layout.Context.Value, layout.Drawer.Value), Is.EqualTo(0f).Within(0.001f));
            Assert.That(WorldHudLayout.IntersectionArea(layout.Context.Value, hud.Hotbar), Is.EqualTo(0f).Within(0.001f));
            Rect playerSafeCore = new Rect(
                hud.LogicalWidth * 0.42f,
                hud.LogicalHeight * 0.35f,
                hud.LogicalWidth * 0.16f,
                hud.LogicalHeight * 0.30f);
            Assert.That(WorldHudLayout.IntersectionArea(layout.Context.Value, playerSafeCore), Is.EqualTo(0f).Within(0.001f));
        }

        [TestCaseSource(nameof(SupportedResolutions))]
        public void MainWindow_DocksRightAndLeavesWorldColumn(int screenWidth, int screenHeight)
        {
            WorldHudLayoutResult hud = WorldHudLayout.Calculate(screenWidth, screenHeight);
            UIWindowManager windows = UIWindowManager.CreateDefault();
            windows.Open(WindowId.Company);

            ManagedWindowLayoutResult layout = ManagedWindowLayout.Calculate(
                hud.LogicalWidth, hud.LogicalHeight, windows, hud);

            Assert.That(layout.Main.HasValue, Is.True);
            Assert.That(layout.Main.Value.xMin, Is.GreaterThanOrEqualTo(hud.LogicalWidth * 0.30f));
            Assert.That(WorldHudLayout.IntersectionArea(layout.ToastColumn, layout.Main.Value), Is.EqualTo(0f).Within(0.001f));
        }

        [Test]
        public void CameraComposition_ShiftsPlayerAwayFromRightDockedWindows()
        {
            UIWindowManager windows = UIWindowManager.CreateDefault();
            Assert.That(CameraFollow.CalculateCompositionOffset(windows), Is.EqualTo(0f));

            windows.Open(WindowId.Company);
            Assert.That(CameraFollow.CalculateCompositionOffset(windows), Is.EqualTo(3.4f).Within(0.001f));

            windows.OpenDrawer(WindowId.Contracts);
            Assert.That(CameraFollow.CalculateCompositionOffset(windows), Is.EqualTo(5.2f).Within(0.001f));
        }

        [Test]
        public void InvalidInputs_AreRejected()
        {
            WorldHudLayoutResult hud = WorldHudLayout.Calculate(1280, 720);
            UIWindowManager windows = UIWindowManager.CreateDefault();
            Assert.Throws<System.ArgumentOutOfRangeException>(() => ManagedWindowLayout.Calculate(0f, 720f, windows, hud));
            Assert.Throws<System.ArgumentOutOfRangeException>(() => ManagedWindowLayout.Calculate(1280f, 0f, windows, hud));
            Assert.Throws<System.ArgumentNullException>(() => ManagedWindowLayout.Calculate(1280f, 720f, null, hud));
        }

        private static TestCaseData Resolution(int width, int height)
        {
            return new TestCaseData(width, height).SetName("ManagedWindows_" + width + "x" + height);
        }
    }
}
