using TimeTracker.Agent.Dtos;
using TimeTracker.Agent.Models;
using TimeTracker.Agent.Services;

namespace TimeTracker.Agent.UI;

// Mostra ao colaborador o que está sendo capturado no momento em layout de cards
public class StatusForm : Form
{
    private readonly AgentOrchestrator _orchestrator;
    private readonly Label _identityLabel;
    private readonly Label _serverLabel;
    private readonly StatusBadge _connectionBadge;
    private readonly StatusBadge _associationBadge;
    private readonly StatusBadge _activityBadge;
    private readonly CardPanel _taskPill;
    private readonly Label _taskValueLabel;
    private readonly Label _processValueLabel;
    private readonly Label _windowTitleLabel;
    private readonly Label _queueValueLabel;
    private readonly Label _intervalValueLabel;
    private readonly Label _idleLimitValueLabel;
    private readonly System.Windows.Forms.Timer _refreshTimer;

    public StatusForm(
        AgentOrchestrator orchestrator,
        Action? onConfigureServer = null,
        Action? onConfigureAssociation = null
    )
    {
        _orchestrator = orchestrator;

        DashboardTheme.ApplyFormDefaults(this);
        Text = "Time Tracker — Status";
        ClientSize = new Size(468, 458);

        // Cabeçalho
        Label eyebrowLabel = new()
        {
            Text = "TIME TRACKER · AGENTE",
            Font = DashboardTheme.EyebrowFont,
            ForeColor = DashboardTheme.Brand,
            AutoSize = true,
            Location = new Point(20, 18),
        };

        Label titleLabel = new()
        {
            Text = "Estado do agente",
            Font = DashboardTheme.TitleFont,
            ForeColor = DashboardTheme.Ink,
            AutoSize = true,
            Location = new Point(18, 34),
        };

        _identityLabel = new()
        {
            Font = DashboardTheme.MutedFont,
            ForeColor = DashboardTheme.Muted,
            AutoSize = false,
            AutoEllipsis = true,
            Size = new Size(275, 18),
            Location = new Point(20, 62),
        };

        _serverLabel = new()
        {
            Font = DashboardTheme.MutedFont,
            ForeColor = DashboardTheme.Muted,
            AutoSize = false,
            AutoEllipsis = true,
            Size = new Size(428, 18),
            Location = new Point(20, 80),
        };

        _connectionBadge = new()
        {
            Location = new Point(304, 38),
            Size = new Size(144, 26),
        };

        // Card 1 — Status e Task ativa
        CardPanel statusCard = new()
        {
            Location = new Point(20, 106),
            Size = new Size(428, 114),
        };

        Label statusCardTitle = new()
        {
            Text = "Status e task ativa",
            Font = DashboardTheme.SectionTitleFont,
            ForeColor = DashboardTheme.Ink,
            AutoSize = true,
            Location = new Point(16, 12),
        };

        _associationBadge = new()
        {
            Location = new Point(16, 38),
            Size = new Size(188, 26),
        };

        _activityBadge = new()
        {
            Location = new Point(214, 38),
            Size = new Size(198, 26),
        };

        _taskPill = new()
        {
            Location = new Point(16, 72),
            Size = new Size(396, 30),
            CornerRadius = 8,
            FillColor = DashboardTheme.NeutralBg,
            BorderColor = DashboardTheme.Line,
        };

        _taskValueLabel = new()
        {
            Font = DashboardTheme.BodyBoldFont,
            ForeColor = DashboardTheme.Muted,
            AutoSize = false,
            AutoEllipsis = true,
            TextAlign = ContentAlignment.MiddleLeft,
            Location = new Point(12, 0),
            Size = new Size(372, 30),
            BackColor = Color.Transparent,
        };
        _taskPill.Controls.Add(_taskValueLabel);

        statusCard.Controls.Add(statusCardTitle);
        statusCard.Controls.Add(_associationBadge);
        statusCard.Controls.Add(_activityBadge);
        statusCard.Controls.Add(_taskPill);

        // Card 2 — Última captura
        CardPanel captureCard = new()
        {
            Location = new Point(20, 232),
            Size = new Size(428, 84),
        };

        Label captureCardTitle = new()
        {
            Text = "Última captura",
            Font = DashboardTheme.SectionTitleFont,
            ForeColor = DashboardTheme.Ink,
            AutoSize = true,
            Location = new Point(16, 12),
        };

        _processValueLabel = new()
        {
            Font = DashboardTheme.BodyBoldFont,
            ForeColor = DashboardTheme.Ink,
            AutoSize = false,
            AutoEllipsis = true,
            Location = new Point(16, 35),
            Size = new Size(396, 20),
        };

        _windowTitleLabel = new()
        {
            Font = DashboardTheme.MutedFont,
            ForeColor = DashboardTheme.Muted,
            AutoSize = false,
            AutoEllipsis = true,
            Location = new Point(16, 56),
            Size = new Size(396, 18),
        };

        captureCard.Controls.Add(captureCardTitle);
        captureCard.Controls.Add(_processValueLabel);
        captureCard.Controls.Add(_windowTitleLabel);

        // Card 3 — Métricas (Fila, Intervalo, Limite de inatividade)
        CardPanel metricsCard = new()
        {
            Location = new Point(20, 328),
            Size = new Size(428, 66),
        };

        _queueValueLabel = CreateMetricBlock(metricsCard, "Pendentes", 16, 126);
        _intervalValueLabel = CreateMetricBlock(metricsCard, "Intervalo", 154, 126);
        _idleLimitValueLabel = CreateMetricBlock(metricsCard, "Inatividade", 292, 120);

        // Rodapé — Ações rápidas + Fechar
        RoundedButton serverButton = new()
        {
            Text = "Alterar servidor",
            IsPrimary = false,
            Location = new Point(20, 408),
            Size = new Size(130, 34),
            Visible = onConfigureServer is not null,
        };
        serverButton.Click += (_, _) =>
        {
            onConfigureServer?.Invoke();
            RefreshLabels();
        };

        RoundedButton codeButton = new()
        {
            Text = "Alterar código",
            IsPrimary = false,
            Location = new Point(158, 408),
            Size = new Size(122, 34),
            Visible = onConfigureAssociation is not null,
        };
        codeButton.Click += (_, _) =>
        {
            onConfigureAssociation?.Invoke();
            RefreshLabels();
        };

        RoundedButton closeButton = new()
        {
            Text = "Fechar",
            IsPrimary = false,
            Location = new Point(348, 408),
            Size = new Size(100, 34),
            DialogResult = DialogResult.OK,
        };
        closeButton.Click += (_, _) => Close();
        CancelButton = closeButton;

        Controls.Add(eyebrowLabel);
        Controls.Add(titleLabel);
        Controls.Add(_identityLabel);
        Controls.Add(_serverLabel);
        Controls.Add(_connectionBadge);
        Controls.Add(statusCard);
        Controls.Add(captureCard);
        Controls.Add(metricsCard);
        Controls.Add(serverButton);
        Controls.Add(codeButton);
        Controls.Add(closeButton);

        _refreshTimer = new System.Windows.Forms.Timer { Interval = 1000 };
        _refreshTimer.Tick += (_, _) => RefreshLabels();
        _refreshTimer.Start();

        FormClosed += (_, _) => _refreshTimer.Stop();

        RefreshLabels();
    }

    private static Label CreateMetricBlock(Control parent, string caption, int x, int width)
    {
        Label captionLabel = new()
        {
            Text = caption.ToUpperInvariant(),
            Font = DashboardTheme.EyebrowFont,
            ForeColor = DashboardTheme.Muted,
            AutoSize = false,
            Size = new Size(width, 16),
            Location = new Point(x, 12),
        };

        Label valueLabel = new()
        {
            Font = DashboardTheme.MetricValueFont,
            ForeColor = DashboardTheme.Ink,
            AutoSize = false,
            Size = new Size(width, 24),
            Location = new Point(x, 30),
        };

        parent.Controls.Add(captionLabel);
        parent.Controls.Add(valueLabel);
        return valueLabel;
    }

    private void RefreshLabels()
    {
        _identityLabel.Text = $"{_orchestrator.Username} · {_orchestrator.Hostname}";
        _serverLabel.Text = $"Servidor: {_orchestrator.ServerBaseUrl}";

        if (_orchestrator.IsOnline)
        {
            _connectionBadge.Text = "Servidor: OK";
            _connectionBadge.Tone = BadgeTone.Success;
        }
        else
        {
            _connectionBadge.Text = "Reconectando…";
            _connectionBadge.Tone = BadgeTone.Danger;
        }

        bool associated = _orchestrator.IsAssociated;
        _associationBadge.Text = associated ? "Associado à equipe" : "Não associado";
        _associationBadge.Tone = associated ? BadgeTone.Success : BadgeTone.Danger;

        if (_orchestrator.Capture.IsPaused)
        {
            _activityBadge.Text = "Monitoramento pausado";
            _activityBadge.Tone = BadgeTone.Warning;
        }
        else if (_orchestrator.Capture.LastCapturedIsIdle)
        {
            _activityBadge.Text = "Atividade: Inativo";
            _activityBadge.Tone = BadgeTone.Warning;
        }
        else
        {
            _activityBadge.Text = "Atividade: Ativo";
            _activityBadge.Tone = BadgeTone.Success;
        }

        TaskDto? activeTask = _orchestrator.ActiveTask;
        if (activeTask is null)
        {
            _taskValueLabel.Text = "Task: Aguardando seleção";
            _taskValueLabel.ForeColor = DashboardTheme.Muted;
            _taskPill.FillColor = DashboardTheme.NeutralBg;
            _taskPill.BorderColor = DashboardTheme.Line;
        }
        else
        {
            _taskValueLabel.Text = $"Task ativa: {activeTask.Title}";
            _taskValueLabel.ForeColor = DashboardTheme.Brand;
            _taskPill.FillColor = DashboardTheme.BrandTint;
            _taskPill.BorderColor = DashboardTheme.BrandBorder;
        }
        _taskPill.Invalidate();

        ActiveWindowInfo? window = _orchestrator.Capture.LastCapturedWindow;
        if (window != null)
        {
            _processValueLabel.Text = window.ProcessName;
            _windowTitleLabel.Text = string.IsNullOrWhiteSpace(window.WindowTitle)
                ? "(sem título)"
                : window.WindowTitle;
        }
        else
        {
            _processValueLabel.Text = "Aguardando primeiro ciclo…";
            _windowTitleLabel.Text = "Nenhuma janela capturada ainda.";
        }

        AgentSettings settings = _orchestrator.Settings.CurrentSettings;
        _queueValueLabel.Text = $"{_orchestrator.PendingCount()}";
        _intervalValueLabel.Text = $"{settings.CaptureIntervalSeconds}s";
        _idleLimitValueLabel.Text = $"{settings.IdleTimeoutSeconds}s";
    }
}
