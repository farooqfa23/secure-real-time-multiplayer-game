require('dotenv').config();
const express    = require('express');
const bodyParser = require('body-parser');
const expect     = require('chai');
const cors       = require('cors');
const helmet     = require('helmet');
const http       = require('http');
const socketio   = require('socket.io');

const fccTestingRoutes = require('./routes/fcctesting.js');
const runner           = require('./test-runner.js');
const Player           = require('./public/Player.mjs');
const Collectible      = require('./public/Collectible.mjs');

const app    = express();
const server = http.createServer(app);
const io     = socketio(server);

// Security headers (helmet@3.21.3)
app.use(helmet.noSniff());
app.use(helmet.xssFilter());
app.use(helmet.noCache());
app.use(helmet.hidePoweredBy({ setTo: 'PHP 7.4.3' }));

app.use('/public', express.static(process.cwd() + '/public'));
app.use('/assets', express.static(process.cwd() + '/assets'));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(cors({ origin: '*' }));

app.route('/').get((req, res) => {
  res.sendFile(process.cwd() + '/views/index.html');
});

fccTestingRoutes(app);

app.use(function(req, res, next) {
  res.status(404).type('text').send('Not Found');
});

// Game constants
const CANVAS_WIDTH  = 640;
const CANVAS_HEIGHT = 480;
const SPEED = 5;

let players = {};

function randomPos(max, size) {
  return Math.floor(Math.random() * (max - size));
}

function spawnCollectible() {
  return new Collectible({
    x:     randomPos(CANVAS_WIDTH, 20),
    y:     randomPos(CANVAS_HEIGHT, 20),
    value: 1,
    id:    `item_${Date.now()}`,
  });
}

let collectible = spawnCollectible();

// Socket.io
io.on('connection', (socket) => {
  const newPlayer = new Player({
    x:     randomPos(CANVAS_WIDTH, 30),
    y:     randomPos(CANVAS_HEIGHT, 30),
    score: 0,
    id:    socket.id,
  });

  players[socket.id] = newPlayer;

  socket.emit('init', {
    id:         socket.id,
    players,
    collectible,
  });

  io.emit('players', players);

  socket.on('move', (dir) => {
    const player = players[socket.id];
    if (!player) return;

    player.movePlayer(dir, SPEED);

    // Clamp to canvas bounds
    player.x = Math.max(0, Math.min(CANVAS_WIDTH  - player.width,  player.x));
    player.y = Math.max(0, Math.min(CANVAS_HEIGHT - player.height, player.y));

    // Check collision
    if (player.collision(collectible)) {
      player.score += collectible.value;
      collectible = spawnCollectible();
      io.emit('newCollectible', collectible);
    }

    io.emit('players', players);
  });

  socket.on('disconnect', () => {
    delete players[socket.id];
    io.emit('players', players);
    socket.broadcast.emit('playerDisconnected', socket.id);
  });
});

const portNum = process.env.PORT || 3000;
server.listen(portNum, () => {
  console.log(`Listening on port ${portNum}`);
  if (process.env.NODE_ENV === 'test') {
    console.log('Running Tests...');
    setTimeout(() => {
      try {
        runner.run();
      } catch (error) {
        console.log('Tests are not valid:');
        console.error(error);
      }
    }, 1500);
  }
});

module.exports = app;