using System;
using System.Collections;
using System.Text;
using UnityEngine;
using UnityEngine.Networking;

namespace SecondLife.UnityClient
{
    public enum ApiFailureKind
    {
        None,
        Transient,
        Protocol,
        Data
    }

    public static class UnityApiSemanticValidator
    {
        public static bool ValidateCareer(CareerDto career, out string error)
        {
            if (career == null || string.IsNullOrWhiteSpace(career.displayTitle)
                || string.IsNullOrWhiteSpace(career.description)
                || string.IsNullOrWhiteSpace(career.shortTermGoal)
                || string.IsNullOrWhiteSpace(career.longTermGoal)
                || career.workModules == null || career.workModules.Length == 0)
            {
                error = "직업 응답의 제목·설명·목표·작업 모듈이 누락됐습니다.";
                return false;
            }
            error = string.Empty;
            return true;
        }

        public static bool ValidateSnapshot(SnapshotDto snapshot, out string error)
        {
            if (snapshot == null || snapshot.stateVersion != 1 || string.IsNullOrWhiteSpace(snapshot.sessionId))
            {
                error = "상태 버전 또는 세션 ID가 누락됐습니다.";
                return false;
            }
            if (snapshot.player == null || string.IsNullOrWhiteSpace(snapshot.player.id)
                || string.IsNullOrWhiteSpace(snapshot.player.nickname)
                || !ValidateCareer(snapshot.player.career, out _))
            {
                error = "플레이어 또는 직업 상태가 누락됐습니다.";
                return false;
            }
            if (snapshot.city == null || snapshot.citizens == null || snapshot.citizens.Length == 0
                || snapshot.contracts == null || snapshot.contracts.Length == 0)
            {
                error = "도시·시민·계약 상태가 누락됐습니다.";
                return false;
            }
            error = string.Empty;
            return true;
        }

        public static bool ValidateSocietySnapshot(SocietySnapshotDto snapshot, out string error)
        {
            if (snapshot == null || snapshot.tick < 0 || snapshot.metrics == null
                || snapshot.government == null || snapshot.stock == null
                || snapshot.ranking == null || snapshot.news == null)
            {
                error = "사회 시뮬레이션 응답의 Tick 또는 핵심 지표가 누락됐습니다.";
                return false;
            }
            if (snapshot.metrics.unemploymentRate < 0f || snapshot.metrics.unemploymentRate > 1f
                || snapshot.metrics.averageRent < 0 || snapshot.government.socialFund < 0)
            {
                error = "사회 시뮬레이션 지표가 허용 범위를 벗어났습니다.";
                return false;
            }
            error = string.Empty;
            return true;
        }
    }

    public sealed class SecondLifeApiClient
    {
        public string BaseUrl { get; private set; }
        public string ApiRoot => BaseUrl + "/api/unity/v1";
        public int TimeoutSeconds { get; set; } = 4;
        public ApiFailureKind LastFailureKind { get; private set; }

        public SecondLifeApiClient(string baseUrl)
        {
            SetBaseUrl(baseUrl);
        }

        public bool SetBaseUrl(string value)
        {
            string candidate = string.IsNullOrWhiteSpace(value) ? "http://127.0.0.1:4100" : value.Trim().TrimEnd('/');
            if (!Uri.TryCreate(candidate, UriKind.Absolute, out Uri uri) || (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps))
                return false;
            BaseUrl = candidate;
            return true;
        }

        public IEnumerator CheckHealth(Action<bool, string> complete)
        {
            using (UnityWebRequest request = UnityWebRequest.Get(ApiRoot + "/health"))
            {
                request.timeout = TimeoutSeconds;
                request.SetRequestHeader("Accept", "application/json");
                yield return request.SendWebRequest();
                bool success = request.result == UnityWebRequest.Result.Success
                    && request.responseCode >= 200 && request.responseCode < 300
                    && request.downloadHandler != null
                    && request.downloadHandler.text.Contains("\"ok\":true");
                LastFailureKind = success ? ApiFailureKind.None : ClassifyFailure(request);
                complete(success, success ? "API ONLINE" : SafeError(request));
            }
        }

        public IEnumerator GetSocietySnapshot(Action<bool, SocietySnapshotDto, string> complete)
        {
            using (UnityWebRequest request = UnityWebRequest.Get(BaseUrl + "/api/society/snapshot"))
            {
                request.timeout = TimeoutSeconds;
                request.SetRequestHeader("Accept", "application/json");
                yield return request.SendWebRequest();
                if (request.result != UnityWebRequest.Result.Success || request.responseCode < 200 || request.responseCode >= 300)
                {
                    LastFailureKind = ClassifyFailure(request);
                    complete(false, null, SafeError(request));
                    yield break;
                }
                try
                {
                    SocietyEnvelopeDto envelope = JsonUtility.FromJson<SocietyEnvelopeDto>(request.downloadHandler.text);
                    string validationError = "사회 시뮬레이션 응답을 검증하지 못했습니다.";
                    if (envelope != null && envelope.ok
                        && UnityApiSemanticValidator.ValidateSocietySnapshot(envelope.data, out validationError))
                    {
                        LastFailureKind = ApiFailureKind.None;
                        complete(true, envelope.data, string.Empty);
                    }
                    else
                    {
                        LastFailureKind = ApiFailureKind.Data;
                        complete(false, null, validationError);
                    }
                }
                catch (Exception exception)
                {
                    LastFailureKind = ApiFailureKind.Data;
                    complete(false, null, "사회 시뮬레이션 JSON 실패: " + exception.GetType().Name);
                }
            }
        }

        public IEnumerator CreateSession(string nickname, string dream, Action<bool, SnapshotDto, string> complete)
        {
            SessionRequest body = new SessionRequest
            {
                nickname = nickname,
                dream = dream,
                idempotencyKey = "unity-session-" + Guid.NewGuid().ToString("N")
            };
            yield return PostSnapshot("/start", JsonUtility.ToJson(body), complete);
        }

        public IEnumerator AnalyzeCareer(string dream, Action<bool, CareerDto, string, string> complete)
        {
            CareerRequest body = new CareerRequest { dream = dream };
            byte[] payload = Encoding.UTF8.GetBytes(JsonUtility.ToJson(body));
            using (UnityWebRequest request = new UnityWebRequest(ApiRoot + "/career", UnityWebRequest.kHttpVerbPOST))
            {
                request.uploadHandler = new UploadHandlerRaw(payload);
                request.downloadHandler = new DownloadHandlerBuffer();
                request.timeout = TimeoutSeconds;
                request.SetRequestHeader("Accept", "application/json");
                request.SetRequestHeader("Content-Type", "application/json");
                yield return request.SendWebRequest();
                if (request.result != UnityWebRequest.Result.Success || request.responseCode < 200 || request.responseCode >= 300)
                {
                    LastFailureKind = ClassifyFailure(request);
                    complete(false, null, string.Empty, SafeError(request));
                    yield break;
                }
                try
                {
                    CareerAnalysisEnvelopeDto envelope = JsonUtility.FromJson<CareerAnalysisEnvelopeDto>(request.downloadHandler.text);
                    string validationError = "직업 분석 응답을 검증하지 못했습니다.";
                    if (envelope != null && envelope.ok && envelope.data != null
                        && UnityApiSemanticValidator.ValidateCareer(envelope.data.career, out validationError))
                    {
                        LastFailureKind = ApiFailureKind.None;
                        complete(true, envelope.data.career, envelope.data.aiMode, string.Empty);
                    }
                    else
                    {
                        LastFailureKind = ApiFailureKind.Data;
                        complete(false, null, string.Empty, envelope != null && envelope.data != null
                            ? validationError : "직업 분석 응답을 검증하지 못했습니다.");
                    }
                }
                catch (Exception exception)
                {
                    LastFailureKind = ApiFailureKind.Data;
                    complete(false, null, string.Empty, "직업 분석 JSON 실패: " + exception.GetType().Name);
                }
            }
        }

        public IEnumerator AcceptContract(string sessionId, string contractId, Action<bool, SnapshotDto, string> complete)
        {
            IdempotencyRequest body = new IdempotencyRequest { idempotencyKey = "unity-accept-" + Guid.NewGuid().ToString("N") };
            string path = "/sessions/" + UnityWebRequest.EscapeURL(sessionId)
                + "/contracts/" + UnityWebRequest.EscapeURL(contractId) + "/accept";
            yield return PostSnapshot(path, JsonUtility.ToJson(body), complete);
        }

        public IEnumerator PreviewWork(string sessionId, string frame, string powertrain, string software, string instruction, Action<bool, SnapshotDto, string> complete)
        {
            WorkChoiceRequest body = new WorkChoiceRequest
            {
                frame = frame,
                powertrain = powertrain,
                software = software,
                instruction = instruction,
                idempotencyKey = "unity-preview-" + Guid.NewGuid().ToString("N")
            };
            yield return PostSnapshot("/sessions/" + UnityWebRequest.EscapeURL(sessionId) + "/work/preview", JsonUtility.ToJson(body), complete);
        }

        public IEnumerator CompleteWork(string sessionId, Action<bool, SnapshotDto, string> complete)
        {
            IdempotencyRequest body = new IdempotencyRequest { idempotencyKey = "unity-complete-" + Guid.NewGuid().ToString("N") };
            yield return PostSnapshot("/sessions/" + UnityWebRequest.EscapeURL(sessionId) + "/work/complete", JsonUtility.ToJson(body), complete);
        }

        public IEnumerator Deliver(string sessionId, Action<bool, SnapshotDto, string> complete)
        {
            IdempotencyRequest body = new IdempotencyRequest { idempotencyKey = "unity-deliver-" + Guid.NewGuid().ToString("N") };
            yield return PostSnapshot("/sessions/" + UnityWebRequest.EscapeURL(sessionId) + "/deliver", JsonUtility.ToJson(body), complete);
        }

        public IEnumerator CreateCompany(string sessionId, string name, Action<bool, SnapshotDto, string> complete)
        {
            CompanyRequest body = new CompanyRequest
            {
                name = name,
                idempotencyKey = "unity-company-" + Guid.NewGuid().ToString("N")
            };
            yield return PostSnapshot("/sessions/" + UnityWebRequest.EscapeURL(sessionId) + "/company", JsonUtility.ToJson(body), complete);
        }

        private IEnumerator PostSnapshot(string path, string json, Action<bool, SnapshotDto, string> complete)
        {
            byte[] payload = Encoding.UTF8.GetBytes(json);
            using (UnityWebRequest request = new UnityWebRequest(ApiRoot + path, UnityWebRequest.kHttpVerbPOST))
            {
                request.uploadHandler = new UploadHandlerRaw(payload);
                request.downloadHandler = new DownloadHandlerBuffer();
                request.timeout = TimeoutSeconds;
                request.SetRequestHeader("Accept", "application/json");
                request.SetRequestHeader("Content-Type", "application/json");
                yield return request.SendWebRequest();

                if (request.result != UnityWebRequest.Result.Success || request.responseCode < 200 || request.responseCode >= 300)
                {
                    LastFailureKind = ClassifyFailure(request);
                    complete(false, null, SafeError(request));
                    yield break;
                }

                try
                {
                    ApiEnvelopeDto envelope = JsonUtility.FromJson<ApiEnvelopeDto>(request.downloadHandler.text);
                    string validationError = "서버 응답 스키마가 예상과 다릅니다.";
                    if (envelope != null && envelope.ok
                        && UnityApiSemanticValidator.ValidateSnapshot(envelope.data, out validationError))
                    {
                        LastFailureKind = ApiFailureKind.None;
                        complete(true, envelope.data, string.Empty);
                        yield break;
                    }
                    LastFailureKind = ApiFailureKind.Data;
                    string message = envelope != null && envelope.error != null && !string.IsNullOrWhiteSpace(envelope.error.message)
                        ? envelope.error.message : string.IsNullOrWhiteSpace(validationError) ? "서버 응답 스키마가 예상과 다릅니다." : validationError;
                    complete(false, null, message);
                }
                catch (Exception exception)
                {
                    LastFailureKind = ApiFailureKind.Data;
                    complete(false, null, "JSON 검증 실패: " + exception.GetType().Name);
                }
            }
        }

        private static string SafeError(UnityWebRequest request)
        {
            if (request == null) return "연결 실패";
            if (request.result == UnityWebRequest.Result.ConnectionError) return "서버에 연결할 수 없습니다.";
            if (request.responseCode >= 500) return "서버가 일시적으로 요청을 처리하지 못했습니다. (HTTP " + request.responseCode + ")";
            if (request.result == UnityWebRequest.Result.ProtocolError) return "서버가 요청을 거절했습니다. (HTTP " + request.responseCode + ")";
            if (request.result == UnityWebRequest.Result.DataProcessingError) return "서버 응답을 읽지 못했습니다.";
            return "네트워크 시간 초과 또는 알 수 없는 오류";
        }

        private static ApiFailureKind ClassifyFailure(UnityWebRequest request)
        {
            if (request == null) return ApiFailureKind.Transient;
            return ClassifyFailure(request.responseCode, request.result);
        }

        public static ApiFailureKind ClassifyFailure(long responseCode, UnityWebRequest.Result result)
        {
            if (responseCode >= 400 && responseCode < 500) return ApiFailureKind.Protocol;
            if (responseCode >= 500 && responseCode < 600) return ApiFailureKind.Transient;
            if (result == UnityWebRequest.Result.DataProcessingError) return ApiFailureKind.Data;
            if (result == UnityWebRequest.Result.ProtocolError) return ApiFailureKind.Protocol;
            return ApiFailureKind.Transient;
        }
    }
}
