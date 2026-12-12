using System.Drawing.Drawing2D;
using System.Globalization;
using System.Text.RegularExpressions;
using Microsoft.Win32;
using TimeTracker.Agent.Config;
using TimeTracker.Agent.Dtos;
using TimeTracker.Agent.Services;

namespace TimeTracker.Agent.UI;

// Ícone na System Tray
public class TrayApplicationContext : ApplicationContext
{
    private readonly AgentOrchestrator _orchestrator;
    private readonly NotifyIcon _trayIcon;
    private readonly ToolStripMenuItem _pauseResumeItem;
    private readonly ToolStripMenuItem _associateItem;
    private readonly ToolStripMenuItem _tasksItem;
    private readonly System.Windows.Forms.Timer _tasksTimer;
    private StatusForm? _statusForm;
    private AssociationForm? _associationForm;
    private ServerConfigForm? _serverConfigForm;

    private const int MaxTaskMenuTextLength = 60;

    private static readonly string NoticeAckPath = Path.Combine(
        Environment.GetFolderPath(
            Environment.SpecialFolder.LocalApplicationData
        ),
        "TimeTrackerAgent", "notice_ack.flag"
    );

    public TrayApplicationContext(AgentOrchestrator orchestrator)
    {
        _orchestrator = orchestrator;
        _orchestrator.OnlineStatusChanged += OnOnlineStatusChanged;
        _orchestrator.ActiveTaskChanged += _ => RebuildTasksMenu();
        _orchestrator.ActiveTaskUnassigned += OnActiveTaskUnassigned;

        ContextMenuStrip menu = new()
        {
            Renderer = new DashboardMenuRenderer(),
            Font = DashboardTheme.BodyFont,
            ShowImageMargin = false,
            Padding = new Padding(4),
        };
        ToolStripMenuItem statusItem = new(
            "Status", null, (_, _) => ShowStatus()
        );
        _pauseResumeItem = new ToolStripMenuItem(
            "Pausar monitoramento", null, (_, _) => TogglePause()
        );
        _associateItem = new ToolStripMenuItem(
            "Associar ao gestor...", null, (_, _) => ShowAssociation()
        );
        ToolStripMenuItem serverItem = new(
            "Configurar servidor...", null, (_, _) => ShowServerConfig()
        );
        _tasksItem = new ToolStripMenuItem("Tasks") { Visible = false };
        ToolStripMenuItem exitItem = new(
            "Sair", null, (_, _) => ExitApplication()
        );

        menu.Items.Add(statusItem);
        menu.Items.Add(_tasksItem);
        menu.Items.Add(_associateItem);
        menu.Items.Add(serverItem);
        menu.Items.Add(_pauseResumeItem);
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add(exitItem);

        _trayIcon = new()
        {
            Icon = LoadTrayIcon(),
            Text = "Time Tracker Agent",
            ContextMenuStrip = menu,
            Visible = true
        };
        _trayIcon.DoubleClick += (_, _) => ShowStatus();
        SystemEvents.UserPreferenceChanged += OnUserPreferenceChanged;

        // Atualiza a lista sempre que o menu é aberto e periodicamente
        menu.Opening += async (_, _) => await RefreshTasksAsync();

        _tasksTimer = new System.Windows.Forms.Timer
        {
            Interval = Math.Max(
                5000, AppConfig.Instance.Agent.TasksPollingIntervalMs
            )
        };
        _tasksTimer.Tick += async (_, _) => await RefreshTasksAsync();

        RebuildTasksMenu();

        ShowFirstRunNoticeIfNeeded();

        // Sem associação não há monitoramento
        // Abre o formulário já na inicialização
        if (!_orchestrator.IsAssociated)
            ShowAssociation();
        else
            ApplyAssociationState();

        if (!_orchestrator.IsAssociated)
            _trayIcon.ShowBalloonTip(
                5000, "Time Tracker",
                "Este computador ainda não está associado. " +
                "Use \"Associar ao gestor...\" no menu da bandeja " +
                "para iniciar o monitoramento.",
                ToolTipIcon.Warning
            );
    }

    private void OnUserPreferenceChanged(
        object sender, UserPreferenceChangedEventArgs e
    )
    {
        try
        {
            _trayIcon.Icon = LoadTrayIcon();
        }
        catch
        {
            // Ignora falha ao atualizar ícone em mudança de tema
        }
    }

    private static bool IsSystemLightTheme()
    {
        try
        {
            using RegistryKey? key = Registry.CurrentUser.OpenSubKey(
                @"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize"
            );
            object? val = key?.GetValue("SystemUsesLightTheme");
            if (val is int intVal)
                return intVal != 0;
        }
        catch
        {
            // Assume tema escuro como padrão na barra de tarefas
        }

        return false;
    }

    private static Icon LoadTrayIcon()
    {
        try
        {
            string svgPath = Path.Combine(
                AppContext.BaseDirectory, "icon.svg"
            );

            if (File.Exists(svgPath))
            {
                string svgContent = File.ReadAllText(svgPath);
                return RenderSvgIcon(svgContent);
            }

            string pngPath = Path.Combine(
                AppContext.BaseDirectory, "icon.png"
            );

            if (File.Exists(pngPath))
            {
                using Bitmap bmp = new(pngPath);
                return Icon.FromHandle(bmp.GetHicon());
            }
        }
        catch
        {
            // Fallback para ícone padrão do sistema caso ocorra falha ao ler o ícone
        }

        return SystemIcons.Application;
    }

    private static Icon RenderSvgIcon(string svgContent)
    {
        const int size = 64;
        const float scale = size / 100f;

        Color strokeColor = IsSystemLightTheme()
            ? Color.FromArgb(255, 17, 24, 39)
            : Color.White;

        float strokeWidth = 9f;
        Match swMatch = Regex.Match(svgContent, @"stroke-width=""([\d.]+)""");
        if (swMatch.Success &&
            float.TryParse(
                swMatch.Groups[1].Value,
                NumberStyles.Float,
                CultureInfo.InvariantCulture,
                out float parsedSw
            ))
        {
            strokeWidth = parsedSw;
        }

        using Bitmap bmp = new(size, size);
        using Graphics g = Graphics.FromImage(bmp);
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.PixelOffsetMode = PixelOffsetMode.HighQuality;
        g.Clear(Color.Transparent);

        using Pen pen = new(strokeColor, strokeWidth * scale)
        {
            StartCap = LineCap.Round,
            EndCap = LineCap.Round,
            LineJoin = LineJoin.Round
        };

        // Arco principal do relógio: <path d="M 44 76 A 34 34 0 1 1 76 44" />
        g.DrawArc(
            pen,
            8f * scale,
            8f * scale,
            68f * scale,
            68f * scale,
            86.63f,
            276.74f
        );

        // Ponteiros do relógio: <path d="M 42 22 V 42 H 56" />
        using (GraphicsPath hands = new())
        {
            hands.AddLines(
                [
                    new PointF(42f * scale, 22f * scale),
                    new PointF(42f * scale, 42f * scale),
                    new PointF(56f * scale, 42f * scale)
                ]
            );
            g.DrawPath(pen, hands);
        }

        // Lupa (círculo): <circle cx="68" cy="68" r="15" />
        g.DrawEllipse(
            pen,
            (68f - 15f) * scale,
            (68f - 15f) * scale,
            30f * scale,
            30f * scale
        );

        // Cabo da lupa: <line x1="79" y1="79" x2="94" y2="94" />
        g.DrawLine(
            pen,
            79f * scale,
            79f * scale,
            94f * scale,
            94f * scale
        );

        return Icon.FromHandle(bmp.GetHicon());
    }

    private void ShowAssociation()
    {
        if (_associationForm is { IsDisposed: false })
        {
            _associationForm.BringToFront();
            _associationForm.Activate();
            return;
        }

        using AssociationForm form = new(_orchestrator)
        {
            Icon = _trayIcon.Icon
        };
        _associationForm = form;
        try
        {
            form.ShowDialog();
        }
        finally
        {
            _associationForm = null;
        }
        ApplyAssociationState();
    }

    private void ShowServerConfig()
    {
        if (_serverConfigForm is { IsDisposed: false })
        {
            _serverConfigForm.BringToFront();
            _serverConfigForm.Activate();
            return;
        }

        using ServerConfigForm form = new(_orchestrator)
        {
            Icon = _trayIcon.Icon
        };
        _serverConfigForm = form;
        try
        {
            if (form.ShowDialog() == DialogResult.OK && form.Saved)
            {
                _trayIcon.ShowBalloonTip(
                    3000, "Time Tracker",
                    $"Servidor atualizado para {_orchestrator.ServerBaseUrl}",
                    ToolTipIcon.Info
                );
            }
        }
        finally
        {
            _serverConfigForm = null;
        }
    }

    // Atualiza o menu e libera o monitoramento quando o agente está associado
    private void ApplyAssociationState()
    {
        bool associated = _orchestrator.IsAssociated;
        _associateItem.Visible = true;
        _associateItem.Text = associated
            ? "Alterar código do gestor..."
            : "Associar ao gestor...";
        _pauseResumeItem.Visible = associated;
        _tasksItem.Visible = associated;

        if (!associated) return;

        _orchestrator.Start(); // idempotente
        _tasksTimer.Start();   // idempotente
        _ = RefreshTasksAsync();
        _trayIcon.ShowBalloonTip(
            3000, "Time Tracker",
            "Agente associado e monitorando.",
            ToolTipIcon.Info
        );
    }

    // ---- Tasks ----

    private async Task RefreshTasksAsync()
    {
        if (!_orchestrator.IsAssociated) return;

        // não lança: falhas ficam em _orchestrator.TasksLoadError
        await _orchestrator.RefreshTasksAsync();

        RebuildTasksMenu();
    }

    // Reconstrói o submenu "Tasks" a partir do estado do orquestrador
    private void RebuildTasksMenu()
    {
        _tasksItem.DropDownItems.Clear();

        TaskDto? active = _orchestrator.ActiveTask;

        foreach (TaskDto task in _orchestrator.AvailableTasks)
        {
            TaskDto captured = task;
            ToolStripMenuItem item = new(
                TaskMenuText(task.Title), null,
                (_, _) => OnTaskClicked(captured)
            )
            {
                Checked = active is not null && active.Id == task.Id,
                ToolTipText = (
                    string.IsNullOrWhiteSpace(task.Description) ?
                        task.Title
                        : $"{task.Title}\n{task.Description}"
                )
            };

            _tasksItem.DropDownItems.Add(item);
        }

        if (_orchestrator.AvailableTasks.Count == 0)
        {
            string placeholder = (
                _orchestrator.TasksLoadError
                ?? (
                    _orchestrator.TasksLoaded ?
                        "Nenhuma task atribuída"
                        : "Carregando tasks..."
                )
            );

            _tasksItem.DropDownItems.Add(
                new ToolStripMenuItem(placeholder) { Enabled = false }
            );
        }
        else if (_orchestrator.TasksLoadError is { } error)
        {
            // mantém a última lista conhecida, avisando que pode estar velha
            _tasksItem.DropDownItems.Add(new ToolStripSeparator());
            _tasksItem.DropDownItems.Add(
                new ToolStripMenuItem(
                    $"{error} (lista pode estar desatualizada)"
                )
                {
                    Enabled = false
                }
            );
        }

        _tasksItem.DropDownItems.Add(new ToolStripSeparator());
        _tasksItem.DropDownItems.Add(
            new ToolStripMenuItem(
                "Encerrar task atual", null, (_, _) => OnEndTaskClicked()
            )
            {
                Enabled = active is not null
            }
        );
    }

    private void OnTaskClicked(TaskDto task)
    {
        TaskDto? previous = _orchestrator.ActiveTask;

        if (previous is not null && previous.Id == task.Id) return;

        if (!_orchestrator.SelectTask(task))
        {
            _trayIcon.ShowBalloonTip(
                3000, "Time Tracker",
                "Esta task não está mais disponível para você.",
                ToolTipIcon.Warning
            );
            _ = RefreshTasksAsync();

            return;
        }

        _trayIcon.ShowBalloonTip(
            3000, "Time Tracker",
            previous is null ?
                $"Task iniciada: {task.Title}"
                : $"Task alterada para: {task.Title}",
            ToolTipIcon.Info
        );
    }

    private void OnEndTaskClicked()
    {
        TaskDto? ended = _orchestrator.ActiveTask;

        if (ended is null) return;

        _orchestrator.EndTask();

        _trayIcon.ShowBalloonTip(
            3000, "Time Tracker",
            $"Task encerrada: {ended.Title}. Aguardando task.",
            ToolTipIcon.Info
        );
    }

    private void OnActiveTaskUnassigned(TaskDto task)
    {
        _trayIcon.ShowBalloonTip(
            5000, "Time Tracker",
            $"A task \"{task.Title}\" não está mais atribuída a você. " +
            "Aguardando task.",
            ToolTipIcon.Warning
        );
    }

    // Uma linha, truncada e com "&" escapado (senão vira atalho de teclado)
    private static string TaskMenuText(string title)
    {
        string text = title.Replace('\r', ' ').Replace('\n', ' ').Trim();

        if (text.Length > MaxTaskMenuTextLength)
            text = text[..(MaxTaskMenuTextLength - 1)] + "…";

        return text.Replace("&", "&&");
    }

    private static void ShowFirstRunNoticeIfNeeded()
    {
        try
        {
            if (File.Exists(NoticeAckPath)) return;

            using FirstRunNoticeForm notice = new();

            notice.ShowDialog();

            Directory.CreateDirectory(Path.GetDirectoryName(NoticeAckPath)!);
            File.WriteAllText(NoticeAckPath, DateTime.UtcNow.ToString("O"));
        }
        catch
        {
            // Falha ao gravar o marcador não deve impedir o agente de iniciar;
            // na pior hipótese, o aviso reaparece na próxima execução.
        }
    }

    private void ShowStatus()
    {
        if (_statusForm is { IsDisposed: false })
        {
            if (_statusForm.WindowState == FormWindowState.Minimized)
                _statusForm.WindowState = FormWindowState.Normal;
            _statusForm.BringToFront();
            _statusForm.Activate();
            return;
        }

        _statusForm = new StatusForm(_orchestrator, ShowServerConfig, ShowAssociation)
        {
            Icon = _trayIcon.Icon
        };
        _statusForm.FormClosed += (_, _) => _statusForm = null;
        _statusForm.Show();
    }

    private void TogglePause()
    {
        if (_orchestrator.Capture.IsPaused)
        {
            _orchestrator.Capture.Resume();

            _pauseResumeItem.Text = "Pausar monitoramento";

            _trayIcon.ShowBalloonTip(
                2000, "Time Tracker",
                "Monitoramento retomado.", ToolTipIcon.Info
            );
        }
        else
        {
            _orchestrator.Capture.Pause();

            _pauseResumeItem.Text = "Retomar monitoramento";

            _trayIcon.ShowBalloonTip(
                2000, "Time Tracker",
                "Monitoramento pausado.", ToolTipIcon.Warning
            );
        }
    }

    private void OnOnlineStatusChanged(bool isOnline)
    {
        _trayIcon.Text = (
            isOnline ?
            "Time Tracker Agent - conectado"
            : "Time Tracker Agent - falha de conexão"
        );

        if (!isOnline)
            _trayIcon.ShowBalloonTip(
                4000, "Time Tracker",
                "Falha ao enviar dados ao servidor. " +
                "Os registros continuam sendo salvos localmente.",
                ToolTipIcon.Warning
            );
    }

    private void ExitApplication()
    {
        SystemEvents.UserPreferenceChanged -= OnUserPreferenceChanged;

        _tasksTimer.Stop();
        _tasksTimer.Dispose();

        _orchestrator.Dispose();

        _trayIcon.Visible = false;

        Application.Exit();
    }
}
