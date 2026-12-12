namespace TimeTracker.Agent.UI;

// Aviso de transparência exibido uma única vez na primeira execução
public class FirstRunNoticeForm : Form
{
    public FirstRunNoticeForm()
    {
        DashboardTheme.ApplyFormDefaults(this);
        Text = "Time Tracker — Aviso de Monitoramento";
        ClientSize = new Size(472, 378);

        Label eyebrowLabel = new()
        {
            Text = "TRANSPARÊNCIA · TIME TRACKER",
            Font = DashboardTheme.EyebrowFont,
            ForeColor = DashboardTheme.Brand,
            AutoSize = true,
            Location = new Point(22, 18),
        };

        Label titleLabel = new()
        {
            Text = "Aviso de monitoramento",
            Font = DashboardTheme.TitleFont,
            ForeColor = DashboardTheme.Ink,
            AutoSize = true,
            Location = new Point(20, 34),
        };

        // Card principal
        CardPanel contentCard = new()
        {
            Location = new Point(22, 72),
            Size = new Size(428, 240),
        };

        Label introLabel = new()
        {
            Text =
                "Este computador possui o Time Tracker Agent em execução.\n" +
                "Enquanto o agente estiver ativo, são registrados periodicamente:",
            Font = DashboardTheme.BodyFont,
            ForeColor = DashboardTheme.Ink,
            AutoSize = false,
            Size = new Size(396, 40),
            Location = new Point(16, 14),
        };

        Label bulletsLabel = new()
        {
            Text =
                "•  Nome do processo / aplicativo em uso\n" +
                "•  Título da janela em primeiro plano\n" +
                "•  Interação recente de mouse/teclado (Ativo ou Inativo)",
            Font = DashboardTheme.BodyBoldFont,
            ForeColor = DashboardTheme.Ink,
            AutoSize = false,
            Size = new Size(396, 62),
            Location = new Point(20, 58),
        };

        CardPanel privacyHighlight = new()
        {
            Location = new Point(16, 126),
            Size = new Size(396, 56),
            CornerRadius = 8,
            FillColor = DashboardTheme.BrandTint,
            BorderColor = DashboardTheme.BrandBorder,
        };

        Label privacyLabel = new()
        {
            Text =
                "O conteúdo digitado, clicado ou exibido na tela NÃO é coletado — " +
                "apenas o nome do processo e o texto da barra de título.",
            Font = DashboardTheme.MutedFont,
            ForeColor = DashboardTheme.Brand,
            AutoSize = false,
            Size = new Size(372, 40),
            Location = new Point(12, 8),
            BackColor = Color.Transparent,
        };
        privacyHighlight.Controls.Add(privacyLabel);

        Label footerNote = new()
        {
            Text =
                "O intervalo de captura e o limite de inatividade são definidos centralmente " +
                "e podem ser consultados pelo menu \"Status\" na bandeja do sistema.",
            Font = DashboardTheme.MutedFont,
            ForeColor = DashboardTheme.Muted,
            AutoSize = false,
            Size = new Size(396, 38),
            Location = new Point(16, 192),
        };

        contentCard.Controls.Add(introLabel);
        contentCard.Controls.Add(bulletsLabel);
        contentCard.Controls.Add(privacyHighlight);
        contentCard.Controls.Add(footerNote);

        RoundedButton okButton = new()
        {
            Text = "Entendi",
            IsPrimary = true,
            Location = new Point(340, 326),
            Size = new Size(110, 36),
            DialogResult = DialogResult.OK,
        };

        AcceptButton = okButton;

        Controls.Add(eyebrowLabel);
        Controls.Add(titleLabel);
        Controls.Add(contentCard);
        Controls.Add(okButton);
    }
}
