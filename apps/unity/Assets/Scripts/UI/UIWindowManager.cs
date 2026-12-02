using System;
using System.Collections.Generic;
using System.Collections.ObjectModel;

namespace SecondLife.UnityClient
{
    public enum UILayer
    {
        World = 0,
        Hud = 10,
        Context = 20,
        Drawer = 30,
        Window = 40,
        Modal = 50,
        Toast = 60,
        System = 70
    }

    public enum WindowId
    {
        None = 0,
        Contracts,
        Workshop,
        Product,
        Home,
        Company,
        News,
        Settings,
        CitizenProfile,
        Character,
        Inventory,
        Job,
        Recruitment,
        Housing,
        RealEstate,
        Bank,
        StockMarket,
        Ranking,
        LifeHall,
        Relationship,
        LifeHistory,
        NpcConversation,
        MiniGame,
        ConfirmationModal,
        SystemModal
    }

    public enum DockPosition
    {
        None,
        Center,
        Right,
        Bottom,
        Fullscreen
    }

    public enum ExclusiveGroup
    {
        None,
        MainPanel,
        RightDrawer,
        Context
    }

    public readonly struct UISize
    {
        public float Width { get; }
        public float Height { get; }

        public UISize(float width, float height)
        {
            if (width <= 0f) throw new ArgumentOutOfRangeException(nameof(width));
            if (height <= 0f) throw new ArgumentOutOfRangeException(nameof(height));
            Width = width;
            Height = height;
        }
    }

    public sealed class WindowMetadata
    {
        public WindowId Id { get; }
        public string Title { get; }
        public UILayer Layer { get; }
        public DockPosition Dock { get; }
        public ExclusiveGroup ExclusiveGroup { get; }
        public UISize DefaultSize { get; }
        public UISize MinimumSize { get; }
        public bool BlocksWorldInput { get; }
        public bool AllowMovement { get; }
        public bool CloseOnEscape { get; }
        public bool DimWorld { get; }

        public WindowMetadata(
            WindowId id,
            string title,
            UILayer layer,
            DockPosition dock,
            ExclusiveGroup exclusiveGroup,
            UISize defaultSize,
            UISize minimumSize,
            bool blocksWorldInput,
            bool allowMovement,
            bool closeOnEscape = true,
            bool dimWorld = false)
        {
            if (id == WindowId.None) throw new ArgumentException("None cannot be registered as a window.", nameof(id));
            if (defaultSize.Width < minimumSize.Width || defaultSize.Height < minimumSize.Height)
                throw new ArgumentException("DefaultSize must be greater than or equal to MinimumSize.", nameof(defaultSize));
            Id = id;
            Title = title ?? string.Empty;
            Layer = layer;
            Dock = dock;
            ExclusiveGroup = exclusiveGroup;
            DefaultSize = defaultSize;
            MinimumSize = minimumSize;
            BlocksWorldInput = blocksWorldInput;
            AllowMovement = allowMovement;
            CloseOnEscape = closeOnEscape;
            DimWorld = dimWorld;
        }
    }

    public sealed class ToastNotification
    {
        public long Sequence { get; }
        public string Message { get; }
        public float DurationSeconds { get; }
        public double ExpiresAtSeconds { get; internal set; }
        public bool IsActive { get; internal set; }

        internal ToastNotification(long sequence, string message, float durationSeconds)
        {
            Sequence = sequence;
            Message = message;
            DurationSeconds = durationSeconds;
            ExpiresAtSeconds = double.PositiveInfinity;
        }
    }

    public static class OverlayWindowCompatibility
    {
        public static WindowId ToWindowId(OverlayPage page)
        {
            switch (page)
            {
                case OverlayPage.Contracts: return WindowId.Contracts;
                case OverlayPage.Workshop: return WindowId.Workshop;
                case OverlayPage.Product: return WindowId.Product;
                case OverlayPage.Home: return WindowId.Home;
                case OverlayPage.Company: return WindowId.Company;
                case OverlayPage.News: return WindowId.News;
                case OverlayPage.Settings: return WindowId.Settings;
                default: return WindowId.None;
            }
        }

        public static OverlayPage ToOverlayPage(WindowId id)
        {
            switch (id)
            {
                case WindowId.Contracts: return OverlayPage.Contracts;
                case WindowId.Workshop: return OverlayPage.Workshop;
                case WindowId.Product: return OverlayPage.Product;
                case WindowId.Home: return OverlayPage.Home;
                case WindowId.Company: return OverlayPage.Company;
                case WindowId.News: return OverlayPage.News;
                case WindowId.Settings: return OverlayPage.Settings;
                default: return OverlayPage.None;
            }
        }
    }

    /// <summary>
    /// Pure C# source of truth for window exclusivity, z-order, input policy and toast lifetime.
    /// Unity rendering reads this state but never owns it.
    /// </summary>
    public sealed class UIWindowManager
    {
        public const int MaximumToasts = 3;
        public const float DefaultToastDurationSeconds = 4f;

        private readonly Dictionary<WindowId, WindowMetadata> metadata;
        private readonly List<WindowId> openWindows = new List<WindowId>();
        private readonly ReadOnlyCollection<WindowId> readOnlyOpenWindows;
        private readonly List<ToastNotification> toasts = new List<ToastNotification>();
        private readonly ReadOnlyCollection<ToastNotification> readOnlyToasts;
        private readonly List<ToastNotification> pendingToasts = new List<ToastNotification>();
        private readonly ReadOnlyCollection<ToastNotification> readOnlyPendingToasts;
        private double elapsedSeconds;
        private long nextToastSequence = 1;

        public event Action WindowsChanged;
        public event Action ToastsChanged;

        public IReadOnlyList<WindowId> OpenWindows => readOnlyOpenWindows;
        public IReadOnlyList<ToastNotification> Toasts => readOnlyToasts;
        public IReadOnlyList<ToastNotification> PendingToasts => readOnlyPendingToasts;
        public int PendingToastCount => pendingToasts.Count;
        public WindowId ActiveMainPanel => ActiveInGroup(ExclusiveGroup.MainPanel);
        public WindowId ActiveRightDrawer => ActiveInGroup(ExclusiveGroup.RightDrawer);
        public WindowId ActiveContext => ActiveInGroup(ExclusiveGroup.Context);
        public WindowId TopWindow => FindTopWindow(false);
        public bool HasOpenWindows => openWindows.Count > 0;

        public bool BlocksWorldInput
        {
            get
            {
                for (int index = 0; index < openWindows.Count; index++)
                {
                    if (metadata[openWindows[index]].BlocksWorldInput) return true;
                }
                return false;
            }
        }

        public bool AllowMovement
        {
            get
            {
                if (BlocksWorldInput) return false;
                for (int index = 0; index < openWindows.Count; index++)
                {
                    if (!metadata[openWindows[index]].AllowMovement) return false;
                }
                return true;
            }
        }

        public UIWindowManager(IEnumerable<WindowMetadata> definitions)
        {
            if (definitions == null) throw new ArgumentNullException(nameof(definitions));
            metadata = new Dictionary<WindowId, WindowMetadata>();
            foreach (WindowMetadata definition in definitions)
            {
                if (definition == null) throw new ArgumentException("Window definitions cannot contain null.", nameof(definitions));
                if (metadata.ContainsKey(definition.Id)) throw new ArgumentException("Duplicate window definition: " + definition.Id, nameof(definitions));
                metadata.Add(definition.Id, definition);
            }
            readOnlyOpenWindows = openWindows.AsReadOnly();
            readOnlyToasts = toasts.AsReadOnly();
            readOnlyPendingToasts = pendingToasts.AsReadOnly();
        }

        public static UIWindowManager CreateDefault()
        {
            return new UIWindowManager(new[]
            {
                Main(WindowId.Workshop, "도심 배송차 설계 스튜디오"),
                Main(WindowId.Product, "제품 이력"),
                Main(WindowId.Home, "집과 공간"),
                Main(WindowId.Company, "회사 관리"),
                Drawer(WindowId.Contracts, "계약 게시판", true),
                Drawer(WindowId.News, "도시 뉴스", true),
                Drawer(WindowId.Settings, "설정", false),
                Drawer(WindowId.CitizenProfile, "시민 프로필", true),
                Main(WindowId.Character, "캐릭터"),
                Main(WindowId.Inventory, "인벤토리"),
                Main(WindowId.Job, "직업"),
                Main(WindowId.Recruitment, "채용"),
                Main(WindowId.Housing, "주거"),
                Main(WindowId.RealEstate, "부동산"),
                Main(WindowId.Bank, "은행"),
                Main(WindowId.StockMarket, "주식 시장"),
                Main(WindowId.Ranking, "랭킹"),
                Main(WindowId.LifeHall, "인생의 전당"),
                Main(WindowId.Relationship, "관계"),
                Main(WindowId.LifeHistory, "인생 기록"),
                Context(WindowId.NpcConversation, "시민 대화"),
                Main(WindowId.MiniGame, "작업 미니게임"),
                Modal(WindowId.ConfirmationModal, "확인"),
                Modal(WindowId.SystemModal, "시스템 알림")
            });
        }

        public bool TryGetMetadata(WindowId id, out WindowMetadata value)
        {
            return metadata.TryGetValue(id, out value);
        }

        public WindowMetadata GetMetadata(WindowId id)
        {
            if (!metadata.TryGetValue(id, out WindowMetadata value))
                throw new ArgumentException("Window is not registered: " + id, nameof(id));
            return value;
        }

        public bool IsOpen(WindowId id)
        {
            return id != WindowId.None && openWindows.Contains(id);
        }

        public bool Open(WindowId id)
        {
            WindowMetadata definition = GetMetadata(id);
            bool changed = false;
            if (definition.ExclusiveGroup != ExclusiveGroup.None)
            {
                for (int index = openWindows.Count - 1; index >= 0; index--)
                {
                    WindowId openId = openWindows[index];
                    ExclusiveGroup openGroup = metadata[openId].ExclusiveGroup;
                    bool sameExclusiveGroup = openGroup == definition.ExclusiveGroup;
                    bool mainReplacesContext = definition.ExclusiveGroup == ExclusiveGroup.MainPanel
                        && openGroup == ExclusiveGroup.Context;
                    if (openId != id && (sameExclusiveGroup || mainReplacesContext))
                    {
                        openWindows.RemoveAt(index);
                        changed = true;
                    }
                }
            }

            int existingIndex = openWindows.IndexOf(id);
            if (existingIndex >= 0)
            {
                if (existingIndex != openWindows.Count - 1)
                {
                    openWindows.RemoveAt(existingIndex);
                    openWindows.Add(id);
                    changed = true;
                }
            }
            else
            {
                openWindows.Add(id);
                changed = true;
            }

            if (changed) WindowsChanged?.Invoke();
            return changed;
        }

        public bool Close(WindowId id)
        {
            if (id == WindowId.None) return false;
            bool changed = openWindows.Remove(id);
            if (changed) WindowsChanged?.Invoke();
            return changed;
        }

        public bool Toggle(WindowId id)
        {
            return IsOpen(id) ? Close(id) : Open(id);
        }

        public bool CloseTop()
        {
            WindowId top = FindTopWindow(true);
            return top != WindowId.None && Close(top);
        }

        public bool CloseAll()
        {
            if (openWindows.Count == 0) return false;
            openWindows.Clear();
            WindowsChanged?.Invoke();
            return true;
        }

        public bool OpenDrawer(WindowId id)
        {
            WindowMetadata definition = GetMetadata(id);
            if (definition.ExclusiveGroup != ExclusiveGroup.RightDrawer)
                throw new InvalidOperationException(id + " is not a right drawer.");
            return Open(id);
        }

        public bool ReplaceDrawer(WindowId id)
        {
            if (id == WindowId.None)
            {
                WindowId current = ActiveRightDrawer;
                return current != WindowId.None && Close(current);
            }
            return OpenDrawer(id);
        }

        public bool ShowModal(WindowId id)
        {
            WindowMetadata definition = GetMetadata(id);
            if (definition.Layer != UILayer.Modal)
                throw new InvalidOperationException(id + " is not a modal.");
            return Open(id);
        }

        public ToastNotification ShowToast(string message, float durationSeconds = DefaultToastDurationSeconds)
        {
            string cleanMessage = (message ?? string.Empty).Trim();
            if (cleanMessage.Length == 0) throw new ArgumentException("Toast message is required.", nameof(message));
            if (durationSeconds <= 0f) throw new ArgumentOutOfRangeException(nameof(durationSeconds));
            ToastNotification toast = new ToastNotification(nextToastSequence++, cleanMessage, durationSeconds);
            if (toasts.Count < MaximumToasts) ActivateToast(toast);
            else pendingToasts.Add(toast);
            ToastsChanged?.Invoke();
            return toast;
        }

        public bool ClearToasts()
        {
            if (toasts.Count == 0 && pendingToasts.Count == 0) return false;
            for (int index = 0; index < toasts.Count; index++) toasts[index].IsActive = false;
            toasts.Clear();
            pendingToasts.Clear();
            ToastsChanged?.Invoke();
            return true;
        }

        public void Tick(float unscaledDeltaSeconds)
        {
            if (unscaledDeltaSeconds < 0f) throw new ArgumentOutOfRangeException(nameof(unscaledDeltaSeconds));
            elapsedSeconds += unscaledDeltaSeconds;
            bool changed = false;
            for (int index = toasts.Count - 1; index >= 0; index--)
            {
                if (toasts[index].ExpiresAtSeconds <= elapsedSeconds)
                {
                    toasts[index].IsActive = false;
                    toasts.RemoveAt(index);
                    changed = true;
                }
            }
            while (toasts.Count < MaximumToasts && pendingToasts.Count > 0)
            {
                ToastNotification next = pendingToasts[0];
                pendingToasts.RemoveAt(0);
                ActivateToast(next);
                changed = true;
            }
            if (changed) ToastsChanged?.Invoke();
        }

        private void ActivateToast(ToastNotification toast)
        {
            toast.IsActive = true;
            toast.ExpiresAtSeconds = elapsedSeconds + toast.DurationSeconds;
            toasts.Add(toast);
        }

        private WindowId ActiveInGroup(ExclusiveGroup group)
        {
            for (int index = openWindows.Count - 1; index >= 0; index--)
            {
                WindowId id = openWindows[index];
                if (metadata[id].ExclusiveGroup == group) return id;
            }
            return WindowId.None;
        }

        private WindowId FindTopWindow(bool escapeOnly)
        {
            WindowId selected = WindowId.None;
            int selectedLayer = int.MinValue;
            for (int index = 0; index < openWindows.Count; index++)
            {
                WindowId id = openWindows[index];
                WindowMetadata definition = metadata[id];
                if (escapeOnly && !definition.CloseOnEscape) continue;
                int layer = (int)definition.Layer;
                if (layer >= selectedLayer)
                {
                    selected = id;
                    selectedLayer = layer;
                }
            }
            return selected;
        }

        private static WindowMetadata Main(WindowId id, string title)
        {
            return new WindowMetadata(
                id, title, UILayer.Window, DockPosition.Right, ExclusiveGroup.MainPanel,
                new UISize(760f, 520f), new UISize(560f, 360f), true, false, true, true);
        }

        private static WindowMetadata Drawer(WindowId id, string title, bool allowMovement)
        {
            return new WindowMetadata(
                id, title, UILayer.Drawer, DockPosition.Right, ExclusiveGroup.RightDrawer,
                new UISize(420f, 640f), new UISize(240f, 300f), !allowMovement, allowMovement, true, false);
        }

        private static WindowMetadata Context(WindowId id, string title)
        {
            return new WindowMetadata(
                id, title, UILayer.Context, DockPosition.Bottom, ExclusiveGroup.Context,
                new UISize(420f, 220f), new UISize(300f, 160f), false, true, true, false);
        }

        private static WindowMetadata Modal(WindowId id, string title)
        {
            return new WindowMetadata(
                id, title, UILayer.Modal, DockPosition.Center, ExclusiveGroup.None,
                new UISize(520f, 280f), new UISize(380f, 200f), true, false, true, true);
        }
    }
}
