// server.js — servidor do Grau Na Fita (Express + Socket.IO): salas com código, nick, host e sincronização
const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_, res) => res.send('ok'));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

const MAX_PLAYERS = 8;
const COLORS = ['#ff4d4d', '#4da6ff', '#ffd60a', '#47d16a', '#c77dff', '#ff9f1c', '#2ec4b6', '#f15bb5'];
const rooms = new Map(); // código -> { code, host, started, seed, players: Map(id -> {id, nick, color}) }

function genCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c;
  do {
    c = Array.from({ length: 5 }, () => A[Math.floor(Math.random() * A.length)]).join('');
  } while (rooms.has(c));
  return c;
}
function cleanNick(n) {
  return String(n || '').replace(/[<>&"'`]/g, '').trim().slice(0, 14) || 'Piloto';
}
function roomInfo(r) {
  return {
    code: r.code,
    host: r.host,
    started: r.started,
    players: [...r.players.values()].map(p => ({ id: p.id, nick: p.nick, color: p.color })),
  };
}
function joinRoom(sock, r, p) {
  const nick = cleanNick(p && p.nick);
  const used = new Set([...r.players.values()].map(x => x.color));
  const color = COLORS.find(c => !used.has(c)) || COLORS[r.players.size % COLORS.length];
  r.players.set(sock.id, { id: sock.id, nick, color });
  sock.join(r.code);
  sock.data.room = r.code;
  io.to(r.code).emit('room:update', roomInfo(r));
}
function leaveRoom(sock) {
  const code = sock.data.room;
  if (!code) return;
  const r = rooms.get(code);
  sock.leave(code);
  sock.data.room = null;
  if (!r) return;
  r.players.delete(sock.id);
  if (r.players.size === 0) { rooms.delete(code); return; }
  if (r.host === sock.id) r.host = [...r.players.keys()][0];
  io.to(code).emit('room:update', roomInfo(r));
  io.to(code).emit('player:left', sock.id);
}

io.on('connection', sock => {
  sock.data.room = null;

  sock.on('room:create', (p, ack) => {
    leaveRoom(sock);
    const code = genCode();
    const r = { code, host: sock.id, started: false, seed: 0, players: new Map() };
    rooms.set(code, r);
    joinRoom(sock, r, p);
    if (typeof ack === 'function') ack({ ok: true, code });
  });

  sock.on('room:join', (p, ack) => {
    const code = String((p && p.code) || '').toUpperCase().trim();
    const r = rooms.get(code);
    if (typeof ack !== 'function') return;
    if (!r) return ack({ ok: false, err: 'Sala não encontrada' });
    if (r.players.size >= MAX_PLAYERS) return ack({ ok: false, err: 'Sala cheia' });
    if (r.started) return ack({ ok: false, err: 'A corrida já começou' });
    leaveRoom(sock);
    joinRoom(sock, r, p);
    ack({ ok: true, code });
  });

  sock.on('room:start', (_, ack) => {
    const r = rooms.get(sock.data.room);
    if (!r || r.host !== sock.id) { if (typeof ack === 'function') ack({ ok: false }); return; }
    r.started = true;
    r.seed = Math.floor(Math.random() * 1e9);
    io.to(r.code).emit('game:start', { seed: r.seed, players: roomInfo(r).players });
    if (typeof ack === 'function') ack({ ok: true });
  });

  // posição dos pilotos: só repassa para os outros da sala (volátil = pode perder pacote)
  sock.on('state', s => {
    const code = sock.data.room;
    if (!code || !s || typeof s !== 'object') return;
    sock.to(code).volatile.emit('state', { id: sock.id, s });
  });

  sock.on('room:leave', () => leaveRoom(sock));
  sock.on('disconnect', () => leaveRoom(sock));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('Grau Na Fita online na porta ' + PORT));
