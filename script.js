/* =====================================================
   FORCE RUNNER — script.js
   Jogo arcade inspirado em Star Wars
   Autor: Thalita Vitória
   ===================================================== */

// ═══════════════════════════════════════════════════════
//  SEÇÃO 1 — CONFIGURAÇÃO E ESTADO GLOBAL
// ═══════════════════════════════════════════════════════

/** Configurações centrais do jogo — altere aqui para tunar a dificuldade */
const CONFIG = {
  playerSpeed:      6,       // pixels por frame de movimento
  playerWidth:      40,
  playerHeight:     60,
  objectWidth:      28,
  objectHeight:     28,
  startLives:       3,
  maxLives:         5,
  spawnInterval:    90,      // frames entre spawns
  levelUpEvery:     100,     // pontos para subir de nível
  speedIncrement:   0.4,     // acréscimo de velocidade por nível
  baseObjectSpeed:  3,
  blockDuration:    45,      // frames que o bloqueio dura (pressionar espaço)
};

/** Estado completo da sessão de jogo */
const game = {
  running:       false,
  score:         0,
  lives:         CONFIG.startLives,
  level:         1,
  frameCount:    0,
  objectSpeed:   CONFIG.baseObjectSpeed,
  blocking:      false,      // sabre erguido para bloquear
  blockFrames:   0,
  bestScore:     0,
  objects:       [],         // objetos em queda
  particles:     [],         // efeitos de partícula
  animId:        null,
};

/** Teclas pressionadas */
const keys = { ArrowLeft: false, ArrowRight: false, Space: false };


// ═══════════════════════════════════════════════════════
//  SEÇÃO 2 — CANVAS E TELAS
// ═══════════════════════════════════════════════════════

const canvas      = document.getElementById('game-canvas');
const ctx         = canvas.getContext('2d');
const starsCanvas = document.getElementById('stars-canvas');
const starsCtx    = starsCanvas.getContext('2d');

/** Ajusta tamanho dos canvas ao tamanho real da janela */
function resizeCanvases() {
  // Canvas de estrelas (tela inteira)
  starsCanvas.width  = window.innerWidth;
  starsCanvas.height = window.innerHeight;

  // Canvas de jogo (área abaixo do HUD)
  const hud = document.getElementById('hud');
  const hudH = game.running ? (hud.offsetHeight || 50) : 50;
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight - hudH;

  // Reposiciona o jogador ao redimensionar
  if (player) {
    player.x = Math.min(player.x, canvas.width - CONFIG.playerWidth);
  }
}

window.addEventListener('resize', () => {
  resizeCanvases();
  generateStars();
  drawStars();
});


// ═══════════════════════════════════════════════════════
//  SEÇÃO 3 — ESTRELAS (fundo animado)
// ═══════════════════════════════════════════════════════

let stars = [];

/** Gera array de estrelas com posição e brilho aleatórios */
function generateStars() {
  stars = [];
  const count = Math.floor((starsCanvas.width * starsCanvas.height) / 4000);
  for (let i = 0; i < count; i++) {
    stars.push({
      x:       Math.random() * starsCanvas.width,
      y:       Math.random() * starsCanvas.height,
      r:       Math.random() * 1.5 + 0.2,
      alpha:   Math.random(),
      speed:   Math.random() * 0.005 + 0.002,   // velocidade de brilho
      phase:   Math.random() * Math.PI * 2,
    });
  }
}

/** Desenha e anima as estrelas */
function drawStars(time = 0) {
  starsCtx.clearRect(0, 0, starsCanvas.width, starsCanvas.height);
  starsCtx.fillStyle = '#04060f';
  starsCtx.fillRect(0, 0, starsCanvas.width, starsCanvas.height);

  stars.forEach(s => {
    const a = 0.4 + 0.6 * Math.abs(Math.sin(time * s.speed + s.phase));
    starsCtx.beginPath();
    starsCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    starsCtx.fillStyle = `rgba(200,220,255,${a})`;
    starsCtx.fill();
  });
}

let starsTime = 0;
function animateStars() {
  starsTime++;
  drawStars(starsTime);
  requestAnimationFrame(animateStars);
}


// ═══════════════════════════════════════════════════════
//  SEÇÃO 4 — JOGADOR (Jedi desenhado em canvas)
// ═══════════════════════════════════════════════════════

const player = {
  x: 0,
  y: 0,
  width:  CONFIG.playerWidth,
  height: CONFIG.playerHeight,
};

/** Inicializa posição do jogador */
function initPlayer() {
  player.x = canvas.width  / 2 - player.width  / 2;
  player.y = canvas.height - player.height - 16;
}

/**
 * Desenha o personagem Jedi em canvas puro (sem imagens externas).
 * O visual é composto por formas geométricas e gradientes.
 */
function drawPlayer() {
  const x = player.x;
  const y = player.y;
  const w = player.width;
  const h = player.height;
  const blocking = game.blocking;

  ctx.save();

  // ── Aura de Força (brilho ao redor do personagem) ──
  const aura = ctx.createRadialGradient(
    x + w/2, y + h/2, 5,
    x + w/2, y + h/2, 50
  );
  aura.addColorStop(0, 'rgba(0,212,255,0.12)');
  aura.addColorStop(1, 'rgba(0,212,255,0)');
  ctx.fillStyle = aura;
  ctx.fillRect(x - 20, y - 10, w + 40, h + 20);

  // ── Corpo (manto Jedi) ──
  ctx.fillStyle = '#1a2540';
  ctx.beginPath();
  ctx.moveTo(x + w*0.2, y + h*0.35);
  ctx.lineTo(x + w*0.8, y + h*0.35);
  ctx.lineTo(x + w,     y + h);
  ctx.lineTo(x,         y + h);
  ctx.closePath();
  ctx.fill();

  // Detalhe de manto (borda mais clara)
  ctx.strokeStyle = '#2a3a60';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // ── Tórax / túnica ──
  ctx.fillStyle = '#253050';
  ctx.fillRect(x + w*0.25, y + h*0.3, w*0.5, h*0.35);

  // ── Cabeça ──
  ctx.beginPath();
  ctx.arc(x + w/2, y + h*0.17, w*0.32, 0, Math.PI * 2);
  ctx.fillStyle = '#e8c49a';
  ctx.fill();

  // Capacete/capuz (topo da cabeça mais escuro)
  ctx.beginPath();
  ctx.arc(x + w/2, y + h*0.14, w*0.28, Math.PI, 0);
  ctx.fillStyle = '#1a2540';
  ctx.fill();

  // ── Olhos ──
  ctx.fillStyle = blocking ? '#00d4ff' : '#2a1a00';
  ctx.beginPath();
  ctx.ellipse(x + w*0.38, y + h*0.18, 2.5, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + w*0.62, y + h*0.18, 2.5, 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // ── Braços ──
  // Braço esquerdo
  ctx.strokeStyle = '#1a2540';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + w*0.25, y + h*0.38);
  ctx.lineTo(x - w*0.05, y + h*0.65);
  ctx.stroke();

  // Braço direito (segura o sabre)
  ctx.beginPath();
  ctx.moveTo(x + w*0.75, y + h*0.38);
  if (blocking) {
    // Braço erguido horizontalmente ao bloquear
    ctx.lineTo(x + w*1.15, y + h*0.25);
  } else {
    ctx.lineTo(x + w*1.05, y + h*0.62);
  }
  ctx.stroke();

  // ── Sabre de luz ──
  drawLightsaber(x, y, w, h, blocking);

  // ── Pernas ──
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#141c30';
  // Perna esquerda
  ctx.beginPath();
  ctx.moveTo(x + w*0.35, y + h*0.75);
  ctx.lineTo(x + w*0.25, y + h);
  ctx.stroke();
  // Perna direita
  ctx.beginPath();
  ctx.moveTo(x + w*0.65, y + h*0.75);
  ctx.lineTo(x + w*0.75, y + h);
  ctx.stroke();

  ctx.restore();
}

/**
 * Desenha o sabre de luz com brilho neon.
 * @param {number} x, y, w, h - Posição e dimensões do jogador
 * @param {boolean} blocking  - Se está bloqueando
 */
function drawLightsaber(x, y, w, h, blocking) {
  const saberColor = '#00d4ff';
  const glowColor  = 'rgba(0,212,255,0.4)';

  // Hilt (cabo)
  ctx.save();
  ctx.strokeStyle = '#888';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';

  let hiltX1, hiltY1, hiltX2, hiltY2;
  let bladeX1, bladeY1, bladeX2, bladeY2;

  if (blocking) {
    // Sabre horizontal ao bloquear
    hiltX1 = x + w*1.0;  hiltY1 = y + h*0.32;
    hiltX2 = x + w*1.2;  hiltY2 = y + h*0.20;
    bladeX1 = hiltX2;    bladeY1 = hiltY2;
    bladeX2 = x + w*1.7; bladeY2 = y - h*0.10;
  } else {
    // Sabre apontado para cima
    hiltX1 = x + w*1.0;  hiltY1 = y + h*0.68;
    hiltX2 = x + w*1.1;  hiltY2 = y + h*0.55;
    bladeX1 = hiltX2;    bladeY1 = hiltY2;
    bladeX2 = x + w*1.3; bladeY2 = y + h*0.10;
  }

  ctx.beginPath();
  ctx.moveTo(hiltX1, hiltY1);
  ctx.lineTo(hiltX2, hiltY2);
  ctx.stroke();

  // Lâmina (brilho duplo para efeito neon)
  ctx.lineWidth = 4;
  ctx.strokeStyle = saberColor;
  ctx.shadowColor = saberColor;
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.moveTo(bladeX1, bladeY1);
  ctx.lineTo(bladeX2, bladeY2);
  ctx.stroke();

  // Segundo traço mais fino para core branco
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(200,240,255,0.9)';
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.moveTo(bladeX1, bladeY1);
  ctx.lineTo(bladeX2, bladeY2);
  ctx.stroke();

  ctx.restore();
}


// ═══════════════════════════════════════════════════════
//  SEÇÃO 5 — OBJETOS EM QUEDA
// ═══════════════════════════════════════════════════════

/**
 * Tipos de objetos:
 *   crystal   → +10 pts  (azul, diamante)
 *   holocron  → +1 vida  (verde, cubo)
 *   blaster   → −1 vida  (vermelho, bala)
 *   sith_bolt → −2 vidas (roxo, raio)
 */
const OBJECT_TYPES = [
  { type: 'crystal',   color: '#00d4ff',  glow: '#00d4ff',  weight: 35 },
  { type: 'holocron',  color: '#39ff90',  glow: '#39ff90',  weight: 8  },
  { type: 'blaster',   color: '#ff2244',  glow: '#ff2244',  weight: 40 },
  { type: 'sith_bolt', color: '#cc44ff',  glow: '#cc44ff',  weight: 17 },
];

/** Escolhe um tipo de objeto aleatório por peso */
function pickObjectType() {
  const totalWeight = OBJECT_TYPES.reduce((s, t) => s + t.weight, 0);
  let r = Math.random() * totalWeight;
  for (const t of OBJECT_TYPES) {
    r -= t.weight;
    if (r <= 0) return t;
  }
  return OBJECT_TYPES[0];
}

/** Cria e adiciona um novo objeto na fila */
function spawnObject() {
  const typeDef = pickObjectType();
  const size    = CONFIG.objectWidth;
  game.objects.push({
    x:      Math.random() * (canvas.width - size),
    y:      -size,
    width:  size,
    height: size,
    speed:  game.objectSpeed + (Math.random() * 1.5),
    type:   typeDef.type,
    color:  typeDef.color,
    glow:   typeDef.glow,
    angle:  0,   // rotação para asteroides
  });
}

/** Desenha um único objeto conforme seu tipo */
function drawObject(obj) {
  ctx.save();
  ctx.shadowColor = obj.glow;
  ctx.shadowBlur  = 14;

  const cx = obj.x + obj.width / 2;
  const cy = obj.y + obj.height / 2;
  const r  = obj.width / 2;

  ctx.translate(cx, cy);
  ctx.rotate(obj.angle);

  switch (obj.type) {

    case 'crystal':
      // Diamante (Cristal Kyber)
      ctx.fillStyle = obj.color;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.7, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.7, 0);
      ctx.closePath();
      ctx.fill();
      // Reflexo interno
      ctx.fillStyle = 'rgba(200,240,255,0.5)';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.6);
      ctx.lineTo(r * 0.3, 0);
      ctx.lineTo(0, r * 0.3);
      ctx.lineTo(-r * 0.3, 0);
      ctx.closePath();
      ctx.fill();
      break;

    case 'holocron':
      // Cubo levemente rotacionado (holocron)
      ctx.fillStyle = obj.color;
      ctx.fillRect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6);
      ctx.strokeStyle = 'rgba(200,255,220,0.6)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6);
      // Símbolo + no centro
      ctx.strokeStyle = 'white';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.4, 0); ctx.lineTo(r * 0.4, 0);
      ctx.moveTo(0, -r * 0.4); ctx.lineTo(0, r * 0.4);
      ctx.stroke();
      break;

    case 'blaster':
      // Projétil oval (bala de blaster)
      ctx.fillStyle = obj.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.4, r, 0, 0, Math.PI * 2);
      ctx.fill();
      // Rastro de calor
      const grad = ctx.createLinearGradient(0, -r, 0, r * 1.5);
      grad.addColorStop(0, 'rgba(255,80,80,0.7)');
      grad.addColorStop(1, 'rgba(255,80,80,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.8, r * 0.2, r * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'sith_bolt':
      // Raio (relâmpago Sith)
      ctx.fillStyle = obj.color;
      ctx.beginPath();
      ctx.moveTo(r * 0.2, -r);
      ctx.lineTo(-r * 0.2, -r * 0.1);
      ctx.lineTo(r * 0.3, -r * 0.1);
      ctx.lineTo(-r * 0.2, r);
      ctx.lineTo(r * 0.15, 0);
      ctx.lineTo(-r * 0.3, 0);
      ctx.closePath();
      ctx.fill();
      break;
  }

  ctx.restore();
}

/** Atualiza posição e rotação de todos os objetos */
function updateObjects() {
  for (let i = game.objects.length - 1; i >= 0; i--) {
    const obj = game.objects[i];
    obj.y += obj.speed;
    obj.angle += 0.04;

    // Remove se saiu da tela
    if (obj.y > canvas.height + obj.height) {
      game.objects.splice(i, 1);
    }
  }
}


// ═══════════════════════════════════════════════════════
//  SEÇÃO 6 — COLISÃO
// ═══════════════════════════════════════════════════════

/**
 * Verifica colisão AABB (caixa contra caixa) com margem de perdão.
 * @returns {boolean}
 */
function checkAABB(a, b, margin = 8) {
  return (
    a.x + margin         < b.x + b.width  - margin &&
    a.x + a.width - margin > b.x          + margin &&
    a.y + margin         < b.y + b.height - margin &&
    a.y + a.height - margin > b.y         + margin
  );
}

/** Processa todas as colisões do frame atual */
function checkCollisions() {
  for (let i = game.objects.length - 1; i >= 0; i--) {
    const obj = game.objects[i];

    if (!checkAABB(player, obj)) continue;

    // Colisão detectada — remove o objeto
    game.objects.splice(i, 1);

    switch (obj.type) {

      case 'crystal':
        // +10 pontos
        game.score += 10;
        spawnParticles(obj.x + obj.width/2, obj.y + obj.height/2, obj.color, 10);
        showFloatingText('+10', obj.x, obj.y, '#00d4ff');
        break;

      case 'holocron':
        // +1 vida (até o máximo)
        if (game.lives < CONFIG.maxLives) {
          game.lives++;
          showFloatingText('+VIDA', obj.x, obj.y, '#39ff90');
        } else {
          // Converte em pontos se já estiver no máximo de vidas
          game.score += 20;
          showFloatingText('+20', obj.x, obj.y, '#39ff90');
        }
        spawnParticles(obj.x + obj.width/2, obj.y + obj.height/2, obj.color, 12);
        break;

      case 'blaster':
        if (game.blocking) {
          // Sabre bloqueia! Sem dano
          showBlockEffect(obj.x, obj.y);
          game.score += 5;
        } else {
          game.lives -= 1;
          spawnParticles(player.x + player.width/2, player.y + player.height/2, '#ff2244', 16);
          showFloatingText('-1 VIDA', obj.x, obj.y, '#ff2244');
          shakeScreen();
        }
        break;

      case 'sith_bolt':
        if (game.blocking) {
          showBlockEffect(obj.x, obj.y);
          game.score += 5;
        } else {
          game.lives -= 2;
          spawnParticles(player.x + player.width/2, player.y + player.height/2, '#cc44ff', 20);
          showFloatingText('-2 VIDAS', obj.x, obj.y, '#cc44ff');
          shakeScreen();
        }
        break;
    }

    // Garante que vidas não fiquem negativas
    game.lives = Math.max(0, game.lives);
    updateHUD();

    if (game.lives <= 0) {
      triggerGameOver();
      return;
    }
  }
}


// ═══════════════════════════════════════════════════════
//  SEÇÃO 7 — PARTÍCULAS E EFEITOS VISUAIS
// ═══════════════════════════════════════════════════════

/** Cria partículas de explosão num ponto da tela */
function spawnParticles(cx, cy, color, count) {
  for (let i = 0; i < count; i++) {
    const angle  = (Math.PI * 2 / count) * i + (Math.random() - 0.5) * 0.5;
    const speed  = Math.random() * 4 + 1.5;
    game.particles.push({
      x: cx, y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r:  Math.random() * 3 + 1.5,
      color,
      life: 1.0,
      decay: Math.random() * 0.04 + 0.03,
    });
  }
}

/** Atualiza e desenha todas as partículas */
function updateAndDrawParticles() {
  for (let i = game.particles.length - 1; i >= 0; i--) {
    const p = game.particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.1;   // gravidade leve
    p.life -= p.decay;

    if (p.life <= 0) {
      game.particles.splice(i, 1);
      continue;
    }

    ctx.save();
    ctx.globalAlpha = p.life;
    ctx.shadowColor = p.color;
    ctx.shadowBlur  = 6;
    ctx.fillStyle   = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Textos flutuantes (ex: "+10", "-VIDA") */
const floatingTexts = [];

function showFloatingText(text, x, y, color) {
  floatingTexts.push({ text, x, y, color, life: 1.0, vy: -1.5 });
}

function updateAndDrawFloatingTexts() {
  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i];
    ft.y   += ft.vy;
    ft.life -= 0.025;

    if (ft.life <= 0) { floatingTexts.splice(i, 1); continue; }

    ctx.save();
    ctx.globalAlpha = ft.life;
    ctx.fillStyle   = ft.color;
    ctx.shadowColor = ft.color;
    ctx.shadowBlur  = 10;
    ctx.font        = 'bold 14px "Share Tech Mono"';
    ctx.textAlign   = 'center';
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }
}

/** Efeito visual de bloqueio com sabre */
function showBlockEffect(x, y) {
  const el = document.getElementById('block-indicator');
  el.classList.remove('hidden');
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = '';
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 600);
  spawnParticles(x, y, '#00d4ff', 14);
  showFloatingText('BLOQUEADO!', x, y, '#00d4ff');
}

/** Efeito de tremor da tela */
let shakeAmount = 0;
function shakeScreen() { shakeAmount = 10; }

function applyShake() {
  if (shakeAmount > 0) {
    const dx = (Math.random() - 0.5) * shakeAmount;
    const dy = (Math.random() - 0.5) * shakeAmount;
    ctx.translate(dx, dy);
    shakeAmount *= 0.8;
    if (shakeAmount < 0.5) shakeAmount = 0;
  }
}


// ═══════════════════════════════════════════════════════
//  SEÇÃO 8 — HUD E SISTEMA DE NÍVEL
// ═══════════════════════════════════════════════════════

/** Atualiza os elementos do HUD (pontos, vidas, nível) */
function updateHUD() {
  document.getElementById('score-display').textContent = game.score;
  document.getElementById('level-display').textContent = game.level;

  // Corações de vida
  const hearts = '♥ '.repeat(Math.max(0, game.lives)).trim();
  document.getElementById('lives-display').textContent = hearts || '—';
}

/** Verifica e aplica a progressão de nível */
function checkLevelUp() {
  const newLevel = Math.floor(game.score / CONFIG.levelUpEvery) + 1;
  if (newLevel > game.level) {
    game.level = newLevel;
    game.objectSpeed = CONFIG.baseObjectSpeed + (game.level - 1) * CONFIG.speedIncrement;
    showLevelBanner(game.level);
    updateHUD();
  }
}

/** Exibe o banner de nível por 1.5 segundos */
function showLevelBanner(level) {
  const banner = document.getElementById('level-banner');
  document.getElementById('level-num').textContent = level;
  banner.classList.remove('hidden');
  clearTimeout(banner._timeout);
  banner._timeout = setTimeout(() => banner.classList.add('hidden'), 1500);
}


// ═══════════════════════════════════════════════════════
//  SEÇÃO 9 — LOOP PRINCIPAL
// ═══════════════════════════════════════════════════════

/** Loop principal do jogo (chamado a cada frame via requestAnimationFrame) */
function gameLoop() {
  if (!game.running) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  applyShake();

  // ── Movimento do jogador ──
  movePlayer();

  // ── Spawn de objetos ──
  game.frameCount++;
  const spawnRate = Math.max(30, CONFIG.spawnInterval - game.level * 5);
  if (game.frameCount % spawnRate === 0) spawnObject();

  // ── Bloqueio com sabre ──
  if (keys.Space && game.blockFrames <= 0) {
    game.blocking    = true;
    game.blockFrames = CONFIG.blockDuration;
  }
  if (game.blockFrames > 0) {
    game.blockFrames--;
    game.blocking = game.blockFrames > 0;
  }

  // ── Atualiza e desenha tudo ──
  updateObjects();
  checkCollisions();

  game.objects.forEach(drawObject);
  drawPlayer();
  updateAndDrawParticles();
  updateAndDrawFloatingTexts();

  // ── Progressão ──
  checkLevelUp();

  ctx.restore();

  game.animId = requestAnimationFrame(gameLoop);
}

/** Move o jogador baseado nas teclas pressionadas */
function movePlayer() {
  if (keys.ArrowLeft) {
    player.x = Math.max(0, player.x - CONFIG.playerSpeed);
  }
  if (keys.ArrowRight) {
    player.x = Math.min(canvas.width - player.width, player.x + CONFIG.playerSpeed);
  }
}


// ═══════════════════════════════════════════════════════
//  SEÇÃO 10 — CONTROLE DE TELAS
// ═══════════════════════════════════════════════════════

/** Mostra apenas a tela solicitada */
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => {
    s.classList.remove('active');
    s.style.display = 'none';
  });
  const target = document.getElementById(id);
  target.style.display = 'flex';
  // Força reflow antes de adicionar a classe para permitir transição
  void target.offsetWidth;
  target.classList.add('active');
}

/** Inicia ou reinicia o jogo */
function startGame() {
  // Reseta estado
  game.running      = false;
  game.score        = 0;
  game.lives        = CONFIG.startLives;
  game.level        = 1;
  game.frameCount   = 0;
  game.objectSpeed  = CONFIG.baseObjectSpeed;
  game.blocking     = false;
  game.blockFrames  = 0;
  game.objects      = [];
  game.particles    = [];

  if (game.animId) cancelAnimationFrame(game.animId);

  showScreen('screen-game');

  // Aguarda a tela renderizar para calcular tamanho correto
  requestAnimationFrame(() => {
    resizeCanvases();
    initPlayer();
    updateHUD();
    game.running = true;
    gameLoop();
  });
}

/** Fim de jogo */
function triggerGameOver() {
  game.running = false;
  cancelAnimationFrame(game.animId);

  // Salva recorde no localStorage
  if (game.score > game.bestScore) {
    game.bestScore = game.score;
    localStorage.setItem('forcerunner_best', game.bestScore);
  }

  document.getElementById('final-score').textContent = game.score;
  document.getElementById('best-score').textContent  = game.bestScore;

  showScreen('screen-gameover');
}


// ═══════════════════════════════════════════════════════
//  SEÇÃO 11 — ENTRADA DO TECLADO
// ═══════════════════════════════════════════════════════

document.addEventListener('keydown', e => {
  if (e.code in keys) {
    e.preventDefault();
    keys[e.code] = true;
  }
});

document.addEventListener('keyup', e => {
  if (e.code in keys) {
    keys[e.code] = false;
  }
});


// ═══════════════════════════════════════════════════════
//  SEÇÃO 12 — EVENTOS DE BOTÕES
// ═══════════════════════════════════════════════════════

document.getElementById('btn-start').addEventListener('click', startGame);
document.getElementById('btn-restart').addEventListener('click', startGame);
document.getElementById('btn-menu').addEventListener('click', () => showScreen('screen-start'));


// ═══════════════════════════════════════════════════════
//  SEÇÃO 13 — INICIALIZAÇÃO
// ═══════════════════════════════════════════════════════

/** Ponto de entrada — executa quando a página carrega */
(function init() {
  // Carrega recorde salvo
  const savedBest = localStorage.getItem('forcerunner_best');
  if (savedBest) game.bestScore = parseInt(savedBest, 10);

  // Configura e anima as estrelas de fundo
  resizeCanvases();
  generateStars();
  animateStars();

  // Exibe tela inicial
  showScreen('screen-start');
})();
