using System;
using NUnit.Framework;

namespace SecondLife.UnityClient.Tests
{
    public sealed class UIWindowManagerTests
    {
        [Test]
        public void UILayers_HaveStableTenPointOrdering()
        {
            Assert.That((int)UILayer.World, Is.EqualTo(0));
            Assert.That((int)UILayer.Hud, Is.EqualTo(10));
            Assert.That((int)UILayer.Context, Is.EqualTo(20));
            Assert.That((int)UILayer.Drawer, Is.EqualTo(30));
            Assert.That((int)UILayer.Window, Is.EqualTo(40));
            Assert.That((int)UILayer.Modal, Is.EqualTo(50));
            Assert.That((int)UILayer.Toast, Is.EqualTo(60));
            Assert.That((int)UILayer.System, Is.EqualTo(70));
        }

        [Test]
        public void DefaultMetadata_SeparatesMainPanelsAndDrawers()
        {
            UIWindowManager windows = UIWindowManager.CreateDefault();

            WindowMetadata workshop = windows.GetMetadata(WindowId.Workshop);
            WindowMetadata contracts = windows.GetMetadata(WindowId.Contracts);
            WindowMetadata settings = windows.GetMetadata(WindowId.Settings);

            Assert.That(workshop.ExclusiveGroup, Is.EqualTo(ExclusiveGroup.MainPanel));
            Assert.That(workshop.Dock, Is.EqualTo(DockPosition.Right));
            Assert.That(workshop.BlocksWorldInput, Is.True);
            Assert.That(workshop.DefaultSize.Width, Is.GreaterThanOrEqualTo(workshop.MinimumSize.Width));
            Assert.That(workshop.DefaultSize.Height, Is.GreaterThanOrEqualTo(workshop.MinimumSize.Height));
            Assert.That(contracts.ExclusiveGroup, Is.EqualTo(ExclusiveGroup.RightDrawer));
            Assert.That(contracts.Dock, Is.EqualTo(DockPosition.Right));
            Assert.That(contracts.AllowMovement, Is.True);
            Assert.That(contracts.DimWorld, Is.False);
            Assert.That(settings.ExclusiveGroup, Is.EqualTo(ExclusiveGroup.RightDrawer));
            Assert.That(settings.AllowMovement, Is.False);
        }

        [Test]
        public void DefaultMetadata_RegistersSharedFutureWindowCatalog()
        {
            UIWindowManager windows = UIWindowManager.CreateDefault();
            WindowId[] expected =
            {
                WindowId.Character, WindowId.Inventory, WindowId.Job, WindowId.Recruitment,
                WindowId.Housing, WindowId.RealEstate, WindowId.Bank, WindowId.StockMarket,
                WindowId.Ranking, WindowId.LifeHall, WindowId.Relationship, WindowId.LifeHistory,
                WindowId.NpcConversation, WindowId.MiniGame
            };

            foreach (WindowId id in expected)
            {
                Assert.That(windows.TryGetMetadata(id, out WindowMetadata definition), Is.True, id.ToString());
                Assert.That(definition.DefaultSize.Width, Is.GreaterThanOrEqualTo(definition.MinimumSize.Width), id.ToString());
                Assert.That(definition.DefaultSize.Height, Is.GreaterThanOrEqualTo(definition.MinimumSize.Height), id.ToString());
            }
            Assert.That(windows.GetMetadata(WindowId.NpcConversation).Layer, Is.EqualTo(UILayer.Context));
            Assert.That(windows.GetMetadata(WindowId.NpcConversation).ExclusiveGroup, Is.EqualTo(ExclusiveGroup.Context));
        }

        [Test]
        public void ContextAndDrawer_CanCoexistUntilMainPanelOpens()
        {
            UIWindowManager windows = UIWindowManager.CreateDefault();
            windows.Open(WindowId.NpcConversation);
            windows.OpenDrawer(WindowId.Contracts);

            Assert.That(windows.ActiveContext, Is.EqualTo(WindowId.NpcConversation));
            Assert.That(windows.ActiveRightDrawer, Is.EqualTo(WindowId.Contracts));
            Assert.That(windows.OpenWindows.Count, Is.EqualTo(2));

            windows.Open(WindowId.Workshop);

            Assert.That(windows.ActiveContext, Is.EqualTo(WindowId.None));
            Assert.That(windows.ActiveMainPanel, Is.EqualTo(WindowId.Workshop));
            Assert.That(windows.ActiveRightDrawer, Is.EqualTo(WindowId.Contracts));
            Assert.That(windows.OpenWindows.Count, Is.EqualTo(2));
        }

        [Test]
        public void Open_MainPanelReplacesOnlyMainPanel()
        {
            UIWindowManager windows = UIWindowManager.CreateDefault();
            windows.Open(WindowId.Workshop);
            windows.Open(WindowId.Home);

            Assert.That(windows.IsOpen(WindowId.Workshop), Is.False);
            Assert.That(windows.ActiveMainPanel, Is.EqualTo(WindowId.Home));
            Assert.That(windows.OpenWindows.Count, Is.EqualTo(1));
        }

        [Test]
        public void OpenDrawer_ReplacesOnlyRightDrawer()
        {
            UIWindowManager windows = UIWindowManager.CreateDefault();
            windows.OpenDrawer(WindowId.Contracts);
            windows.OpenDrawer(WindowId.News);

            Assert.That(windows.IsOpen(WindowId.Contracts), Is.False);
            Assert.That(windows.ActiveRightDrawer, Is.EqualTo(WindowId.News));
            Assert.That(windows.OpenWindows.Count, Is.EqualTo(1));
        }

        [Test]
        public void MainPanelAndRightDrawer_CanCoexistOnePerGroup()
        {
            UIWindowManager windows = UIWindowManager.CreateDefault();
            windows.Open(WindowId.Product);
            windows.OpenDrawer(WindowId.Contracts);

            Assert.That(windows.ActiveMainPanel, Is.EqualTo(WindowId.Product));
            Assert.That(windows.ActiveRightDrawer, Is.EqualTo(WindowId.Contracts));
            Assert.That(windows.OpenWindows.Count, Is.EqualTo(2));
        }

        [Test]
        public void Toggle_OpensThenClosesSameWindow()
        {
            UIWindowManager windows = UIWindowManager.CreateDefault();

            Assert.That(windows.Toggle(WindowId.Company), Is.True);
            Assert.That(windows.IsOpen(WindowId.Company), Is.True);
            Assert.That(windows.Toggle(WindowId.Company), Is.True);
            Assert.That(windows.IsOpen(WindowId.Company), Is.False);
        }

        [Test]
        public void CloseTop_UsesWindowLayerBeforeDrawerOpenOrder()
        {
            UIWindowManager windows = UIWindowManager.CreateDefault();
            windows.OpenDrawer(WindowId.News);
            windows.Open(WindowId.Home);

            Assert.That(windows.TopWindow, Is.EqualTo(WindowId.Home));
            Assert.That(windows.CloseTop(), Is.True);
            Assert.That(windows.IsOpen(WindowId.News), Is.True);
            Assert.That(windows.IsOpen(WindowId.Home), Is.False);
        }

        [Test]
        public void CloseTop_ClosesModalBeforeDrawerAndMainPanel()
        {
            UIWindowManager windows = UIWindowManager.CreateDefault();
            windows.Open(WindowId.Workshop);
            windows.OpenDrawer(WindowId.Contracts);
            windows.ShowModal(WindowId.ConfirmationModal);

            Assert.That(windows.TopWindow, Is.EqualTo(WindowId.ConfirmationModal));
            windows.CloseTop();
            Assert.That(windows.IsOpen(WindowId.ConfirmationModal), Is.False);
            Assert.That(windows.IsOpen(WindowId.Contracts), Is.True);
            Assert.That(windows.IsOpen(WindowId.Workshop), Is.True);
        }

        [Test]
        public void CloseTop_SkipsWindowsThatRejectEscape()
        {
            UIWindowManager windows = new UIWindowManager(new[]
            {
                new WindowMetadata(WindowId.SystemModal, "고정", UILayer.System, DockPosition.Center, ExclusiveGroup.None,
                    new UISize(500f, 260f), new UISize(300f, 180f), true, false, false, true),
                new WindowMetadata(WindowId.ConfirmationModal, "닫기", UILayer.Modal, DockPosition.Center, ExclusiveGroup.None,
                    new UISize(500f, 260f), new UISize(300f, 180f), true, false, true, true)
            });
            windows.Open(WindowId.SystemModal);
            windows.Open(WindowId.ConfirmationModal);

            Assert.That(windows.TopWindow, Is.EqualTo(WindowId.SystemModal));
            Assert.That(windows.CloseTop(), Is.True);
            Assert.That(windows.IsOpen(WindowId.SystemModal), Is.True);
            Assert.That(windows.IsOpen(WindowId.ConfirmationModal), Is.False);
            Assert.That(windows.CloseTop(), Is.False);
        }

        [Test]
        public void CloseAll_ClosesWindowsWithoutClearingToasts()
        {
            UIWindowManager windows = UIWindowManager.CreateDefault();
            windows.Open(WindowId.Home);
            windows.OpenDrawer(WindowId.News);
            windows.ShowToast("기록됨");

            Assert.That(windows.CloseAll(), Is.True);
            Assert.That(windows.HasOpenWindows, Is.False);
            Assert.That(windows.Toasts.Count, Is.EqualTo(1));
            Assert.That(windows.CloseAll(), Is.False);
        }

        [Test]
        public void OpenDrawer_RejectsMainPanel()
        {
            UIWindowManager windows = UIWindowManager.CreateDefault();
            Assert.Throws<InvalidOperationException>(() => windows.OpenDrawer(WindowId.Workshop));
        }

        [Test]
        public void ReplaceDrawer_NoneClosesCurrentDrawer()
        {
            UIWindowManager windows = UIWindowManager.CreateDefault();
            windows.OpenDrawer(WindowId.Contracts);

            Assert.That(windows.ReplaceDrawer(WindowId.None), Is.True);
            Assert.That(windows.ActiveRightDrawer, Is.EqualTo(WindowId.None));
            Assert.That(windows.ReplaceDrawer(WindowId.None), Is.False);
        }

        [Test]
        public void ShowModal_ValidatesLayer()
        {
            UIWindowManager windows = UIWindowManager.CreateDefault();

            Assert.That(windows.ShowModal(WindowId.SystemModal), Is.True);
            Assert.That(windows.IsOpen(WindowId.SystemModal), Is.True);
            Assert.Throws<InvalidOperationException>(() => windows.ShowModal(WindowId.News));
        }

        [Test]
        public void MovementPolicy_DrawerAllowsButMainPanelBlocks()
        {
            UIWindowManager windows = UIWindowManager.CreateDefault();
            Assert.That(windows.AllowMovement, Is.True);
            Assert.That(windows.BlocksWorldInput, Is.False);

            windows.OpenDrawer(WindowId.Contracts);
            Assert.That(windows.AllowMovement, Is.True);
            Assert.That(windows.BlocksWorldInput, Is.False);

            windows.Open(WindowId.Workshop);
            Assert.That(windows.AllowMovement, Is.False);
            Assert.That(windows.BlocksWorldInput, Is.True);
        }

        [Test]
        public void MovementPolicy_SettingsDrawerProtectsTextInput()
        {
            UIWindowManager windows = UIWindowManager.CreateDefault();
            windows.OpenDrawer(WindowId.Settings);

            Assert.That(windows.BlocksWorldInput, Is.True);
            Assert.That(windows.AllowMovement, Is.False);
        }

        [Test]
        public void ToastQueue_KeepsFirstThreeActiveAndQueuesOverflow()
        {
            UIWindowManager windows = UIWindowManager.CreateDefault();
            windows.ShowToast("one");
            windows.ShowToast("two");
            windows.ShowToast("three");
            ToastNotification newest = windows.ShowToast("four");

            Assert.That(windows.Toasts.Count, Is.EqualTo(UIWindowManager.MaximumToasts));
            Assert.That(windows.Toasts[0].Message, Is.EqualTo("one"));
            Assert.That(windows.Toasts[2].Message, Is.EqualTo("three"));
            Assert.That(windows.PendingToastCount, Is.EqualTo(1));
            Assert.That(windows.PendingToasts[0].Message, Is.EqualTo("four"));
            Assert.That(newest.IsActive, Is.False);
            Assert.That(newest.Sequence, Is.EqualTo(4));
        }

        [Test]
        public void ToastQueue_PromotesPendingAfterAnActiveToastExpires()
        {
            UIWindowManager windows = UIWindowManager.CreateDefault();
            windows.ShowToast("short", 1f);
            windows.ShowToast("long-a", 4f);
            windows.ShowToast("long-b", 4f);
            ToastNotification pending = windows.ShowToast("pending", 2f);

            windows.Tick(1f);

            Assert.That(windows.Toasts.Count, Is.EqualTo(3));
            Assert.That(windows.PendingToastCount, Is.EqualTo(0));
            Assert.That(windows.Toasts[2], Is.SameAs(pending));
            Assert.That(pending.IsActive, Is.True);

            windows.Tick(2f);
            Assert.That(pending.IsActive, Is.False);
            Assert.That(windows.Toasts.Count, Is.EqualTo(2));
        }

        [Test]
        public void ToastQueue_TickExpiresAutomatically()
        {
            UIWindowManager windows = UIWindowManager.CreateDefault();
            windows.ShowToast("short", 1f);
            windows.ShowToast("long", 3f);

            windows.Tick(1f);
            Assert.That(windows.Toasts.Count, Is.EqualTo(1));
            Assert.That(windows.Toasts[0].Message, Is.EqualTo("long"));

            windows.Tick(2f);
            Assert.That(windows.Toasts, Is.Empty);
        }

        [Test]
        public void ToastQueue_PromotesPendingInFifoOrder()
        {
            UIWindowManager windows = UIWindowManager.CreateDefault();
            windows.ShowToast("active-a", 1f);
            windows.ShowToast("active-b", 1f);
            windows.ShowToast("active-c", 1f);
            windows.ShowToast("pending-a", 2f);
            windows.ShowToast("pending-b", 2f);

            windows.Tick(1f);

            Assert.That(windows.Toasts.Count, Is.EqualTo(2));
            Assert.That(windows.Toasts[0].Message, Is.EqualTo("pending-a"));
            Assert.That(windows.Toasts[1].Message, Is.EqualTo("pending-b"));
            Assert.That(windows.PendingToastCount, Is.EqualTo(0));
        }

        [Test]
        public void ClearToasts_ClearsActiveAndPendingAndUpdatesActiveState()
        {
            UIWindowManager windows = UIWindowManager.CreateDefault();
            ToastNotification active = windows.ShowToast("one");
            windows.ShowToast("two");
            windows.ShowToast("three");
            windows.ShowToast("pending");

            Assert.That(windows.ClearToasts(), Is.True);
            Assert.That(active.IsActive, Is.False);
            Assert.That(windows.Toasts, Is.Empty);
            Assert.That(windows.PendingToasts, Is.Empty);
        }

        [Test]
        public void ToastQueue_RejectsInvalidInputAndNegativeTime()
        {
            UIWindowManager windows = UIWindowManager.CreateDefault();
            Assert.Throws<ArgumentException>(() => windows.ShowToast("  "));
            Assert.Throws<ArgumentOutOfRangeException>(() => windows.ShowToast("message", 0f));
            Assert.Throws<ArgumentOutOfRangeException>(() => windows.Tick(-0.1f));
        }

        [Test]
        public void Events_FireOnlyWhenStateChanges()
        {
            UIWindowManager windows = UIWindowManager.CreateDefault();
            int windowEvents = 0;
            int toastEvents = 0;
            windows.WindowsChanged += () => windowEvents++;
            windows.ToastsChanged += () => toastEvents++;

            windows.Open(WindowId.Home);
            windows.Open(WindowId.Home);
            windows.Close(WindowId.News);
            windows.ShowToast("hello", 1f);
            windows.Tick(1f);

            Assert.That(windowEvents, Is.EqualTo(1));
            Assert.That(toastEvents, Is.EqualTo(2));
        }

        [Test]
        public void OverlayCompatibility_RoundTripsAllLegacyPages()
        {
            OverlayPage[] pages =
            {
                OverlayPage.Contracts,
                OverlayPage.Workshop,
                OverlayPage.Product,
                OverlayPage.Home,
                OverlayPage.Company,
                OverlayPage.News,
                OverlayPage.Settings
            };
            foreach (OverlayPage page in pages)
            {
                WindowId id = OverlayWindowCompatibility.ToWindowId(page);
                Assert.That(id, Is.Not.EqualTo(WindowId.None));
                Assert.That(OverlayWindowCompatibility.ToOverlayPage(id), Is.EqualTo(page));
            }
            Assert.That(OverlayWindowCompatibility.ToWindowId(OverlayPage.None), Is.EqualTo(WindowId.None));
            Assert.That(OverlayWindowCompatibility.ToOverlayPage(WindowId.ConfirmationModal), Is.EqualTo(OverlayPage.None));
        }
    }
}
