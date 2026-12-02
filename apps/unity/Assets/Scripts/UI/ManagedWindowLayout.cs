using UnityEngine;

namespace SecondLife.UnityClient
{
    /// <summary>
    /// Deterministic layout for managed drawers, windows, context panels, modals
    /// and the transient toast column. Keeping this policy outside GameHud makes
    /// overlap and safe-area rules testable without entering Play Mode.
    /// </summary>
    public readonly struct ManagedWindowLayoutResult
    {
        public Rect? Drawer { get; }
        public Rect? Main { get; }
        public Rect? Context { get; }
        public Rect? Modal { get; }
        public Rect ToastColumn { get; }

        internal ManagedWindowLayoutResult(Rect? drawer, Rect? main, Rect? context, Rect? modal, Rect toastColumn)
        {
            Drawer = drawer;
            Main = main;
            Context = context;
            Modal = modal;
            ToastColumn = toastColumn;
        }
    }

    public static class ManagedWindowLayout
    {
        public const float Margin = 24f;
        public const float Gap = 12f;
        public const float MaximumDrawerWidth = 420f;
        public const float ToastMaximumWidth = 340f;
        public const float ToastMinimumWidth = 160f;
        public const float ToastItemHeight = 50f;
        public const float ToastItemGap = 8f;

        public static ManagedWindowLayoutResult Calculate(
            float width,
            float height,
            UIWindowManager windows,
            WorldHudLayoutResult hud)
        {
            if (width <= 0f) throw new System.ArgumentOutOfRangeException(nameof(width));
            if (height <= 0f) throw new System.ArgumentOutOfRangeException(nameof(height));
            if (windows == null) throw new System.ArgumentNullException(nameof(windows));

            Rect? drawer = CalculateDrawer(width, height, windows);
            Rect? main = CalculateMain(width, height, windows, drawer);
            Rect? context = CalculateContext(width, height, windows);
            Rect? modal = CalculateModal(width, height, windows);
            Rect toast = CalculateToastColumn(width, main, drawer, hud);
            return new ManagedWindowLayoutResult(drawer, main, context, modal, toast);
        }

        private static Rect? CalculateDrawer(float width, float height, UIWindowManager windows)
        {
            WindowId id = windows.ActiveRightDrawer;
            if (id == WindowId.None) return null;
            WindowMetadata metadata = windows.GetMetadata(id);
            float drawerWidth = Mathf.Clamp(width * 0.21f, metadata.MinimumSize.Width,
                Mathf.Max(MaximumDrawerWidth, metadata.DefaultSize.Width));
            return new Rect(
                width - drawerWidth - Margin,
                Margin,
                drawerWidth,
                Mathf.Max(metadata.MinimumSize.Height, height - 112f));
        }

        private static Rect? CalculateMain(float width, float height, UIWindowManager windows, Rect? drawer)
        {
            WindowId id = windows.ActiveMainPanel;
            if (id == WindowId.None) return null;
            WindowMetadata metadata = windows.GetMetadata(id);
            float availableRight = drawer.HasValue ? drawer.Value.xMin - 18f : width;
            float maximumWidth = Mathf.Max(metadata.MinimumSize.Width, availableRight - 72f);
            float panelWidth = Mathf.Clamp(
                availableRight * 0.58f,
                metadata.MinimumSize.Width,
                Mathf.Min(metadata.DefaultSize.Width, maximumWidth));
            float panelHeight = Mathf.Clamp(height * 0.64f, metadata.MinimumSize.Height, metadata.DefaultSize.Height);
            float rightInset = drawer.HasValue ? 0f : Margin;
            return new Rect(
                availableRight - panelWidth - rightInset,
                height * 0.5f - panelHeight * 0.5f - 18f,
                panelWidth,
                panelHeight);
        }

        private static Rect? CalculateContext(float width, float height, UIWindowManager windows)
        {
            WindowId id = windows.ActiveContext;
            if (id == WindowId.None) return null;
            WindowMetadata metadata = windows.GetMetadata(id);
            float contextWidth = Mathf.Min(metadata.DefaultSize.Width, width * 0.44f);
            float contextHeight = Mathf.Min(metadata.DefaultSize.Height, height * 0.34f);
            return new Rect(
                Margin,
                height - contextHeight - 88f,
                contextWidth,
                contextHeight);
        }

        private static Rect? CalculateModal(float width, float height, UIWindowManager windows)
        {
            WindowId id = windows.TopWindow;
            if (id == WindowId.None || windows.GetMetadata(id).Layer != UILayer.Modal) return null;
            WindowMetadata metadata = windows.GetMetadata(id);
            float modalWidth = Mathf.Min(metadata.DefaultSize.Width, width - 80f);
            float modalHeight = Mathf.Min(metadata.DefaultSize.Height, height - 160f);
            return new Rect(
                width * 0.5f - modalWidth * 0.5f,
                height * 0.5f - modalHeight * 0.5f,
                modalWidth,
                modalHeight);
        }

        private static Rect CalculateToastColumn(
            float width,
            Rect? main,
            Rect? drawer,
            WorldHudLayoutResult hud)
        {
            float toastWidth;
            float x;
            float y;
            if (main.HasValue)
            {
                toastWidth = Mathf.Clamp(main.Value.xMin - Margin - Gap * 2f,
                    ToastMinimumWidth, 260f);
                x = main.Value.xMin - toastWidth - Gap;
                y = hud.QuestTracker.yMax + Gap;
            }
            else
            {
                float rightBoundary = drawer.HasValue ? drawer.Value.xMin - Margin : width - Margin;
                toastWidth = Mathf.Min(ToastMaximumWidth, width * 0.30f);
                x = Mathf.Max(Margin, rightBoundary - toastWidth);
                y = drawer.HasValue ? hud.LocationPill.yMax + Gap : hud.QuestTracker.yMax + Gap;
            }

            float height = UIWindowManager.MaximumToasts * ToastItemHeight
                + (UIWindowManager.MaximumToasts - 1) * ToastItemGap;
            return new Rect(x, y, toastWidth, height);
        }
    }
}
