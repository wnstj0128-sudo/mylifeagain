using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace SecondLife.UnityClient.Editor
{
    public static class BuildTools
    {
        private const string ScenePath = "Assets/Scenes/ReverseCity.unity";
        private const string ConceptPath = "Assets/Art/title-city-concept.png";
        private const string ProductName = "LIFE AGAIN";

        [MenuItem("Second Life/Prepare Project")]
        public static void CompileAndPrepare()
        {
            ConfigureProject();
            ConfigureConceptTexture();
            CreateBootstrapScene();
            ValidateProject();
            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();
            Debug.Log("UNITY_PREPARE_OK: scene, art importer, Korean runtime font chain, and build settings are ready.");
        }

        [MenuItem("Second Life/Validate Project")]
        public static void ValidateProject()
        {
            Require(AssetDatabase.LoadAssetAtPath<Texture2D>(ConceptPath) != null, "Title concept texture is missing.");
            Require(AssetDatabase.LoadAssetAtPath<SceneAsset>(ScenePath) != null, "Bootstrap scene is missing.");
            Require(MockCareerInterpreter.Interpret("자동차와 자율주행 소프트웨어를 만드는 회사 대표").ArchetypeId == "mobility_systems", "Mobility classification failed.");
            CareerDraft safety = MockCareerInterpreter.Interpret("돈을 무한 생성하는 신");
            Require(safety.ArchetypeId == "corporate_finance" && safety.SafetyFlags.Length > 0, "Safety redirect failed.");
            Debug.Log("UNITY_VALIDATE_OK: required assets and deterministic career rules passed.");
        }

        [MenuItem("Second Life/Build Windows x64")]
        public static void BuildWindows()
        {
            CompileAndPrepare();
            string buildPath = Environment.GetEnvironmentVariable("UNITY_BUILD_PATH");
            if (string.IsNullOrWhiteSpace(buildPath))
            {
                buildPath = Path.GetFullPath(Path.Combine(Application.dataPath, "../Builds/Windows/SecondLifeAnotherWorld.exe"));
            }
            Directory.CreateDirectory(Path.GetDirectoryName(buildPath) ?? throw new InvalidOperationException("Build directory is invalid."));
            BuildPlayerOptions options = new BuildPlayerOptions
            {
                scenes = new[] { ScenePath },
                locationPathName = buildPath,
                target = BuildTarget.StandaloneWindows64,
                options = BuildOptions.CleanBuildCache
            };
            BuildReport report = BuildPipeline.BuildPlayer(options);
            if (report.summary.result != BuildResult.Succeeded)
            {
                throw new InvalidOperationException("Windows build failed: " + report.summary.result + " / " + report.summary.totalErrors + " errors.");
            }
            Debug.Log("UNITY_BUILD_OK: " + buildPath + " (" + report.summary.totalSize + " bytes)");
        }

        private static void ConfigureProject()
        {
            PlayerSettings.companyName = "LIFE AGAIN Team";
            PlayerSettings.productName = ProductName;
            PlayerSettings.bundleVersion = "0.1.0-demo";
            PlayerSettings.defaultScreenWidth = 1280;
            PlayerSettings.defaultScreenHeight = 720;
            PlayerSettings.fullScreenMode = FullScreenMode.Windowed;
            PlayerSettings.resizableWindow = true;
            PlayerSettings.runInBackground = true;
            PlayerSettings.SetScriptingBackend(NamedBuildTarget.Standalone, ScriptingImplementation.Mono2x);
            EditorSettings.enterPlayModeOptionsEnabled = true;
            EditorSettings.enterPlayModeOptions = EnterPlayModeOptions.DisableDomainReload;
            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(ScenePath, true) };
        }

        private static void ConfigureConceptTexture()
        {
            AssetDatabase.ImportAsset(ConceptPath, ImportAssetOptions.ForceUpdate);
            TextureImporter importer = AssetImporter.GetAtPath(ConceptPath) as TextureImporter;
            Require(importer != null, "Could not load title concept texture importer.");
            importer.textureType = TextureImporterType.Default;
            importer.mipmapEnabled = false;
            importer.sRGBTexture = true;
            importer.alphaIsTransparency = false;
            importer.filterMode = FilterMode.Point;
            importer.wrapMode = TextureWrapMode.Clamp;
            importer.textureCompression = TextureImporterCompression.Uncompressed;
            importer.maxTextureSize = 2048;
            importer.SaveAndReimport();
        }

        private static void CreateBootstrapScene()
        {
            Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            GameObject reference = new GameObject("Title Concept Reference");
            TitleConceptAsset holder = reference.AddComponent<TitleConceptAsset>();
            holder.Texture = AssetDatabase.LoadAssetAtPath<Texture2D>(ConceptPath);
            EditorSceneManager.MarkSceneDirty(scene);
            Require(EditorSceneManager.SaveScene(scene, ScenePath), "Could not save bootstrap scene.");
            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(ScenePath, true) };
        }

        private static void Require(bool condition, string message)
        {
            if (!condition) throw new InvalidOperationException(message);
        }
    }
}
