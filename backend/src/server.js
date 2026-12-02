const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');
const { WebSocketServer } = require('ws');

// Import seed data
const servicesData = require('./data/services.json');
const regionsData = require('./data/regions.json');
const therapistsData = require('./data/therapists.json');
const ordersData = require('./data/orders.json');

// In-Memory Database Object (mimicking PostgreSQL + PostGIS)
const db = {
  services: servicesData,
  regions: regionsData,
  therapists: therapistsData,
  orders: ordersData
};

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// Initialize WebSocket Manager
const socketManager = require('./engine/socket');
socketManager.init(wss, db);

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static assets (Gojek driver sound effects & public files)
app.use('/sounds', express.static(path.join(__dirname, '../public/sounds')));
app.use('/public', express.static(path.join(__dirname, '../public')));
app.use(express.static(path.join(__dirname, '../../public')));

// Register API Routes
app.use('/api/services', require('./routes/services')(db));
app.use('/api/regions', require('./routes/regions')(db));
app.use('/api/therapists', require('./routes/therapists')(db, socketManager));
app.use('/api/bookings', require('./routes/bookings')(db, socketManager));
app.use('/api/wallet', require('./routes/wallet')(db));

// Enterprise VoIP ICE/TURN config endpoint (mirrors Cloudflare Function)
app.get('/api/voip/ice-servers', (req, res) => {
  res.json({
    success: true,
    provider: 'stun+openrelay',
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' },
      { urls: 'stun:stun.cloudflare.com:3478' },
      {
        urls: [
          'turn:openrelay.metered.ca:80',
          'turn:openrelay.metered.ca:80?transport=tcp',
          'turn:openrelay.metered.ca:443',
          'turns:openrelay.metered.ca:443?transport=tcp'
        ],
        username: 'openrelayproject',
        credential: 'openrelayproject'
      }
    ]
  });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'UP',
    appName: 'Bekam Arraihan to Door (SehatPanggil / TerapiGo)',
    version: '1.0.0-enterprise',
    stats: {
      servicesCount: db.services.length,
      regionsCount: db.regions.length,
      activeTherapists: db.therapists.filter(t => t.isOnline).length,
      totalOrders: db.orders.length
    },
    timestamp: new Date().toISOString()
  });
});

// Root route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../../public/index.html'));
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(` Bekam Arraihan to Door - Enterprise API & Dispatch Server `);
  console.log(` Running on: http://localhost:${PORT}`);
  console.log(` WebSocket URL: ws://localhost:${PORT}`);
  console.log(` Sound Assets: http://localhost:${PORT}/sounds/driver_sound_2.mp3`);
  console.log(`=======================================================`);
});
