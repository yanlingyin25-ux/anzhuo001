const express = require('express');
const path = require('path');
const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let todos = [];
let folders = [{ id: 0, name: '默认', createdAt: new Date().toISOString() }];
let nextId = 1;
let nextFolderId = 1;

// ========== iCal 生成工具 ==========
function escapeIcal(str) {
  if (!str) return '';
  return str
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '');
}

function formatIcalDate(date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z/, 'Z');
}

function generateIcal() {
  const now = formatIcalDate(new Date());
  const events = todos
    .filter(t => t.dueDate && !t.completed)
    .map(t => {
      const due = new Date(t.dueDate + 'T09:00:00Z');
      const uid = `todo-${t.id}@todo-app.local`;
      const folderName = folders.find(f => f.id === t.folderId)?.name || '默认';
      return [
        'BEGIN:VEVENT',
        `UID:${uid}`,
        `DTSTAMP:${now}`,
        `DTSTART:${formatIcalDate(due)}`,
        `DTEND:${formatIcalDate(new Date(due.getTime() + 3600000))}`,
        `SUMMARY:${escapeIcal(t.text)}`,
        `DESCRIPTION:${escapeIcal(`来自「${folderName}」文件夹的待办事项`)}`,
        'STATUS:CONFIRMED',
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        'DESCRIPTION:Reminder',
        'TRIGGER:-PT15M',
        'END:VALARM',
        'END:VEVENT'
      ].join('\r\n');
    }).join('\r\n');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Todo App//CN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:待办事项提醒',
    'X-WR-TIMEZONE:Asia/Shanghai',
    'X-WR-CALDESC:来自待办应用的提醒事项',
    events,
    'END:VCALENDAR'
  ].join('\r\n');
}

// ========== 日历订阅 ==========
app.get('/api/calendar.ics', (req, res) => {
  const ical = generateIcal();
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', 'inline; filename="todos.ics"');
  res.send(ical);
});

app.get('/api/calendar/webcal', (req, res) => {
  const protocol = req.headers['x-forwarded-proto'] || req.protocol;
  const host = req.headers.host;
  const url = `${protocol}://${host}/api/calendar.ics`;
  res.json({ url, webcalUrl: `webcal://${host}/api/calendar.ics` });
});

// ========== 文件夹 API ==========
app.get('/api/folders', (req, res) => {
  res.json(folders);
});

app.post('/api/folders', (req, res) => {
  const { name } = req.body;
  if (!name || name.trim() === '') {
    return res.status(400).json({ error: '文件夹名称不能为空' });
  }
  const folder = {
    id: nextFolderId++,
    name: name.trim(),
    createdAt: new Date().toISOString()
  };
  folders.push(folder);
  res.status(201).json(folder);
});

app.put('/api/folders/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const folder = folders.find(f => f.id === id);
  if (!folder) {
    return res.status(404).json({ error: '文件夹不存在' });
  }
  const { name } = req.body;
  if (!name || name.trim() === '') {
    return res.status(400).json({ error: '文件夹名称不能为空' });
  }
  folder.name = name.trim();
  res.json(folder);
});

app.delete('/api/folders/:id', (req, res) => {
  const id = parseInt(req.params.id);
  if (id === 0) {
    return res.status(400).json({ error: '默认文件夹不能删除' });
  }
  const index = folders.findIndex(f => f.id === id);
  if (index === -1) {
    return res.status(404).json({ error: '文件夹不存在' });
  }
  folders.splice(index, 1);
  todos.forEach(t => {
    if (t.folderId === id) {
      t.folderId = 0;
    }
  });
  res.status(204).send();
});

// ========== 待办 API ==========
app.get('/api/todos', (req, res) => {
  const { folderId } = req.query;
  if (folderId !== undefined) {
    const fid = parseInt(folderId);
    res.json(todos.filter(t => t.folderId === fid));
  } else {
    res.json(todos);
  }
});

app.post('/api/todos', (req, res) => {
  const { text, folderId, dueDate } = req.body;
  if (!text || text.trim() === '') {
    return res.status(400).json({ error: '待办内容不能为空' });
  }
  const fid = folderId !== undefined ? parseInt(folderId) : 0;
  if (fid !== 0 && !folders.find(f => f.id === fid)) {
    return res.status(400).json({ error: '文件夹不存在' });
  }
  const todo = {
    id: nextId++,
    text: text.trim(),
    completed: false,
    folderId: fid,
    dueDate: dueDate || null,
    createdAt: new Date().toISOString()
  };
  todos.push(todo);
  res.status(201).json(todo);
});

app.put('/api/todos/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const todo = todos.find(t => t.id === id);
  if (!todo) {
    return res.status(404).json({ error: '待办事项不存在' });
  }
  const { text, completed, folderId, dueDate } = req.body;
  if (text !== undefined) todo.text = text.trim();
  if (completed !== undefined) todo.completed = completed;
  if (folderId !== undefined) {
    const fid = parseInt(folderId);
    if (fid !== 0 && !folders.find(f => f.id === fid)) {
      return res.status(400).json({ error: '文件夹不存在' });
    }
    todo.folderId = fid;
  }
  if (dueDate !== undefined) todo.dueDate = dueDate || null;
  res.json(todo);
});

app.delete('/api/todos/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const index = todos.findIndex(t => t.id === id);
  if (index === -1) {
    return res.status(404).json({ error: '待办事项不存在' });
  }
  todos.splice(index, 1);
  res.status(204).send();
});

app.delete('/api/todos/completed', (req, res) => {
  const { folderId } = req.query;
  if (folderId !== undefined) {
    const fid = parseInt(folderId);
    todos = todos.filter(t => !(t.folderId === fid && t.completed));
  } else {
    todos = todos.filter(t => !t.completed);
  }
  res.status(204).send();
});

app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});
