import { app, BrowserWindow, globalShortcut, nativeTheme, Notification, Tray, Menu, ipcMain } from 'electron';
import * as path from 'path';
import Database from 'better-sqlite3';

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let db: Database.Database | null = null;
let reminderInterval: NodeJS.Timeout | null = null;

type ColumnKey = 'urgent' | 'necessary' | 'todo';

interface Task {
  id: number;
  title: string;
  column: ColumnKey;
  priorityColor: string;
  estMinutes: number | null;
  dueAt: string | null;
  reminderAt: string | null;
  reminderEnabled: number;
  orderIndex: number;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  archived: number;
}

const GLOBAL_HOTKEY_DEFAULT = process.platform === 'darwin' ? 'Command+Space' : 'Control+Space';
const isDev = !app.isPackaged;

function getDatabasePath() {
  const userData = app.getPath('userData');
  return path.join(userData, 'tasks.sqlite');
}

function initDatabase() {
  const dbPath = getDatabasePath();
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      columnKey TEXT NOT NULL,
      priorityColor TEXT NOT NULL,
      estMinutes INTEGER,
      dueAt TEXT,
      reminderAt TEXT,
      reminderEnabled INTEGER DEFAULT 0,
      orderIndex INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      completedAt TEXT,
      archived INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_tasks_column_order ON tasks(columnKey, orderIndex);
    CREATE INDEX IF NOT EXISTS idx_tasks_reminder ON tasks(reminderEnabled, reminderAt);
  `);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 700,
    show: false,
    frame: false,
    transparent: true,
    vibrancy: 'sidebar',
    visualEffectState: 'active',
    alwaysOnTop: true,
    skipTaskbar: true,
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  const url = isDev
    ? 'http://localhost:5173'
    : `file://${path.join(__dirname, '../dist/index.html')}`;

  mainWindow.loadURL(url);

  mainWindow.on('blur', () => {
    if (mainWindow) {
      mainWindow.hide();
    }
  });
}

function toggleWindow() {
  if (!mainWindow) return;
  if (mainWindow.isVisible()) {
    mainWindow.hide();
  } else {
    mainWindow.center();
    mainWindow.show();
    mainWindow.focus();
  }
}

function registerGlobalShortcut() {
  globalShortcut.unregisterAll();
  globalShortcut.register(GLOBAL_HOTKEY_DEFAULT, () => {
    toggleWindow();
    mainWindow?.webContents.send('focus-search');
  });
}

function createTray() {
  tray = new Tray(process.platform === 'darwin'
    ? path.join(__dirname, 'iconTemplate.png')
    : path.join(__dirname, 'icon.png'));

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open',
      click: () => {
        if (!mainWindow) createWindow();
        mainWindow!.show();
      }
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        app.quit();
      }
    }
  ]);

  tray.setToolTip('Task Tracker');
  tray.setContextMenu(contextMenu);
  tray.on('click', () => {
    toggleWindow();
  });
}

function startReminderLoop() {
  if (!db) return;
  if (reminderInterval) clearInterval(reminderInterval);

  const stmt = db.prepare<Task>(`
    SELECT * FROM tasks
    WHERE reminderEnabled = 1
      AND reminderAt IS NOT NULL
      AND archived = 0
      AND (completedAt IS NULL)
      AND datetime(reminderAt) <= datetime('now')
  `);

  reminderInterval = setInterval(() => {
    const dueTasks = stmt.all();
    if (!dueTasks.length) return;

    const tx = db!.transaction((ids: number[]) => {
      const update = db!.prepare('UPDATE tasks SET reminderEnabled = 0 WHERE id = ?');
      ids.forEach(id => update.run(id));
    });

    const ids: number[] = [];
    for (const task of dueTasks) {
      ids.push(task.id);
      new Notification({
        title: 'Task Reminder',
        body: task.title
      }).show();
    }
    tx(ids);

    mainWindow?.webContents.send('tasks-updated');
  }, 30_000);
}

function registerIpcHandlers() {
  ipcMain.handle('tasks:list', () => {
    if (!db) return [];
    const stmt = db.prepare<Task>(`
      SELECT * FROM tasks
      WHERE archived = 0
      ORDER BY columnKey, orderIndex ASC
    `);
    return stmt.all();
  });

  ipcMain.handle('tasks:search', (_event, query: string) => {
    if (!db) return [];
    const like = `%${query}%`;
    const stmt = db.prepare<Task>(`
      SELECT * FROM tasks
      WHERE archived = 0
        AND title LIKE ?
      ORDER BY columnKey, orderIndex ASC
    `);
    return stmt.all(like);
  });

  ipcMain.handle('tasks:create', (_event, payload: Partial<Task>) => {
    if (!db) return null;
    const now = new Date().toISOString();

    const maxOrderStmt = db.prepare<{ maxOrder: number | null }>(
      'SELECT MAX(orderIndex) as maxOrder FROM tasks WHERE columnKey = ?'
    );
    const maxOrderRow = maxOrderStmt.get(payload.column ?? 'todo') as { maxOrder: number | null };
    const nextOrder = (maxOrderRow?.maxOrder ?? 0) + 1;

    const insert = db.prepare(`
      INSERT INTO tasks (title, columnKey, priorityColor, estMinutes, dueAt, reminderAt, reminderEnabled, orderIndex, createdAt, updatedAt, completedAt, archived)
      VALUES (@title, @columnKey, @priorityColor, @estMinutes, @dueAt, @reminderAt, @reminderEnabled, @orderIndex, @createdAt, @updatedAt, NULL, 0)
    `);

    const result = insert.run({
      title: payload.title ?? 'New Task',
      columnKey: payload.column ?? 'todo',
      priorityColor: payload.priorityColor ?? '#2563eb',
      estMinutes: payload.estMinutes ?? null,
      dueAt: payload.dueAt ?? null,
      reminderAt: payload.reminderAt ?? null,
      reminderEnabled: payload.reminderEnabled ?? 0,
      orderIndex: nextOrder,
      createdAt: now,
      updatedAt: now
    });

    mainWindow?.webContents.send('tasks-updated');
    return { id: result.lastInsertRowid };
  });

  ipcMain.handle('tasks:update', (_event, id: number, updates: Partial<Task>) => {
    if (!db) return;
    const now = new Date().toISOString();

    const current = db!.prepare<Task>('SELECT * FROM tasks WHERE id = ?').get(id);
    if (!current) return;

    const merged = { ...current, ...updates, updatedAt: now };

    const stmt = db!.prepare(`
      UPDATE tasks SET
        title = @title,
        columnKey = @columnKey,
        priorityColor = @priorityColor,
        estMinutes = @estMinutes,
        dueAt = @dueAt,
        reminderAt = @reminderAt,
        reminderEnabled = @reminderEnabled,
        orderIndex = @orderIndex,
        updatedAt = @updatedAt,
        completedAt = @completedAt,
        archived = @archived
      WHERE id = @id
    `);

    stmt.run({
      ...merged,
      id
    });

    mainWindow?.webContents.send('tasks-updated');
  });

  ipcMain.handle('tasks:reorder', (_event, items: { id: number; column: ColumnKey; orderIndex: number }[]) => {
    if (!db || !items.length) return;
    const tx = db.transaction(() => {
      const stmt = db!.prepare('UPDATE tasks SET columnKey = ?, orderIndex = ? WHERE id = ?');
      items.forEach(item => {
        stmt.run(item.column, item.orderIndex, item.id);
      });
    });
    tx();
    mainWindow?.webContents.send('tasks-updated');
  });

  ipcMain.handle('tasks:delete', (_event, id: number) => {
    if (!db) return;
    const stmt = db.prepare('DELETE FROM tasks WHERE id = ?');
    stmt.run(id);
    mainWindow?.webContents.send('tasks-updated');
  });

  ipcMain.handle('theme:get', () => {
    return nativeTheme.shouldUseDarkColors ? 'dark' : 'light';
  });

  ipcMain.on('app:toggle-window', () => {
    toggleWindow();
  });
}

app.on('ready', () => {
  initDatabase();
  createWindow();
  createTray();
  registerGlobalShortcut();
  registerIpcHandlers();
  startReminderLoop();
});

app.on('window-all-closed', () => {
  // keep app + tray running even when all windows are closed
});

app.on('before-quit', () => {
  globalShortcut.unregisterAll();
  if (reminderInterval) clearInterval(reminderInterval);
  db?.close();
});

