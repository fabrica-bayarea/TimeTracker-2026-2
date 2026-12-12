using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace TimeTracker.Agent.Config;

// Estado local do agente (associação, token protegido com DPAPI e URL do servidor)
// Persistido em %LOCALAPPDATA%\TimeTrackerAgent\agent-config.json
public class AgentConfig
{
    private static readonly string FilePath = Path.Combine(
        Environment.GetFolderPath(
            Environment.SpecialFolder.LocalApplicationData
        ),
        "TimeTrackerAgent", "agent-config.json"
    );

    private static readonly object FileLock = new();
    private static AgentConfig? _instance;

    public static AgentConfig Instance => _instance ??= Load();

    public bool IsAssociated => !string.IsNullOrWhiteSpace(AuthToken);
    public string? AuthToken { get; private set; }
    public DateTime? AssociatedAtUtc { get; private set; }
    public string? ServerBaseUrl { get; private set; }

    public string EffectiveBaseUrl =>
        !string.IsNullOrWhiteSpace(ServerBaseUrl)
            ? ServerBaseUrl!
            : EnsureTrailingSlash(AppConfig.Instance.Api.BaseUrl);

    public static bool TryNormalizeServerUrl(
        string raw,
        bool requireHttps,
        out string normalized,
        out string error
    )
    {
        normalized = string.Empty;
        error = string.Empty;

        string trimmed = (raw ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(trimmed))
        {
            error = "Informe o endereço do servidor (ex.: http://192.168.1.156:8000).";
            return false;
        }

        if (!trimmed.Contains("://", StringComparison.Ordinal))
        {
            trimmed = (requireHttps ? "https://" : "http://") + trimmed;
        }

        if (!Uri.TryCreate(trimmed, UriKind.Absolute, out Uri? uri)
            || (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps)
            || string.IsNullOrWhiteSpace(uri.Host))
        {
            error = "Endereço inválido. Use o formato http://IP:PORTA ou https://dominio.";
            return false;
        }

        if (requireHttps && uri.Scheme != Uri.UriSchemeHttps)
        {
            error = "Este ambiente exige endereço HTTPS (https://...).";
            return false;
        }

        if (!string.IsNullOrEmpty(uri.UserInfo) || !string.IsNullOrEmpty(uri.Query) || !string.IsNullOrEmpty(uri.Fragment))
        {
            error = "Informe apenas protocolo, host/IP e porta (sem query ou credenciais).";
            return false;
        }

        normalized = EnsureTrailingSlash(uri.GetLeftPart(UriPartial.Path));
        return true;
    }

    public static string EnsureTrailingSlash(string url) =>
        url.EndsWith('/') ? url : url + "/";

    public void SaveAssociation(string token)
    {
        DateTime associatedAt = DateTime.UtcNow;
        Persist(token, associatedAt, ServerBaseUrl);
        AuthToken = token;
        AssociatedAtUtc = associatedAt;
    }

    public void SaveServerUrl(string normalizedUrl)
    {
        string url = EnsureTrailingSlash(normalizedUrl.Trim());
        Persist(AuthToken, AssociatedAtUtc, url);
        ServerBaseUrl = url;
    }

    private static void Persist(string? token, DateTime? associatedAt, string? serverBaseUrl)
    {
        PersistedState persisted = new()
        {
            ProtectedToken = string.IsNullOrWhiteSpace(token)
                ? null
                : Convert.ToBase64String(
                    ProtectedData.Protect(
                        Encoding.UTF8.GetBytes(token),
                        null,
                        DataProtectionScope.CurrentUser
                    )
                ),
            AssociatedAtUtc = associatedAt,
            ServerBaseUrl = serverBaseUrl,
        };

        lock (FileLock)
        {
            Directory.CreateDirectory(Path.GetDirectoryName(FilePath)!);
            string tempPath = FilePath + ".tmp";
            File.WriteAllText(tempPath, JsonSerializer.Serialize(persisted), Encoding.UTF8);
            File.Move(tempPath, FilePath, overwrite: true);
        }
    }

    private static AgentConfig Load()
    {
        AgentConfig config = new();

        try
        {
            lock (FileLock)
            {
                if (!File.Exists(FilePath)) return config;

                PersistedState? persisted = JsonSerializer.Deserialize<PersistedState>(
                    File.ReadAllText(FilePath, Encoding.UTF8)
                );

                if (persisted is null) return config;

                if (!string.IsNullOrWhiteSpace(persisted.ServerBaseUrl))
                {
                    config.ServerBaseUrl = EnsureTrailingSlash(persisted.ServerBaseUrl.Trim());
                }

                if (persisted.ProtectedToken is { Length: > 0 })
                {
                    byte[] bytes = ProtectedData.Unprotect(
                        Convert.FromBase64String(persisted.ProtectedToken),
                        null,
                        DataProtectionScope.CurrentUser
                    );
                    config.AuthToken = Encoding.UTF8.GetString(bytes);
                    config.AssociatedAtUtc = persisted.AssociatedAtUtc;
                }
            }
        }
        catch
        {
            config.AuthToken = null;
            config.AssociatedAtUtc = null;
        }

        return config;
    }

    private class PersistedState
    {
        public string? ProtectedToken { get; set; }
        public DateTime? AssociatedAtUtc { get; set; }
        public string? ServerBaseUrl { get; set; }
    }
}
