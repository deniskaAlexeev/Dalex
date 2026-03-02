require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');

const { initializeDatabase } = require('./db/database');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const friendRoutes = require('./routes/friends');
const conversationRoutes = require('./routes/conversations');
const setupSocket = require('./socket');

const app = express();
const server = http.createServer(app);

// Initialize DB
initializeDatabase();

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Socket.IO
const io = new Server(server, {
  cors: {
    origin: CLIENT_URL,
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Middleware
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));

app.use(cors({
  origin: CLIENT_URL,
  credentials: true
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// General rate limit
const generalLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 200,
  message: { error: 'Too many requests' }
});
app.use('/api/', generalLimiter);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/friends', friendRoutes);
app.use('/api/conversations', conversationRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', name: 'ДАЛЕКС', developer: 'Денис Алексеев', time: Date.now() });
});

// Setup Socket
setupSocket(io);

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
  const clientBuild = path.join(__dirname, '../client/dist');
  app.use(express.static(clientBuild));
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientBuild, 'index.html'));
  });
}

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`
  ██████╗  █████╗ ██╗     ███████╗██╗  ██╗
  ██╔══██╗██╔══██╗██║     ██╔════╝██║ ██╔╝
  ██║  ██║███████║██║     █████╗  █████╔╝ 
  ██║  ██║██╔══██║██║     ██╔══╝  ██╔═██╗ 
  ██████╔╝██║  ██║███████╗███████╗██║  ██╗
  ╚═════╝ ╚═╝  ╚═╝╚══════╝╚══════╝╚═╝  ╚═╝
  
  🚀 ДАЛЕКС Server running on port ${PORT}
  👨‍💻 Developer: Денис Алексеев
  🌐 Accepting connections from: ${CLIENT_URL}
  `);
});

module.exports = { app, server };
