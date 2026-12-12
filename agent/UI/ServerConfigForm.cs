using TimeTracker.Agent.Config;
using TimeTracker.Agent.Services;

namespace TimeTracker.Agent.UI;

// Permite alterar o endereço/IP do servidor Backend sem editar appsettings.json
public class ServerConfigForm : Form
{
    private readonly AgentOrchestrator _orchestrator;
    private readonly CardPanel _urlBoxCard;
    private readonly TextBox _urlInput;
    private readonly RoundedButton _testButton;
    private readonly RoundedButton _saveButton;
    private readonly CardPanel _feedbackBanner;
    private readonly Label _feedbackLabel;
    private readonly CancellationTokenSource _cts = new();

    private bool _testing;

    public bool Saved { get; private set; }

    public ServerConfigForm(AgentOrchestrator orchestrator)
    {
        _orchestrator = orchestrator;

        DashboardTheme.ApplyFormDefaults(this);
        Text = "Time Tracker — Configurar servidor";
        int pending = orchestrator.PendingCount();
        ClientSize = new Size(468, pending > 0 ? 372 : 322);

        Label eyebrowLabel = new()
        {
            Text = "CONEXÃO COM O BACKEND",
            Font = DashboardTheme.EyebrowFont,
            ForeColor = DashboardTheme.Brand,
            AutoSize = true,
            Location = new Point(22, 18),
        };

        Label titleLabel = new()
        {
            Text = "Configurar servidor",
            Font = DashboardTheme.TitleFont,
            ForeColor = DashboardTheme.Ink,
            AutoSize = true,
            Location = new Point(20, 34),
        };

        Label subtitleLabel = new()
        {
            Text = "Informe o endereço IP ou domínio da API do Time Tracker.",
            Font = DashboardTheme.MutedFont,
            ForeColor = DashboardTheme.Muted,
            AutoSize = false,
            Size = new Size(424, 20),
            Location = new Point(22, 62),
        };

        CardPanel card = new()
        {
            Location = new Point(22, 90),
            Size = new Size(424, pending > 0 ? 220 : 170),
        };

        Label fieldLabel = new()
        {
            Text = "Endereço do servidor (ex.: http://192.168.1.156:8000)",
            Font = DashboardTheme.BodyBoldFont,
            ForeColor = DashboardTheme.Ink,
            AutoSize = false,
            Size = new Size(392, 20),
            Location = new Point(16, 14),
        };

        _urlBoxCard = new()
        {
            Location = new Point(16, 38),
            Size = new Size(272, 38),
            CornerRadius = 8,
            FillColor = DashboardTheme.Surface,
            BorderColor = DashboardTheme.Line,
        };

        _urlInput = new()
        {
            BorderStyle = BorderStyle.None,
            BackColor = DashboardTheme.Surface,
            ForeColor = DashboardTheme.Ink,
            Font = DashboardTheme.BodyFont,
            Location = new Point(10, 10),
            Size = new Size(252, 20),
            Text = orchestrator.ServerBaseUrl,
        };
        _urlInput.Enter += (_, _) =>
        {
            _urlBoxCard.BorderColor = DashboardTheme.Brand;
            _urlBoxCard.Invalidate();
        };
        _urlInput.Leave += (_, _) =>
        {
            _urlBoxCard.BorderColor = DashboardTheme.Line;
            _urlBoxCard.Invalidate();
        };
        _urlBoxCard.Controls.Add(_urlInput);

        _testButton = new()
        {
            Text = "Testar",
            IsPrimary = false,
            Location = new Point(298, 38),
            Size = new Size(110, 38),
        };
        _testButton.Click += async (_, _) => await OnTestAsync();

        _feedbackBanner = new()
        {
            Location = new Point(16, 88),
            Size = new Size(392, 62),
            CornerRadius = 8,
            FillColor = DashboardTheme.Page,
            BorderColor = DashboardTheme.Line,
            Visible = false,
        };

        _feedbackLabel = new()
        {
            Location = new Point(12, 8),
            Size = new Size(368, 46),
            Font = DashboardTheme.BodyBoldFont,
            ForeColor = DashboardTheme.Muted,
            BackColor = Color.Transparent,
        };
        _feedbackBanner.Controls.Add(_feedbackLabel);

        card.Controls.Add(fieldLabel);
        card.Controls.Add(_urlBoxCard);
        card.Controls.Add(_testButton);
        card.Controls.Add(_feedbackBanner);

        if (pending > 0)
        {
            CardPanel pendingWarn = new()
            {
                Location = new Point(16, 160),
                Size = new Size(392, 46),
                CornerRadius = 8,
                FillColor = DashboardTheme.WarningBg,
                BorderColor = DashboardTheme.WarningBorder,
            };
            Label warnLabel = new()
            {
                Text = $"Atenção: há {pending} registro(s) pendente(s) na fila local que serão enviados ao novo servidor.",
                Font = DashboardTheme.MutedFont,
                ForeColor = DashboardTheme.WarningText,
                AutoSize = false,
                Size = new Size(368, 34),
                Location = new Point(12, 6),
                BackColor = Color.Transparent,
            };
            pendingWarn.Controls.Add(warnLabel);
            card.Controls.Add(pendingWarn);
        }

        int footerY = card.Bottom + 14;

        RoundedButton cancelButton = new()
        {
            Text = "Cancelar",
            IsPrimary = false,
            Location = new Point(236, footerY),
            Size = new Size(100, 36),
            DialogResult = DialogResult.Cancel,
        };

        _saveButton = new()
        {
            Text = "Salvar",
            IsPrimary = true,
            Location = new Point(346, footerY),
            Size = new Size(100, 36),
        };
        _saveButton.Click += (_, _) => OnSave();

        AcceptButton = _saveButton;
        CancelButton = cancelButton;

        Controls.Add(eyebrowLabel);
        Controls.Add(titleLabel);
        Controls.Add(subtitleLabel);
        Controls.Add(card);
        Controls.Add(cancelButton);
        Controls.Add(_saveButton);

        FormClosing += (_, _) => _cts.Cancel();
    }

    private void ShowFeedback(string message, BadgeTone tone)
    {
        (Color bg, Color border, Color fg) = tone switch
        {
            BadgeTone.Success => (DashboardTheme.SuccessBg, DashboardTheme.SuccessBorder, DashboardTheme.SuccessText),
            BadgeTone.Danger => (DashboardTheme.DangerBg, DashboardTheme.DangerBorder, DashboardTheme.DangerText),
            _ => (DashboardTheme.BrandTint, DashboardTheme.BrandBorder, DashboardTheme.Brand),
        };

        _feedbackBanner.FillColor = bg;
        _feedbackBanner.BorderColor = border;
        _feedbackLabel.ForeColor = fg;
        _feedbackLabel.Text = message;
        _feedbackBanner.Visible = true;
        _feedbackBanner.Invalidate();
    }

    private async Task OnTestAsync()
    {
        if (_testing) return;

        if (!AgentConfig.TryNormalizeServerUrl(
            _urlInput.Text,
            AppConfig.Instance.Api.RequireHttps,
            out string normalized,
            out string error))
        {
            ShowFeedback(error, BadgeTone.Danger);
            return;
        }

        _urlInput.Text = normalized;
        _testing = true;
        _testButton.Enabled = false;
        _saveButton.Enabled = false;
        ShowFeedback("Testando conexão com o servidor…", BadgeTone.Brand);

        try
        {
            (bool ok, string msg) = await _orchestrator.Api.TestConnectionAsync(normalized, _cts.Token);
            if (IsDisposed) return;
            ShowFeedback(msg, ok ? BadgeTone.Success : BadgeTone.Danger);
        }
        catch (OperationCanceledException)
        {
            return;
        }
        finally
        {
            if (!IsDisposed)
            {
                _testing = false;
                _testButton.Enabled = true;
                _saveButton.Enabled = true;
            }
        }
    }

    private void OnSave()
    {
        if (!AgentConfig.TryNormalizeServerUrl(
            _urlInput.Text,
            AppConfig.Instance.Api.RequireHttps,
            out string normalized,
            out string error))
        {
            ShowFeedback(error, BadgeTone.Danger);
            return;
        }

        try
        {
            _orchestrator.UpdateServerUrl(normalized);
            Saved = true;
            DialogResult = DialogResult.OK;
            Close();
        }
        catch (Exception ex)
        {
            ShowFeedback($"Não foi possível salvar: {ex.Message}", BadgeTone.Danger);
        }
    }
}

