import Player from './Player.mjs';
import Collectible from './Collectible.mjs';

const socket = io();
const canvas = document.getElementById('game-window');
const context = canvas.getContext('2d');

const CANVAS_WIDTH  = canvas.width;
const CANVAS_HEIGHT = canvas.height;

let players = {};
let collectible = null;
let myId = null;

socket.on('init', ({ id, players: serverPlayers, collectible: serverCollectible }) => {
  myId = id;
  players = {};
  for (const pid in serverPlayers) {
    players[pid] = new Player(serverPlayers[pid]);
  }
  collectible = serverCollectible ? new Collectible(serverCollectible) : null;
});

socket.on('players', (serverPlayers) => {
  for (const pid in serverPlayers) {
    players[pid] = new Player(serverPlayers[pid]);
  }
  for (const pid in players) {
    if (!serverPlayers[pid]) delete players[pid];
  }
});

socket.on('newCollectible', (serverCollectible) => {
  collectible = new Collectible(serverCollectible);
});

socket.on('playerDisconnected', (id) => {
  delete players[id];
});

const keys = {};
document.addEventListener('keydown', (e) => { keys[e.code] = true; });
document.addEventListener('keyup',   (e) => { keys[e.code] = false; });

function handleInput() {
  if (keys['ArrowUp']    || keys['KeyW']) socket.emit('move', 'up');
  if (keys['ArrowDown']  || keys['KeyS']) socket.emit('move', 'down');
  if (keys['ArrowLeft']  || keys['KeyA']) socket.emit('move', 'left');
  if (keys['ArrowRight'] || keys['KeyD']) socket.emit('move', 'right');
}

function drawPlayer(player) {
  context.fillStyle = player.id === myId ? '#00d4ff' : '#f43f5e';
  context.fillRect(player.x, player.y, player.width, player.height);
}

function drawCollectible(item) {
  context.fillStyle = '#fbbf24';
  context.beginPath();
  context.arc(
    item.x + item.width / 2,
    item.y + item.height / 2,
    item.width / 2,
    0,
    Math.PI * 2
  );
  context.fill();
}

function drawHUD() {
  if (!myId || !players[myId]) return;

  const me = players[myId];
  const allPlayers = Object.values(players);
  const rankStr = me.calculateRank(allPlayers);

  // Rank
  context.fillStyle = '#fff';
  context.font = '14px monospace';
  context.fillText(rankStr, 10, 20);

  // Scoreboard
  const sorted = allPlayers.slice().sort((a, b) => b.score - a.score);
  context.fillStyle = 'rgba(0,0,0,0.5)';
  context.fillRect(CANVAS_WIDTH - 160, 10, 150, 20 + sorted.length * 20);
  context.fillStyle = '#fff';
  context.font = '12px monospace';
  context.fillText('SCOREBOARD', CANVAS_WIDTH - 150, 26);
  sorted.forEach((p, i) => {
    const label = p.id === myId ? `YOU: ${p.score}` : `P${i + 1}: ${p.score}`;
    context.fillText(label, CANVAS_WIDTH - 150, 46 + i * 20);
  });
}

function gameLoop() {
  handleInput();

  context.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  context.fillStyle = '#050810';
  context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  if (collectible) drawCollectible(collectible);

  for (const pid in players) {
    drawPlayer(players[pid]);
  }

  drawHUD();
  requestAnimationFrame(gameLoop);
}

gameLoop();