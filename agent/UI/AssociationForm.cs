using TimeTracker.Agent.Models;
using TimeTracker.Agent.Services;

namespace TimeTracker.Agent.UI;

// O colaborador digita o código de 6 dígitos do gestor para associar a
// máquina e liberar o monitoramento
public class AssociationForm : Form
{
    private const int CodeLength = 6;

    private readonly AgentOrchestrator _orchestrator;
    private readonly Label _serverLabel;
    private readonly CardPanel _inputBoxCard;
    private readonly TextBox _codeInput;
    private readonly RoundedButton _connectButton;
    private readonly CardPanel _statusBanner;
    private readonly Label _statusLabel;
    private readonly CancellationTokenSource _cts = new();

    private bool _busy;
    private bool _sanitizing;

    public bool Associated { get; private set; }

    public AssociationForm(AgentOrchestrator orchestrator)
    {
        _orchestrator = orchestrator;

        DashboardTheme.ApplyFormDefaults(this);
        Text = "Time Tracker — Associar ao gestor";
        ClientSize = new Size(432, 340);

        Label eyebrowLabel = new()
        {
            Text = "ACESSO DA EQUIPE",
            Font = DashboardTheme.EyebrowFont,
            ForeColor = DashboardTheme.Brand,
            AutoSize = true,
            Location = new Point(22, 18),
        };

        Label titleLabel = new()
        {
            Text = "Associar ao gestor",
            Font = DashboardTheme.TitleFont,
            ForeColor = DashboardTheme.Ink,
            AutoSize = true,
            Location = new Point(20, 34),
        };

        Label identityLabel = new()
        {
            Text = $"Usuário: {orchestrator.Username} · Estação: {orchestrator.Hostname}",
            Font = DashboardTheme.MutedFont,
            ForeColor = DashboardTheme.Muted,
            AutoSize = false,
            AutoEllipsis = true,
            Size = new Size(388, 20),
            Location = new Point(22, 62),
        };

        _serverLabel = new()
        {
            Text = $"Servidor: {orchestrator.ServerBaseUrl}",
            Font = DashboardTheme.MutedFont,
            ForeColor = DashboardTheme.Muted,
            AutoSize = false,
            AutoEllipsis = true,
            Size = new Size(274, 20),
            Location = new Point(22, 82),
        };

        RoundedButton serverButton = new()
        {
            Text = "Alterar servidor",
            IsPrimary = false,
            Font = DashboardTheme.BadgeFont,
            Location = new Point(302, 78),
            Size = new Size(108, 26),
            CornerRadius = 6,
        };
        serverButton.Click += (_, _) =>
        {
            using ServerConfigForm serverForm = new(_orchestrator) { Icon = Icon };
            if (serverForm.ShowDialog(this) == DialogResult.OK)
            {
                _serverLabel.Text = $"Servidor: {_orchestrator.ServerBaseUrl}";
            }
        };

        // Card principal
        CardPanel card = new()
        {
            Location = new Point(22, 114),
            Size = new Size(388, 204),
        };

        Label promptLabel = new()
        {
            Text = "Digite o código de 6 dígitos fornecido pelo seu gestor:",
            Font = DashboardTheme.BodyFont,
            ForeColor = DashboardTheme.Ink,
            AutoSize = false,
            Size = new Size(356, 22),
            Location = new Point(16, 16),
        };

        _inputBoxCard = new()
        {
            Location = new Point(16, 48),
            Size = new Size(192, 46),
            CornerRadius = 8,
            FillColor = DashboardTheme.Surface,
            BorderColor = DashboardTheme.Line,
        };

        _codeInput = new()
        {
            BorderStyle = BorderStyle.None,
            BackColor = DashboardTheme.Surface,
            ForeColor = DashboardTheme.Ink,
            Location = new Point(10, 9),
            Size = new Size(172, 30),
            MaxLength = CodeLength,
            Font = DashboardTheme.MonoCodeFont,
            TextAlign = HorizontalAlignment.Center,
        };
        _codeInput.KeyPress += OnCodeKeyPress;
        _codeInput.TextChanged += OnCodeTextChanged;
        _codeInput.Enter += (_, _) =>
        {
            _inputBoxCard.BorderColor = DashboardTheme.Brand;
            _inputBoxCard.Invalidate();
        };
        _codeInput.Leave += (_, _) =>
        {
            _inputBoxCard.BorderColor = DashboardTheme.Line;
            _inputBoxCard.Invalidate();
        };
        _inputBoxCard.Controls.Add(_codeInput);

        _connectButton = new()
        {
            Text = "Conectar",
            IsPrimary = true,
            Location = new Point(220, 48),
            Size = new Size(152, 46),
            Enabled = false,
        };
        _connectButton.Click += async (_, _) => await OnConnectAsync();

        _statusBanner = new()
        {
            Location = new Point(16, 110),
            Size = new Size(356, 62),
            CornerRadius = 8,
            FillColor = DashboardTheme.Page,
            BorderColor = DashboardTheme.Line,
            Visible = false,
        };

        _statusLabel = new()
        {
            Location = new Point(12, 8),
            Size = new Size(332, 46),
            Font = DashboardTheme.BodyBoldFont,
            ForeColor = DashboardTheme.Muted,
            BackColor = Color.Transparent,
        };
        _statusBanner.Controls.Add(_statusLabel);

        card.Controls.Add(promptLabel);
        card.Controls.Add(_inputBoxCard);
        card.Controls.Add(_connectButton);
        card.Controls.Add(_statusBanner);

        // Enter também envia
        AcceptButton = _connectButton;

        Controls.Add(eyebrowLabel);
        Controls.Add(titleLabel);
        Controls.Add(identityLabel);
        Controls.Add(_serverLabel);
        Controls.Add(serverButton);
        Controls.Add(card);

        FormClosing += (_, _) => _cts.Cancel();
    }

    private void OnCodeKeyPress(object? sender, KeyPressEventArgs e)
    {
        if (!char.IsControl(e.KeyChar) && !char.IsDigit(e.KeyChar))
            e.Handled = true;
    }

    private void OnCodeTextChanged(object? sender, EventArgs e)
    {
        if (_sanitizing) return;

        string digitsOnly = new(
            [.. _codeInput.Text.Where(char.IsDigit).Take(CodeLength)]
        );

        if (digitsOnly != _codeInput.Text)
        {
            _sanitizing = true;
            _codeInput.Text = digitsOnly;
            _codeInput.SelectionStart = digitsOnly.Length;
            _sanitizing = false;
        }

        UpdateControlState();
    }

    private void UpdateControlState()
    {
        _codeInput.ReadOnly = _busy;
        _connectButton.Enabled = !_busy && _codeInput.Text.Length == CodeLength;
    }

    private void ShowStatus(string message, BadgeTone tone)
    {
        (Color bg, Color border, Color fg) = tone switch
        {
            BadgeTone.Success => (DashboardTheme.SuccessBg, DashboardTheme.SuccessBorder, DashboardTheme.SuccessText),
            BadgeTone.Danger => (DashboardTheme.DangerBg, DashboardTheme.DangerBorder, DashboardTheme.DangerText),
            _ => (DashboardTheme.BrandTint, DashboardTheme.BrandBorder, DashboardTheme.Brand),
        };

        _statusBanner.FillColor = bg;
        _statusBanner.BorderColor = border;
        _statusLabel.ForeColor = fg;
        _statusLabel.Text = message;
        _statusBanner.Visible = true;
        _statusBanner.Invalidate();
    }

    private async Task OnConnectAsync()
    {
        if (_busy || _codeInput.Text.Length != CodeLength) return;

        _busy = true;
        UpdateControlState();
        ShowStatus("Conectando ao servidor…", BadgeTone.Brand);

        AssociationResult result;

        try
        {
            result = await _orchestrator.AssociateAsync(
                _codeInput.Text, _cts.Token
            );
        }
        catch (OperationCanceledException)
        {
            return;
        }

        if (IsDisposed) return;

        _busy = false;

        if (result.Outcome == AssociationOutcome.Success)
        {
            Associated = true;
            _codeInput.ReadOnly = true;
            _connectButton.Enabled = false;
            ShowStatus(result.Message, BadgeTone.Success);

            try
            {
                await Task.Delay(1500, _cts.Token);
            }
            catch (OperationCanceledException)
            {
                return;
            }

            DialogResult = DialogResult.OK;
            Close();
            return;
        }

        ShowStatus(result.Message, BadgeTone.Danger);
        UpdateControlState();
        _codeInput.Focus();
        _codeInput.SelectAll();
    }
}
