import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;
const JWT_SECRET = process.env['JWT_SECRET'] || 'smartedge-secret-key-123';
const DATA_FILE = path.join(__dirname, 'user_data.json');

// Initialize data file if it doesn't exist
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify({ users: [] }));
}

app.use(express.json());
app.use(cookieParser());
app.use(cors({
  origin: true,
  credentials: true
}));

// Helper to read/write data
const getData = () => JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
const saveData = (data: any) => fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));

// Middleware to protect routes
const authenticate = (req: any, res: any, next: any) => {
  const token = req.cookies.token;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// Auth Routes
app.post('/api/auth/signup', (req, res) => {
  const { email, password, name } = req.body;
  const data = getData();
  if (data.users.find((u: any) => u.email === email)) {
    return res.status(400).json({ error: 'User already exists' });
  }
  const newUser = { 
    id: Date.now().toString(), 
    email, 
    password, 
    name,
    xp: 0,
    level: 1,
    unlockedAchievements: [],
    history: []
  };
  data.users.push(newUser);
  saveData(data);
  
  const token = jwt.sign({ id: newUser.id, email: newUser.email }, JWT_SECRET, { expiresIn: '7d' });
  res.cookie('token', token, { 
    httpOnly: true, 
    secure: true, 
    sameSite: 'none',
    maxAge: 7 * 24 * 60 * 60 * 1000 
  });
  res.json({ user: { id: newUser.id, email: newUser.email, name: newUser.name } });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const data = getData();
  const user = data.users.find((u: any) => u.email === email && u.password === password);
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  
  const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
  res.cookie('token', token, { 
    httpOnly: true, 
    secure: true, 
    sameSite: 'none',
    maxAge: 7 * 24 * 60 * 60 * 1000 
  });
  res.json({ user: { id: user.id, email: user.email, name: user.name } });
});

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('token', { sameSite: 'none', secure: true });
  res.json({ success: true });
});

app.get('/api/auth/me', authenticate, (req: any, res) => {
  const data = getData();
  const user = data.users.find((u: any) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user: { id: user.id, email: user.email, name: user.name } });
});

// OAuth Mock (Google/Apple)
app.get('/api/auth/google/url', (req, res) => {
  // In a real app, this would be a real Google OAuth URL
  // For this environment, we'll simulate the flow
  const appUrl = process.env['APP_URL'] || 'http://localhost:3000';
  const redirectUri = `${appUrl}/auth/callback`;
  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=MOCK_CLIENT_ID&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=email%20profile`;
  res.json({ url: authUrl });
});

// Callback handler for OAuth
app.get(['/auth/callback', '/auth/callback/'], (req, res) => {
  // Simulate successful OAuth exchange
  const email = 'google_user@example.com';
  const name = 'Google User';
  const data = getData();
  let user = data.users.find((u: any) => u.email === email);
  if (!user) {
    user = { 
      id: 'g_' + Date.now().toString(), 
      email, 
      name,
      xp: 0,
      level: 1,
      unlockedAchievements: [],
      history: []
    };
    data.users.push(user);
    saveData(data);
  }
  
  const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
  res.cookie('token', token, { 
    httpOnly: true, 
    secure: true, 
    sameSite: 'none',
    maxAge: 7 * 24 * 60 * 60 * 1000 
  });

  res.send(`
    <html>
      <body>
        <script>
          if (window.opener) {
            window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS' }, '*');
            window.close();
          } else {
            window.location.href = '/';
          }
        </script>
        <p>Authentication successful. This window should close automatically.</p>
      </body>
    </html>
  `);
});

// User Data Routes
app.get('/api/user/data', authenticate, (req: any, res) => {
  const data = getData();
  const user = data.users.find((u: any) => u.id === req.user.id);
  res.json({ 
    xp: user.xp || 0, 
    level: user.level || 1, 
    unlockedAchievements: user.unlockedAchievements || [],
    history: user.history || []
  });
});

app.post('/api/user/data', authenticate, (req: any, res) => {
  const { xp, level, unlockedAchievements, history } = req.body;
  const data = getData();
  const userIndex = data.users.findIndex((u: any) => u.id === req.user.id);
  if (userIndex !== -1) {
    data.users[userIndex] = { 
      ...data.users[userIndex], 
      xp: xp ?? data.users[userIndex].xp,
      level: level ?? data.users[userIndex].level,
      unlockedAchievements: unlockedAchievements ?? data.users[userIndex].unlockedAchievements,
      history: history ?? data.users[userIndex].history
    };
    saveData(data);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'User not found' });
  }
});

// Serve static files from Angular build
app.use(express.static(path.join(__dirname, 'dist/smartedge-ai---global-learning-platform/browser')));

// Fallback to index.html for SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist/smartedge-ai---global-learning-platform/browser/index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});
