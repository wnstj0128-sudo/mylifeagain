using System;
using System.Collections.Generic;
using UnityEngine;

namespace SecondLife.UnityClient
{
    public static class ProceduralPixelArt
    {
        public static readonly Color32 Ink = new Color32(18, 40, 49, 255);
        public static readonly Color32 Deep = new Color32(25, 59, 66, 255);
        public static readonly Color32 Mint = new Color32(91, 211, 177, 255);
        public static readonly Color32 Cream = new Color32(249, 231, 190, 255);
        public static readonly Color32 Coral = new Color32(232, 139, 112, 255);
        public static readonly Color32 Lavender = new Color32(156, 154, 211, 255);
        public static readonly Color32 Leaf = new Color32(65, 139, 112, 255);
        public static readonly Color32 Road = new Color32(54, 72, 78, 255);
        public static readonly Color32 Glass = new Color32(119, 188, 190, 255);

        private static readonly Dictionary<string, Sprite> Cache = new Dictionary<string, Sprite>();

        public static Sprite WorldMap()
        {
            return Cached("world-map", 640, 416, 16f, pixels =>
            {
                Fill(pixels, 640, 416, new Color32(72, 137, 111, 255));
                for (int y = 0; y < 416; y += 16)
                {
                    for (int x = 0; x < 640; x += 16)
                    {
                        Color32 tile = ((x / 16 + y / 16) & 1) == 0
                            ? new Color32(79, 148, 118, 255)
                            : new Color32(75, 142, 114, 255);
                        Rect(pixels, 640, 416, x, y, 16, 16, tile);
                        if (((x * 7 + y * 11) / 16) % 13 == 0)
                            Rect(pixels, 640, 416, x + 3, y + 5, 2, 2, Cream);
                    }
                }

                Rect(pixels, 640, 416, 0, 176, 640, 72, Road);
                Rect(pixels, 640, 416, 288, 0, 64, 416, Road);
                Rect(pixels, 640, 416, 0, 181, 640, 4, new Color32(76, 96, 99, 255));
                Rect(pixels, 640, 416, 0, 239, 640, 4, new Color32(31, 52, 58, 255));
                Rect(pixels, 640, 416, 294, 0, 4, 416, new Color32(76, 96, 99, 255));
                Rect(pixels, 640, 416, 342, 0, 4, 416, new Color32(31, 52, 58, 255));

                for (int x = 8; x < 640; x += 34) Rect(pixels, 640, 416, x, 210, 18, 3, Cream);
                for (int y = 8; y < 416; y += 34) Rect(pixels, 640, 416, 319, y, 3, 18, Cream);

                Rect(pixels, 640, 416, 256, 154, 128, 106, new Color32(80, 118, 111, 255));
                Outline(pixels, 640, 416, 256, 154, 128, 106, 4, Mint);
                for (int i = 0; i < 32; i++)
                {
                    int px = 18 + ((i * 73) % 604);
                    int py = 18 + ((i * 47) % 370);
                    if ((py > 165 && py < 255) || (px > 278 && px < 362)) continue;
                    Rect(pixels, 640, 416, px, py, 3, 3, i % 2 == 0 ? Coral : Cream);
                }
            }, new Vector2(0.5f, 0.5f));
        }

        public static Sprite Character(bool player, int variant)
        {
            string key = (player ? "player" : "npc") + "-" + variant;
            return Cached(key, 20, 28, 16f, pixels =>
            {
                Clear(pixels);
                Color32 skin = variant % 3 == 0 ? new Color32(244, 195, 151, 255) : variant % 3 == 1
                    ? new Color32(208, 151, 111, 255) : new Color32(246, 211, 177, 255);
                Color32 hair = variant % 4 == 0 ? Ink : variant % 4 == 1 ? new Color32(102, 67, 54, 255)
                    : variant % 4 == 2 ? Lavender : new Color32(52, 81, 75, 255);
                Color32 coat = player ? Mint : variant % 3 == 0 ? Coral : variant % 3 == 1 ? Cream : Lavender;
                Color32 trousers = new Color32(38, 60, 68, 255);
                Rect(pixels, 20, 28, 6, 20, 3, 7, trousers);
                Rect(pixels, 20, 28, 11, 20, 3, 7, trousers);
                Rect(pixels, 20, 28, 4, 11, 12, 11, coat);
                Rect(pixels, 20, 28, 2, 13, 3, 7, skin);
                Rect(pixels, 20, 28, 15, 13, 3, 7, skin);
                Rect(pixels, 20, 28, 5, 3, 10, 10, skin);
                Rect(pixels, 20, 28, 4, 2, 12, 5, hair);
                Rect(pixels, 20, 28, 4, 5, 3, 5, hair);
                Rect(pixels, 20, 28, 13, 5, 3, 4, hair);
                Rect(pixels, 20, 28, 7, 7, 2, 2, Ink);
                Rect(pixels, 20, 28, 12, 7, 2, 2, Ink);
                Rect(pixels, 20, 28, 9, 10, 3, 1, new Color32(165, 91, 76, 255));
                if (player)
                {
                    Rect(pixels, 20, 28, 4, 12, 2, 8, Cream);
                    Rect(pixels, 20, 28, 14, 12, 2, 8, Cream);
                }
            });
        }

        public static Sprite Building(string type, Color32 accent)
        {
            string key = "building-" + type + "-" + accent.r + "-" + accent.g + "-" + accent.b;
            return Cached(key, 96, 80, 16f, pixels =>
            {
                Clear(pixels);
                Rect(pixels, 96, 80, 7, 8, 82, 67, new Color32(28, 57, 65, 255));
                Rect(pixels, 96, 80, 4, 5, 88, 9, accent);
                Rect(pixels, 96, 80, 10, 14, 76, 4, new Color32(accent.r, accent.g, accent.b, 150));
                for (int row = 0; row < 3; row++)
                {
                    for (int col = 0; col < 4; col++)
                    {
                        int x = 15 + col * 19;
                        int y = 25 + row * 14;
                        Rect(pixels, 96, 80, x, y, 11, 7, Glass);
                        Rect(pixels, 96, 80, x + 2, y + 2, 7, 3, (row + col) % 3 == 0 ? Cream : Mint);
                    }
                }
                Rect(pixels, 96, 80, 39, 57, 18, 18, accent);
                Rect(pixels, 96, 80, 44, 62, 3, 13, Ink);
                Outline(pixels, 96, 80, 7, 8, 82, 67, 2, Ink);
                if (type == "home")
                {
                    Rect(pixels, 96, 80, 14, 1, 68, 8, new Color32(118, 78, 65, 255));
                    Rect(pixels, 96, 80, 20, 18, 56, 4, Cream);
                }
                else if (type == "garage")
                {
                    Rect(pixels, 96, 80, 16, 43, 64, 29, new Color32(49, 77, 82, 255));
                    for (int y = 47; y < 69; y += 6) Rect(pixels, 96, 80, 19, y, 58, 2, Glass);
                }
                else if (type == "civic")
                {
                    Rect(pixels, 96, 80, 20, 1, 56, 7, Cream);
                    for (int x = 18; x <= 74; x += 14) Rect(pixels, 96, 80, x, 16, 6, 45, accent);
                }
            });
        }

        public static Sprite Vehicle()
        {
            return Cached("vehicle-d01", 52, 30, 16f, pixels =>
            {
                Clear(pixels);
                Rect(pixels, 52, 30, 5, 10, 42, 14, new Color32(35, 83, 89, 255));
                Rect(pixels, 52, 30, 13, 5, 24, 8, Glass);
                Rect(pixels, 52, 30, 16, 7, 8, 5, new Color32(191, 230, 217, 255));
                Rect(pixels, 52, 30, 27, 7, 8, 5, new Color32(191, 230, 217, 255));
                Rect(pixels, 52, 30, 7, 12, 38, 4, Mint);
                Rect(pixels, 52, 30, 4, 17, 4, 4, Cream);
                Rect(pixels, 52, 30, 44, 17, 5, 4, Coral);
                Rect(pixels, 52, 30, 10, 22, 9, 6, Ink);
                Rect(pixels, 52, 30, 34, 22, 9, 6, Ink);
                Rect(pixels, 52, 30, 12, 23, 5, 5, new Color32(125, 147, 148, 255));
                Rect(pixels, 52, 30, 36, 23, 5, 5, new Color32(125, 147, 148, 255));
            });
        }

        public static Sprite Tree(int variant)
        {
            return Cached("tree-" + variant, 24, 36, 16f, pixels =>
            {
                Clear(pixels);
                Rect(pixels, 24, 36, 10, 20, 5, 15, new Color32(104, 75, 57, 255));
                Rect(pixels, 24, 36, 4, 8, 16, 17, variant % 2 == 0 ? Leaf : new Color32(73, 154, 121, 255));
                Rect(pixels, 24, 36, 7, 3, 11, 12, new Color32(91, 174, 133, 255));
                Rect(pixels, 24, 36, 2, 13, 7, 8, new Color32(58, 126, 102, 255));
                Rect(pixels, 24, 36, 15, 12, 7, 9, Mint);
                if (variant % 2 == 1) Rect(pixels, 24, 36, 8, 8, 3, 3, Coral);
            });
        }

        public static Sprite Shadow()
        {
            return Cached("soft-shadow", 24, 10, 16f, pixels =>
            {
                Clear(pixels);
                for (int y = 1; y < 9; y++)
                {
                    int inset = Math.Abs(5 - y) / 2;
                    Rect(pixels, 24, 10, 2 + inset, y, 20 - inset * 2, 1, new Color32(4, 18, 22, (byte)(42 + (4 - Math.Abs(5 - y)) * 12)));
                }
            });
        }

        public static Sprite QuestMarker()
        {
            return Cached("quest-marker", 16, 22, 16f, pixels =>
            {
                Clear(pixels);
                Rect(pixels, 16, 22, 6, 3, 4, 12, Mint);
                Rect(pixels, 16, 22, 7, 16, 3, 3, Cream);
                Rect(pixels, 16, 22, 4, 1, 8, 2, new Color32(12, 37, 43, 220));
            });
        }

        public static Sprite CityBeacon()
        {
            return Cached("city-beacon", 48, 64, 16f, pixels =>
            {
                Clear(pixels);
                Rect(pixels, 48, 64, 16, 4, 16, 8, new Color32(100, 76, 56, 255));
                Rect(pixels, 48, 64, 19, 11, 10, 40, new Color32(53, 97, 96, 255));
                Rect(pixels, 48, 64, 14, 49, 20, 8, new Color32(43, 74, 78, 255));
                Rect(pixels, 48, 64, 17, 19, 14, 31, new Color32(92, 222, 190, 205));
                Rect(pixels, 48, 64, 20, 23, 8, 23, new Color32(194, 255, 232, 190));
                for (int y = 25; y < 47; y += 6) Rect(pixels, 48, 64, 18, y, 12, 2, Cream);
                Rect(pixels, 48, 64, 9, 56, 30, 4, Ink);
            });
        }

        private static Sprite Cached(string key, int width, int height, float pixelsPerUnit, Action<Color32[]> draw, Vector2? pivot = null)
        {
            if (Cache.TryGetValue(key, out Sprite cached) && cached != null) return cached;
            Color32[] pixels = new Color32[width * height];
            draw(pixels);
            Texture2D texture = new Texture2D(width, height, TextureFormat.RGBA32, false)
            {
                name = key,
                filterMode = FilterMode.Point,
                wrapMode = TextureWrapMode.Clamp
            };
            texture.SetPixels32(pixels);
            texture.Apply(false, true);
            Sprite sprite = Sprite.Create(texture, new Rect(0, 0, width, height), pivot ?? new Vector2(0.5f, 0.08f), pixelsPerUnit, 0, SpriteMeshType.FullRect);
            sprite.name = key;
            Cache[key] = sprite;
            return sprite;
        }

        private static void Clear(Color32[] pixels)
        {
            for (int i = 0; i < pixels.Length; i++) pixels[i] = new Color32(0, 0, 0, 0);
        }

        private static void Fill(Color32[] pixels, int width, int height, Color32 color)
        {
            Rect(pixels, width, height, 0, 0, width, height, color);
        }

        private static void Rect(Color32[] pixels, int width, int height, int x, int y, int rectWidth, int rectHeight, Color32 color)
        {
            int startX = Mathf.Clamp(x, 0, width);
            int startY = Mathf.Clamp(y, 0, height);
            int endX = Mathf.Clamp(x + rectWidth, 0, width);
            int endY = Mathf.Clamp(y + rectHeight, 0, height);
            for (int py = startY; py < endY; py++)
            {
                int offset = py * width;
                for (int px = startX; px < endX; px++) pixels[offset + px] = color;
            }
        }

        private static void Outline(Color32[] pixels, int width, int height, int x, int y, int rectWidth, int rectHeight, int thickness, Color32 color)
        {
            Rect(pixels, width, height, x, y, rectWidth, thickness, color);
            Rect(pixels, width, height, x, y + rectHeight - thickness, rectWidth, thickness, color);
            Rect(pixels, width, height, x, y, thickness, rectHeight, color);
            Rect(pixels, width, height, x + rectWidth - thickness, y, thickness, rectHeight, color);
        }
    }
}
