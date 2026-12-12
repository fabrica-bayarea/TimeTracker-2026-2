using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using TimeTracker.Agent.Config;
using TimeTracker.Agent.Dtos;
using TimeTracker.Agent.Models;

namespace TimeTracker.Agent.Services;

public interface IApiClient
{
    Task<SystemSettingsDto?> GetSettingsAsync(
        CancellationToken ct = default
    );
    Task SendActivityAsync(
        ActivityLogCreateDto log, CancellationToken ct = default
    );
    Task<AssociationResult> AssociateAsync(
        string code, string username,
        string hostname, CancellationToken ct = default
    );
    // Lança HttpRequestException em falha HTTP (StatusCode preenchido)
    Task<IReadOnlyList<TaskDto>> GetMyTasksAsync(
        CancellationToken ct = default
    );
    void SetAuthToken(string? token);
    string BaseUrl { get; }
    void UpdateBaseUrl(string newBaseUrl);
    Task<(bool Ok, string Message)> TestConnectionAsync(
        string candidateBaseUrl, CancellationToken ct = default
    );
}

public class HttpApiClient : IApiClient
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower,
        PropertyNameCaseInsensitive = true,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    private readonly ApiConfig _config;
    private HttpClient _http;
    private string _baseUrl;
    private string? _authToken;

    public string BaseUrl => _baseUrl;

    public HttpApiClient()
    {
        _config = AppConfig.Instance.Api;
        _baseUrl = AgentConfig.Instance.EffectiveBaseUrl;
        _http = BuildClient(_baseUrl);
    }

    private HttpClient BuildClient(string baseUrl)
    {
        if (_config.RequireHttps &&
            !baseUrl.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException(
                "A URL base da API deve usar HTTPS " +
                "(ou defina Api.RequireHttps=false para testes locais)."
            );
        }

        HttpClient client = new()
        {
            BaseAddress = new Uri(baseUrl),
            Timeout = TimeSpan.FromSeconds(_config.TimeoutSeconds),
        };

        if (!string.IsNullOrWhiteSpace(_authToken))
        {
            client.DefaultRequestHeaders.Authorization =
                new AuthenticationHeaderValue("Bearer", _authToken);
        }

        return client;
    }

    public void UpdateBaseUrl(string newBaseUrl)
    {
        string normalized = AgentConfig.EnsureTrailingSlash(newBaseUrl.Trim());
        HttpClient next = BuildClient(normalized);
        _http = next;
        _baseUrl = normalized;
    }

    public async Task<(bool Ok, string Message)> TestConnectionAsync(
        string candidateBaseUrl, CancellationToken ct = default
    )
    {
        try
        {
            string normalized = AgentConfig.EnsureTrailingSlash(candidateBaseUrl.Trim());
            using HttpClient probe = new()
            {
                BaseAddress = new Uri(normalized),
                Timeout = TimeSpan.FromSeconds(5),
            };
            using HttpResponseMessage response = await probe.GetAsync("", ct);
            if (response.IsSuccessStatusCode)
            {
                return (true, $"Conexão bem-sucedida ({(int)response.StatusCode} OK).");
            }

            return (false, $"Servidor respondeu HTTP {(int)response.StatusCode}.");
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            throw;
        }
        catch (TaskCanceledException)
        {
            return (false, "Tempo esgotado ao conectar ao servidor (5s).");
        }
        catch (Exception ex)
        {
            return (false, $"Não foi possível conectar: {ex.Message}");
        }
    }

    public async Task<SystemSettingsDto?> GetSettingsAsync(
        CancellationToken ct = default
    )
    {
        HttpResponseMessage response;
        response = await _http.GetAsync(
            _config.Endpoints.GetSettings, ct
        );

        response.EnsureSuccessStatusCode();

        return await (
            response
            .Content
            .ReadFromJsonAsync<SystemSettingsDto>(JsonOptions, ct)
        );
    }

    public async Task SendActivityAsync(
        ActivityLogCreateDto log, CancellationToken ct = default
    )
    {
        HttpResponseMessage response;
        response = await _http.PostAsJsonAsync(
            _config.Endpoints.SendActivity, log, JsonOptions, ct
        );

        response.EnsureSuccessStatusCode(); // 201 Created se OK
    }

    // Tasks atribuídas ao colaborador autenticado (Bearer do agente)
    public async Task<IReadOnlyList<TaskDto>> GetMyTasksAsync(
        CancellationToken ct = default
    )
    {
        HttpResponseMessage response;
        response = await _http.GetAsync(_config.Endpoints.MyTasks, ct);

        response.EnsureSuccessStatusCode();

        List<TaskDto>? tasks = await (
            response
            .Content
            .ReadFromJsonAsync<List<TaskDto>>(JsonOptions, ct)
        );

        return tasks ?? [];
    }

    public void SetAuthToken(string? token)
    {
        _authToken = string.IsNullOrWhiteSpace(token) ? null : token;
        _http.DefaultRequestHeaders.Authorization =
            _authToken is null ? null : new AuthenticationHeaderValue("Bearer", _authToken);
    }

    // Envia o código de 6 dígitos junto com usuário Windows e hostname
    // Nunca lança por falha de rede/HTTP,
    // devolve um resultado com mensagem amigável
    public async Task<AssociationResult> AssociateAsync(
        string code, string username,
        string hostname, CancellationToken ct = default
    )
    {
        try
        {
            AssociateRequestDto request = new()
            {
                Code = code,
                Username = username,
                Hostname = hostname
            };
            HttpResponseMessage response = await _http.PostAsJsonAsync(
                _config.Endpoints.Associate, request, JsonOptions, ct
            );

            if (response.IsSuccessStatusCode)
            {
                AssociateResponseDto? body = (
                    await (
                        response
                        .Content
                        .ReadFromJsonAsync<AssociateResponseDto>(
                            JsonOptions, ct
                        )
                    )
                );
                string? token = body?.Token ?? body?.AccessToken;

                if (string.IsNullOrWhiteSpace(token))
                    return new AssociationResult(
                        AssociationOutcome.ServerError,
                        "O servidor respondeu sem o token de autorização. " +
                        "Tente novamente ou fale com o suporte."
                    );
                else
                    return new AssociationResult(
                        AssociationOutcome.Success,
                        "Associado com sucesso!",
                        token
                    );
            }

            // Respostas típicas para código inexistente/expirado/já usado
            // ou formato inválido.
            HashSet<HttpStatusCode> possibleErrors =
            [
                HttpStatusCode.BadRequest, HttpStatusCode.Unauthorized,
                HttpStatusCode.Forbidden, HttpStatusCode.NotFound,
                HttpStatusCode.Conflict, HttpStatusCode.Gone,
                HttpStatusCode.UnprocessableEntity
            ];

            if (possibleErrors.Contains(response.StatusCode))
                return new AssociationResult(
                    AssociationOutcome.InvalidCode,
                    "Código inválido ou expirado. " +
                    "Confira o código com seu gestor e tente novamente."
                );

            return new AssociationResult(
                AssociationOutcome.ServerError,
                "O servidor não conseguiu processar a solicitação agora. " +
                "Tente novamente em instantes."
            );
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            throw;
        }
        catch
        {
            return new AssociationResult(
                AssociationOutcome.ServerError,
                "Não foi possível conectar ao servidor. " +
                "Verifique sua conexão e tente novamente."
            );
        }
    }
}
