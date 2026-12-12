using System.Diagnostics.CodeAnalysis;
using System.Drawing.Drawing2D;

namespace TimeTracker.Agent.UI;

/// <summary>
/// Tokens visuais compartilhados com o Dashboard Web (FrontEnd/src/app/styles/index.css)
/// para manter identidade visual única entre painel e Agente Desktop.
/// </summary>
public static class DashboardTheme
{
    // Paleta principal (--brand, --page, --ink, --muted, --line)
    public static readonly Color Brand = Color.FromArgb(0x5B, 0x4B, 0xE0);       // #5b4be0
    public static readonly Color BrandHover = Color.FromArgb(0x43, 0x38, 0xCA);  // #4338ca
    public static readonly Color BrandTint = Color.FromArgb(0xEE, 0xF2, 0xFF);   // #eef2ff
    public static readonly Color BrandBorder = Color.FromArgb(0xC7, 0xD2, 0xFE); // #c7d2fe
    public static readonly Color BrandDisabled = Color.FromArgb(0xA5, 0xB4, 0xFC);

    public static readonly Color Page = Color.FromArgb(0xF6, 0xF7, 0xFB);        // #f6f7fb
    public static readonly Color Surface = Color.White;                          // #ffffff
    public static readonly Color SurfaceHover = Color.FromArgb(0xF8, 0xFA, 0xFC);// #f8fafc
    public static readonly Color Ink = Color.FromArgb(0x20, 0x23, 0x3B);         // #20233b
    public static readonly Color Muted = Color.FromArgb(0x59, 0x65, 0x79);       // #596579
    public static readonly Color Line = Color.FromArgb(0xE6, 0xE8, 0xF0);        // #e6e8f0

    // Estados semânticos (pills/badges)
    public static readonly Color SuccessText = Color.FromArgb(0x04, 0x78, 0x57); // #047857
    public static readonly Color SuccessBg = Color.FromArgb(0xEC, 0xFD, 0xF5);   // #ecfdf5
    public static readonly Color SuccessBorder = Color.FromArgb(0xA7, 0xF3, 0xD0);

    public static readonly Color WarningText = Color.FromArgb(0xB4, 0x53, 0x09); // #b45309
    public static readonly Color WarningBg = Color.FromArgb(0xFF, 0xFB, 0xEB);   // #fffbeb
    public static readonly Color WarningBorder = Color.FromArgb(0xFD, 0xE6, 0x8A);

    public static readonly Color DangerText = Color.FromArgb(0xB9, 0x1C, 0x1C);  // #b91c1c
    public static readonly Color DangerBg = Color.FromArgb(0xFE, 0xF2, 0xF2);    // #fef2f2
    public static readonly Color DangerBorder = Color.FromArgb(0xFE, 0xCA, 0xCA);

    public static readonly Color NeutralText = Color.FromArgb(0x47, 0x55, 0x69); // #475569
    public static readonly Color NeutralBg = Color.FromArgb(0xF1, 0xF5, 0xF9);   // #f1f5f9
    public static readonly Color NeutralBorder = Color.FromArgb(0xCB, 0xD5, 0xE1);

    // Tipografia (Segoe UI = system-ui no Windows)
    public static Font EyebrowFont => new("Segoe UI", 7.5f, FontStyle.Bold);
    public static Font TitleFont => new("Segoe UI", 14f, FontStyle.Bold);
    public static Font SectionTitleFont => new("Segoe UI", 9.5f, FontStyle.Bold);
    public static Font BodyFont => new("Segoe UI", 9.25f, FontStyle.Regular);
    public static Font BodyBoldFont => new("Segoe UI", 9.25f, FontStyle.Bold);
    public static Font MutedFont => new("Segoe UI", 8.5f, FontStyle.Regular);
    public static Font BadgeFont => new("Segoe UI", 8.25f, FontStyle.Bold);
    public static Font MetricValueFont => new("Segoe UI", 11.5f, FontStyle.Bold);
    public static Font MonoCodeFont => new("Consolas", 18f, FontStyle.Bold);

    public static void ApplyFormDefaults(Form form)
    {
        form.AutoScaleMode = AutoScaleMode.Dpi;
        form.BackColor = Page;
        form.ForeColor = Ink;
        form.Font = BodyFont;
        form.FormBorderStyle = FormBorderStyle.FixedDialog;
        form.StartPosition = FormStartPosition.CenterScreen;
        form.MaximizeBox = false;
        form.MinimizeBox = false;
    }

    public static Color ResolveParentBackColor(Control control)
    {
        for (Control? p = control.Parent; p != null; p = p.Parent)
        {
            if (p is CardPanel card && card.FillColor.A == 255)
                return card.FillColor;
            if (p.BackColor.A == 255 && p.BackColor != Color.Transparent)
                return p.BackColor;
        }
        return Page;
    }

    public static GraphicsPath CreateRoundedPath(Rectangle rect, int radius)
    {
        int diameter = Math.Max(2, radius * 2);
        Rectangle arc = new(rect.Location, new Size(diameter, diameter));
        GraphicsPath path = new();

        path.AddArc(arc, 180, 90);
        arc.X = rect.Right - diameter;
        path.AddArc(arc, 270, 90);
        arc.Y = rect.Bottom - diameter;
        path.AddArc(arc, 0, 90);
        arc.X = rect.Left;
        path.AddArc(arc, 90, 90);
        path.CloseFigure();

        return path;
    }
}

/// <summary>
/// Card arredondado com borda 1px (--line) e fundo branco, equivalente à classe `.card`.
/// </summary>
public class CardPanel : Panel
{
    public int CornerRadius { get; set; } = 12;
    public Color FillColor { get; set; } = DashboardTheme.Surface;
    public Color BorderColor { get; set; } = DashboardTheme.Line;

    public CardPanel()
    {
        SetStyle(
            ControlStyles.AllPaintingInWmPaint
            | ControlStyles.UserPaint
            | ControlStyles.OptimizedDoubleBuffer
            | ControlStyles.ResizeRedraw,
            true
        );
        BackColor = Color.Transparent;
    }

    protected override void OnPaintBackground(PaintEventArgs e)
    {
        // Desenhado integralmente em OnPaint para evitar artefatos nas quinas.
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        e.Graphics.Clear(DashboardTheme.ResolveParentBackColor(this));
        e.Graphics.SmoothingMode = SmoothingMode.AntiAlias;
        Rectangle rect = new(0, 0, Width - 1, Height - 1);

        using GraphicsPath path = DashboardTheme.CreateRoundedPath(rect, CornerRadius);
        using SolidBrush fill = new(FillColor);
        using Pen border = new(BorderColor, 1f);

        e.Graphics.FillPath(fill, path);
        e.Graphics.DrawPath(border, path);
    }
}

public enum BadgeTone
{
    Neutral,
    Brand,
    Success,
    Warning,
    Danger,
}

/// <summary>
/// Pill de status com indicador circular (.status-dot), alinhado ao ActivityStatusBadge.
/// </summary>
public class StatusBadge : Control
{
    private BadgeTone _tone = BadgeTone.Neutral;

    public BadgeTone Tone
    {
        get => _tone;
        set
        {
            if (_tone == value) return;
            _tone = value;
            Invalidate();
        }
    }

    public StatusBadge()
    {
        SetStyle(
            ControlStyles.AllPaintingInWmPaint
            | ControlStyles.UserPaint
            | ControlStyles.OptimizedDoubleBuffer
            | ControlStyles.ResizeRedraw
            | ControlStyles.SupportsTransparentBackColor,
            true
        );
        BackColor = Color.Transparent;
        Font = DashboardTheme.BadgeFont;
        Height = 26;
    }

    [AllowNull]
    public override string Text
    {
        get => base.Text;
        set
        {
            string normalized = value ?? string.Empty;
            if (base.Text == normalized) return;
            base.Text = normalized;
            Invalidate();
        }
    }

    protected override void OnPaintBackground(PaintEventArgs pevent)
    {
        // Desenhado integralmente em OnPaint para evitar fundo cinza/preto fora do raio.
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        e.Graphics.Clear(DashboardTheme.ResolveParentBackColor(this));
        e.Graphics.SmoothingMode = SmoothingMode.AntiAlias;
        e.Graphics.TextRenderingHint = System.Drawing.Text.TextRenderingHint.ClearTypeGridFit;

        (Color bg, Color border, Color fg) = _tone switch
        {
            BadgeTone.Brand => (DashboardTheme.BrandTint, DashboardTheme.BrandBorder, DashboardTheme.Brand),
            BadgeTone.Success => (DashboardTheme.SuccessBg, DashboardTheme.SuccessBorder, DashboardTheme.SuccessText),
            BadgeTone.Warning => (DashboardTheme.WarningBg, DashboardTheme.WarningBorder, DashboardTheme.WarningText),
            BadgeTone.Danger => (DashboardTheme.DangerBg, DashboardTheme.DangerBorder, DashboardTheme.DangerText),
            _ => (DashboardTheme.NeutralBg, DashboardTheme.NeutralBorder, DashboardTheme.NeutralText),
        };

        Rectangle rect = new(0, 0, Width - 1, Height - 1);
        int radius = Height / 2;

        using GraphicsPath path = DashboardTheme.CreateRoundedPath(rect, radius);
        using SolidBrush fill = new(bg);
        using Pen pen = new(border, 1f);
        using SolidBrush dotBrush = new(fg);

        e.Graphics.FillPath(fill, path);
        e.Graphics.DrawPath(pen, path);

        int dotSize = 7;
        int dotY = (Height - dotSize) / 2;
        e.Graphics.FillEllipse(dotBrush, 10, dotY, dotSize, dotSize);

        Rectangle textRect = new(22, 0, Math.Max(0, Width - 30), Height);
        TextRenderer.DrawText(
            e.Graphics,
            Text,
            Font,
            textRect,
            fg,
            TextFormatFlags.VerticalCenter | TextFormatFlags.Left | TextFormatFlags.EndEllipsis
        );
    }
}

/// <summary>
/// Botão arredondado equivalente a `.primary-button` e `.secondary-button` do Dashboard.
/// </summary>
public class RoundedButton : Button
{
    private bool _hovered;

    public bool IsPrimary { get; set; } = true;
    public int CornerRadius { get; set; } = 8;

    public RoundedButton()
    {
        FlatStyle = FlatStyle.Flat;
        FlatAppearance.BorderSize = 0;
        Cursor = Cursors.Hand;
        Font = DashboardTheme.BodyBoldFont;
        Height = 36;
        SetStyle(
            ControlStyles.AllPaintingInWmPaint
            | ControlStyles.UserPaint
            | ControlStyles.OptimizedDoubleBuffer
            | ControlStyles.ResizeRedraw,
            true
        );
    }

    protected override void OnMouseEnter(EventArgs e)
    {
        _hovered = true;
        Invalidate();
        base.OnMouseEnter(e);
    }

    protected override void OnMouseLeave(EventArgs e)
    {
        _hovered = false;
        Invalidate();
        base.OnMouseLeave(e);
    }

    protected override void OnEnabledChanged(EventArgs e)
    {
        Cursor = Enabled ? Cursors.Hand : Cursors.Default;
        Invalidate();
        base.OnEnabledChanged(e);
    }

    protected override void OnPaintBackground(PaintEventArgs pevent)
    {
        // Desenhado integralmente em OnPaint para evitar fundo cinza/preto fora do raio.
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        e.Graphics.Clear(DashboardTheme.ResolveParentBackColor(this));
        e.Graphics.SmoothingMode = SmoothingMode.AntiAlias;
        e.Graphics.TextRenderingHint = System.Drawing.Text.TextRenderingHint.ClearTypeGridFit;

        Color bg;
        Color fg;
        Color border;

        if (IsPrimary)
        {
            bg = !Enabled
                ? DashboardTheme.BrandDisabled
                : (_hovered ? DashboardTheme.BrandHover : DashboardTheme.Brand);
            fg = Color.White;
            border = bg;
        }
        else
        {
            bg = !Enabled
                ? DashboardTheme.Page
                : (_hovered ? DashboardTheme.SurfaceHover : DashboardTheme.Surface);
            fg = !Enabled ? DashboardTheme.Muted : DashboardTheme.NeutralText;
            border = DashboardTheme.Line;
        }

        Rectangle rect = new(0, 0, Width - 1, Height - 1);
        using GraphicsPath path = DashboardTheme.CreateRoundedPath(rect, CornerRadius);
        using SolidBrush fill = new(bg);
        using Pen pen = new(border, 1f);

        e.Graphics.FillPath(fill, path);
        e.Graphics.DrawPath(pen, path);

        TextRenderer.DrawText(
            e.Graphics,
            Text,
            Font,
            rect,
            fg,
            TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.EndEllipsis
        );
    }
}

/// <summary>
/// Renderer limpo para o ContextMenuStrip da System Tray seguindo a paleta do Dashboard.
/// </summary>
public class DashboardMenuRenderer : ToolStripProfessionalRenderer
{
    public DashboardMenuRenderer() : base(new DashboardMenuColorTable()) { }

    protected override void OnRenderMenuItemBackground(ToolStripItemRenderEventArgs e)
    {
        if (!e.Item.Selected || !e.Item.Enabled)
        {
            base.OnRenderMenuItemBackground(e);
            return;
        }

        e.Graphics.SmoothingMode = SmoothingMode.AntiAlias;
        Rectangle rect = new(4, 2, e.Item.Width - 8, e.Item.Height - 4);
        using GraphicsPath path = DashboardTheme.CreateRoundedPath(rect, 6);
        using SolidBrush brush = new(DashboardTheme.BrandTint);
        e.Graphics.FillPath(brush, path);
    }

    protected override void OnRenderItemText(ToolStripItemTextRenderEventArgs e)
    {
        e.TextColor = !e.Item.Enabled
            ? DashboardTheme.Muted
            : (e.Item.Selected ? DashboardTheme.Brand : DashboardTheme.Ink);
        base.OnRenderItemText(e);
    }
}

internal sealed class DashboardMenuColorTable : ProfessionalColorTable
{
    public override Color ToolStripDropDownBackground => DashboardTheme.Surface;
    public override Color ImageMarginGradientBegin => DashboardTheme.Surface;
    public override Color ImageMarginGradientMiddle => DashboardTheme.Surface;
    public override Color ImageMarginGradientEnd => DashboardTheme.Surface;
    public override Color MenuBorder => DashboardTheme.Line;
    public override Color MenuItemBorder => Color.Transparent;
    public override Color SeparatorDark => DashboardTheme.Line;
    public override Color SeparatorLight => DashboardTheme.Surface;
}
