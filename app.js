import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

const KEY_IDS = 'siz_registered_ids_v1';
const KEY_SESSION = 'siz_session_v1';
const KEY_CHAT = 'siz_park_chat_v1';

const $ = (id) => document.getElementById(id);
let session = null; // { name, isGuest }

function loadIds() {
  return JSON.parse(localStorage.getItem(KEY_IDS) || '[]');
}
function saveIds(list) {
  localStorage.setItem(KEY_IDS, JSON.stringify(list));
}

function showAuth(msg = '') {
  session = null;
  localStorage.removeItem(KEY_SESSION);
  $('authScreen').classList.remove('hidden');
  $('hubScreen').classList.add('hidden');
  $('authErr').textContent = msg;
  $('idInput').value = '';
}

function enterHub(name, isGuest) {
  session = { name, isGuest };
  if (!isGuest) localStorage.setItem(KEY_SESSION, JSON.stringify(session));
  $('authScreen').classList.add('hidden');
  $('hubScreen').classList.remove('hidden');
  $('userBadge').textContent = isGuest ? `ผู้เล่นชั่วคราว: ${name}` : `ID: ${name}`;
  $('modeBadge').textContent = isGuest ? ' (โหมดเล่นเลย - แชทถูกปิด)' : ' (บัญชีถาวร)';
  syncChatAccess();
  switchTab('menuTab');
}

function syncChatAccess() {
  const locked = !session || session.isGuest;
  $('chatInput').disabled = locked;
  $('chatSendBtn').disabled = locked;
  $('chatLockedNote').textContent = locked
    ? 'โหมด "เล่นเลย" ไม่สามารถใช้แชทได้ กรุณาสร้าง ID เพื่อใช้งานแชท'
    : '';
}

function switchTab(tabId) {
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.add('hidden'));
  $(tabId).classList.remove('hidden');
  if (tabId === 'parkTab') initPark3D();
}

$('createIdBtn').onclick = () => {
  const name = $('idInput').value.trim();
  if (!name) return ($('authErr').textContent = 'กรุณาตั้งชื่อ ID ก่อน');
  const ids = loadIds();
  const exists = ids.some((x) => x.toLowerCase() === name.toLowerCase());
  if (exists) return ($('authErr').textContent = 'ชื่อ ID นี้ถูกใช้ไปแล้ว ห้ามใช้ชื่อซ้ำ');
  ids.push(name);
  saveIds(ids);
  enterHub(name, false);
};

$('guestBtn').onclick = () => {
  const guestName = `Guest_${Math.floor(1000 + Math.random() * 9000)}`;
  enterHub(guestName, true);
};

$('exitBtn').onclick = () => {
  if (!session || session.isGuest) {
    showAuth('ออกจากโหมดเล่นเลยแล้ว กลับสู่หน้าสร้าง ID');
  } else {
    showAuth(`ออกจากระบบแล้ว (${session.name} ยังคงอยู่ในระบบ)`);
  }
};

document.querySelectorAll('[data-tab]').forEach((btn) => {
  btn.onclick = () => switchTab(btn.dataset.tab);
});

// ================= หมากรุก =================
const PIECE_GLYPH = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟'
};
let chessBoard = [], chessTurn = 'w', chessSel = null;

function initChess() {
  const back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  chessBoard = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let c = 0; c < 8; c++) {
    chessBoard[0][c] = 'b' + back[c];
    chessBoard[1][c] = 'bP';
    chessBoard[6][c] = 'wP';
    chessBoard[7][c] = 'w' + back[c];
  }
  chessTurn = 'w';
  chessSel = null;
  renderChess();
}

function canChessMove(r1, c1, r2, c2) {
  if (r1 === r2 && c1 === c2) return false;
  const p = chessBoard[r1][c1];
  const t = chessBoard[r2][c2];
  if (!p || (t && t[0] === p[0])) return false;
  const side = p[0], type = p[1], dr = r2 - r1, dc = c2 - c1;
  const adr = Math.abs(dr), adc = Math.abs(dc);
  const pathClear = () => {
    const sr = Math.sign(dr), sc = Math.sign(dc);
    let r = r1 + sr, c = c1 + sc;
    while (r !== r2 || c !== c2) {
      if (chessBoard[r][c]) return false;
      r += sr; c += sc;
    }
    return true;
  };
  if (type === 'P') {
    const dir = side === 'w' ? -1 : 1;
    const startRow = side === 'w' ? 6 : 1;
    if (dc === 0 && !t && dr === dir) return true;
    if (dc === 0 && !t && r1 === startRow && dr === 2 * dir && !chessBoard[r1 + dir][c1]) return true;
    if (adc === 1 && dr === dir && t && t[0] !== side) return true;
    return false;
  }
  if (type === 'N') return (adr === 2 && adc === 1) || (adr === 1 && adc === 2);
  if (type === 'B') return adr === adc && pathClear();
  if (type === 'R') return (dr === 0 || dc === 0) && pathClear();
  if (type === 'Q') return (adr === adc || dr === 0 || dc === 0) && pathClear();
  if (type === 'K') return adr <= 1 && adc <= 1;
  return false;
}

function renderChess() {
  const el = $('chessBoard');
  el.innerHTML = '';
  $('chessStatus').textContent = `ตาของ: ${chessTurn === 'w' ? 'ขาว' : 'ดำ'}`;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const div = document.createElement('div');
      div.className = `cell ${(r + c) % 2 === 0 ? 'light' : 'dark'}`;
      if (chessSel && chessSel[0] === r && chessSel[1] === c) div.classList.add('sel');
      const p = chessBoard[r][c];
      if (p) div.textContent = PIECE_GLYPH[p];
      div.onclick = () => {
        if (chessSel) {
          if (canChessMove(chessSel[0], chessSel[1], r, c)) {
            chessBoard[r][c] = chessBoard[chessSel[0]][chessSel[1]];
            chessBoard[chessSel[0]][chessSel[1]] = null;
            if (chessBoard[r][c] === 'wP' && r === 0) chessBoard[r][c] = 'wQ';
            if (chessBoard[r][c] === 'bP' && r === 7) chessBoard[r][c] = 'bQ';
            chessTurn = chessTurn === 'w' ? 'b' : 'w';
          }
          chessSel = null;
          renderChess();
        } else if (p && p[0] === chessTurn) {
          chessSel = [r, c];
          renderChess();
        }
      };
      el.appendChild(div);
    }
  }
}
$('chessReset').onclick = initChess;

// ================= หมากฮอส (+ โหมดหักขา) =================
// piece: { side: 'r'|'b', king: bool, broken: bool }
let chkBoard = [], chkTurn = 'r', chkSel = null, chkPendingPick = null;

function initCheckers() {
  chkBoard = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) chkBoard[r][c] = { side: 'b', king: false, broken: false };
        if (r > 4) chkBoard[r][c] = { side: 'r', king: false, broken: false };
      }
    }
  }
  chkTurn = 'r';
  chkSel = null;
  chkPendingPick = null;
  renderCheckers('เริ่มเกมใหม่');
}

function getCapturesFrom(r, c, board = chkBoard) {
  const p = board[r][c];
  if (!p || p.broken) return [];
  const dirs = p.king ? [[1,1],[1,-1],[-1,1],[-1,-1]] : (p.side === 'r' ? [[-1,1],[-1,-1]] : [[1,1],[1,-1]]);
  const res = [];
  for (const [dr, dc] of dirs) {
    const mr = r + dr, mc = c + dc, jr = r + 2 * dr, jc = c + 2 * dc;
    if (jr >= 0 && jr < 8 && jc >= 0 && jc < 8) {
      const mid = board[mr][mc];
      if (mid && mid.side !== p.side && !board[jr][jc]) {
        res.push({ r: jr, c: jc, cr: mr, cc: mc });
      }
    }
  }
  return res;
}

function getSimpleMovesFrom(r, c, board = chkBoard) {
  const p = board[r][c];
  if (!p || p.broken) return [];
  const dirs = p.king ? [[1,1],[1,-1],[-1,1],[-1,-1]] : (p.side === 'r' ? [[-1,1],[-1,-1]] : [[1,1],[1,-1]]);
  const res = [];
  for (const [dr, dc] of dirs) {
    const nr = r + dr, nc = c + dc;
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && !board[nr][nc]) res.push({ r: nr, c: nc });
  }
  return res;
}

function allCapturesForSide(side) {
  const list = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (chkBoard[r][c]?.side === side) {
        for (const cap of getCapturesFrom(r, c)) list.push({ fr: r, fc: c, ...cap });
      }
    }
  }
  return list;
}

function applyLegBreakRule(moverSide, didCapture) {
  if ($('chkMode').value !== 'legbreak') return null;
  const oppSide = moverSide === 'r' ? 'b' : 'r';

  // เงื่อนไข: หากอีกฝ่ายกินอีกตัวแต่อีกตัวยังไม่ได้กิน จะถือว่าไม่โดนหักขา
  const oppHadCapture = allCapturesForSide(oppSide).length > 0;
  if (oppHadCapture && !didCapture) {
    return 'อีกฝ่ายมีจังหวะกินแต่อีกฝั่งยังไม่กิน จึงไม่โดนหักขา';
  }

  // หากฝั่งที่เพิ่งเดินไม่ได้กินของอีกฝ่าย ตัวที่ยังเดินได้และไม่โดนหักขาจะโดนหักขา
  if (!didCapture) {
    const candidates = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = chkBoard[r][c];
        if (p && p.side === moverSide && !p.broken) candidates.push({ r, c });
      }
    }
    if (candidates.length === 1) {
      chkBoard[candidates[0].r][candidates[0].c].broken = true;
      return `ไม่ได้กินของอีกฝ่าย ตัวที่ (${candidates[0].r + 1},${candidates[0].c + 1}) โดนหักขา!`;
    }
    if (candidates.length >= 2) {
      chkPendingPick = { side: moverSide, candidates };
      return 'ไม่ได้กินของอีกฝ่าย และมีหลายตัว เลือกตัวที่จะโดนหักขา';
    }
  }
  return null;
}

function renderCheckers(note = '') {
  const el = $('chkBoard');
  el.innerHTML = '';
  const pickBar = $('chkPickBar');
  pickBar.innerHTML = '';

  if (chkPendingPick) {
    pickBar.classList.remove('hidden');
    const lbl = document.createElement('span');
    lbl.textContent = 'เลือกตัวที่จะโดนหักขา:';
    pickBar.appendChild(lbl);
    chkPendingPick.candidates.forEach((pos, idx) => {
      const b = document.createElement('button');
      b.textContent = `ตัวที่ ${idx + 1} (${pos.r + 1},${pos.c + 1})`;
      b.onclick = () => {
        chkBoard[pos.r][pos.c].broken = true;
        chkPendingPick = null;
        chkTurn = chkTurn === 'r' ? 'b' : 'r';
        renderCheckers('หักขาตัวที่เลือกเรียบร้อย');
      };
      pickBar.appendChild(b);
    });
  } else {
    pickBar.classList.add('hidden');
  }

  $('chkStatus').textContent = `ตาของ: ${chkTurn === 'r' ? 'แดง' : 'ดำ'} ${note ? '| ' + note : ''}`;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const div = document.createElement('div');
      div.className = `cell ${(r + c) % 2 === 0 ? 'light' : 'dark'}`;
      if (chkSel && chkSel[0] === r && chkSel[1] === c) div.classList.add('sel');
      const p = chkBoard[r][c];
      if (p) {
        div.textContent = p.side === 'r' ? (p.king ? '👑' : '🔴') : (p.king ? '🔱' : '⚫');
        if (p.broken) {
          const tag = document.createElement('span');
          tag.className = 'leg-tag';
          tag.textContent = 'หัก';
          div.appendChild(tag);
        }
      }
      div.onclick = () => {
        if (chkPendingPick) return;
        const caps = allCapturesForSide(chkTurn);
        if (chkSel) {
          const [sr, sc] = chkSel;
          const pieceCaps = getCapturesFrom(sr, sc);
          const hitCap = pieceCaps.find((m) => m.r === r && m.c === c);
          const hitMove = caps.length === 0 && getSimpleMovesFrom(sr, sc).find((m) => m.r === r && m.c === c);

          if (hitCap || hitMove) {
            const mover = chkBoard[sr][sc];
            chkBoard[r][c] = mover;
            chkBoard[sr][sc] = null;
            if (hitCap) chkBoard[hitCap.cr][hitCap.cc] = null;
            if ((mover.side === 'r' && r === 0) || (mover.side === 'b' && r === 7)) mover.king = true;

            const msg = applyLegBreakRule(mover.side, Boolean(hitCap));
            chkSel = null;
            if (!chkPendingPick) chkTurn = chkTurn === 'r' ? 'b' : 'r';
            renderCheckers(msg || '');
            return;
          }
          chkSel = null;
          renderCheckers();
          return;
        }
        if (p && p.side === chkTurn && !p.broken) {
          if (caps.length > 0 && getCapturesFrom(r, c).length === 0) return;
          chkSel = [r, c];
          renderCheckers();
        }
      };
      el.appendChild(div);
    }
  }
}
$('chkReset').onclick = initCheckers;
$('chkMode').onchange = initCheckers;

// ================= สวนสาธารณะ 3D + แชท =================
function renderChat() {
  const list = JSON.parse(localStorage.getItem(KEY_CHAT) || '[]');
  const box = $('chatBox');
  box.innerHTML = list.map((m) => `<div><strong>${m.user}:</strong> ${m.text}</div>`).join('');
  box.scrollTop = box.scrollHeight;
}

$('chatSendBtn').onclick = () => {
  if (!session || session.isGuest) return;
  const text = $('chatInput').value.trim();
  if (!text) return;
  const list = JSON.parse(localStorage.getItem(KEY_CHAT) || '[]');
  list.push({ user: session.name, text });
  localStorage.setItem(KEY_CHAT, JSON.stringify(list.slice(-50)));
  $('chatInput').value = '';
  renderChat();
};
$('chatInput').onkeydown = (e) => {
  if (e.key === 'Enter') $('chatSendBtn').click();
};

let parkStarted = false, playerGroup = null;
const keys = {};
window.addEventListener('keydown', (e) => (keys[e.key.toLowerCase()] = true));
window.addEventListener('keyup', (e) => (keys[e.key.toLowerCase()] = false));

function create3DCharacter(shirtHex) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.9, 0.35),
    new THREE.MeshStandardMaterial({ color: shirtHex })
  );
  body.position.y = 0.95;
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xfde68a })
  );
  head.position.y = 1.75;
  g.add(body, head);
  return g;
}

function initPark3D() {
  renderChat();
  if (parkStarted) return;
  parkStarted = true;

  const container = $('park3d');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);
  const camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 100);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  container.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x475569, 1.1));
  const dir = new THREE.DirectionalLight(0xffffff, 0.8);
  dir.position.set(10, 15, 10);
  scene.add(dir);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshStandardMaterial({ color: 0x22c55e })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // ต้นไม้ในสวนสาธารณะ
  [[-6, -5], [6, -4], [-5, 6], [7, 5]].forEach(([x, z]) => {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.35, 1.8, 8),
      new THREE.MeshStandardMaterial({ color: 0x78350f })
    );
    trunk.position.set(x, 0.9, z);
    const crown = new THREE.Mesh(
      new THREE.ConeGeometry(1.3, 2.8, 10),
      new THREE.MeshStandardMaterial({ color: 0x15803d })
    );
    crown.position.set(x, 3.1, z);
    scene.add(trunk, crown);
  });

  playerGroup = create3DCharacter(0x3b82f6);
  scene.add(playerGroup);

  const npc = create3DCharacter(0xf43f5e);
  npc.position.set(3, 0, -2);
  scene.add(npc);

  function animate() {
    requestAnimationFrame(animate);
    const spd = 0.12;
    if (playerGroup) {
      if (keys['w'] || keys['arrowup']) playerGroup.position.z -= spd;
      if (keys['s'] || keys['arrowdown']) playerGroup.position.z += spd;
      if (keys['a'] || keys['arrowleft']) playerGroup.position.x -= spd;
      if (keys['d'] || keys['arrowright']) playerGroup.position.x += spd;
      camera.position.set(playerGroup.position.x, 5, playerGroup.position.z + 8);
      camera.lookAt(playerGroup.position.x, 1.2, playerGroup.position.z);
    }
    renderer.render(scene, camera);
  }
  animate();
}

// เริ่มต้นระบบ
initChess();
initCheckers();
const saved = JSON.parse(localStorage.getItem(KEY_SESSION) || 'null');
if (saved && saved.name) enterHub(saved.name, false);
else showAuth();
            
