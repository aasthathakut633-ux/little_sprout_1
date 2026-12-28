
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;

// -------------------- GAME UI --------------------

const ui = {
  score: document.getElementById("score"),
  best: document.getElementById("best"),
  water: document.getElementById("water"),
  sun: document.getElementById("sun"),
  leaves: document.getElementById("leaves"),
  mission: document.getElementById("mission"),
  overlay: document.getElementById("overlay"),
  title: document.getElementById("overlayTitle"),
  text: document.getElementById("overlayText"),
  start: document.getElementById("startBtn"),
  toast: document.getElementById("toast")
};

const keys = {
  left: false,
  right: false,
  jump: false
};

// -------------------- GAME VARIABLES --------------------

let player;
let platforms = [];
let items = [];
let hazards = [];
let particles = [];

let cameraX = 0;
let distance = 0;
let score = 0;

let water = 0;
let sun = 0;
let leaves = 0;

let best = Number(localStorage.getItem("sproutBest") || 0);

let speed = 3.2;
let spawnX = 0;

let running = false;
let paused = false;

let lastTime = 0;
let toastTimer = 0;

let shieldTime = 0;
let boostTime = 0;

let jumpWasDown = false;

// New features
let combo = 1;
let comboTimer = 0;

let totalCollected = 0;
let evolutionLevel = 0;

let missionTarget = 5;
let missionProgress = 0;
let missionType = "water";

let biomeIndex = 0;

ui.best.textContent = best;

// -------------------- ENVIRONMENTS --------------------

const biomes = [
  {
    name: "Forgotten Garden",
    sky: "#b9d9b5",
    far: "#8db99a",
    ground: "#668e61"
  },
  {
    name: "Mushroom Woods",
    sky: "#b8c9d9",
    far: "#819db2",
    ground: "#587d72"
  },
  {
    name: "Sunset Rooftops",
    sky: "#edc3a0",
    far: "#c78d83",
    ground: "#7e7770"
  },
  {
    name: "Moonlit Garden",
    sky: "#344c68",
    far: "#536e83",
    ground: "#405d58"
  }
];

// -------------------- HELPER FUNCTIONS --------------------

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function choose(array) {
  return array[Math.floor(Math.random() * array.length)];
}

function showToast(message) {
  ui.toast.textContent = message;
  ui.toast.classList.add("show");
  toastTimer = 1.5;
}

function puff(x, y, color, count = 5) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x,
      y,
      vx: rand(-2, 2),
      vy: rand(-3, 0),
      life: rand(0.35, 0.7),
      color
    });
  }
}

// -------------------- RESET GAME --------------------

function resetGame() {
  player = {
    x: 110,
    y: 300,
    vx: 0,
    vy: 0,
    w: 30,
    h: 42,
    onGround: false,
    invuln: 0
  };

  platforms = [
    { x: 0, y: 465, w: 430, h: 100 }
  ];

  items = [];
  hazards = [];
  particles = [];

  cameraX = 0;
  distance = 0;
  score = 0;

  water = 0;
  sun = 0;
  leaves = 0;

  speed = 3.2;
  spawnX = 430;

  shieldTime = 0;
  boostTime = 0;

  combo = 1;
  comboTimer = 0;

  totalCollected = 0;
  evolutionLevel = 0;

  missionTarget = 5;
  missionProgress = 0;
  missionType = "water";

  biomeIndex = 0;
  jumpWasDown = false;

  for (let i = 0; i < 8; i++) {
    generateChunk();
  }

  updateHUD();
}

// -------------------- ENDLESS WORLD GENERATION --------------------

function generateChunk() {
  const difficulty = Math.min(1, distance / 6500);

  const gap = rand(75, 125 + difficulty * 35);

  const width = rand(150, 270 - difficulty * 35);

  const y = rand(335, 430);

  const x = spawnX + gap;

  platforms.push({
    x,
    y,
    w: width,
    h: 18
  });

  // Generate collectibles

  const count = 1 + Math.floor(Math.random() * 3);

  for (let i = 0; i < count; i++) {
    const random = Math.random();

    let itemType;

    if (random < 0.38) {
      itemType = "water";
    } else if (random < 0.72) {
      itemType = "sun";
    } else {
      itemType = "leaf";
    }

    items.push({
      x: x + 30 + i * 34,
      y: y - rand(42, 92),
      r: 10,
      type: itemType,
      phase: rand(0, 6.28),
      taken: false
    });
  }

  // Generate hazards

  if (Math.random() < 0.28 + difficulty * 0.22) {
    hazards.push({
      x: x + width * rand(0.45, 0.8),
      y: y - 22,
      r: 14,
      phase: rand(0, 6.28),
      type: Math.random() < 0.5 ? "thorn" : "bug"
    });
  }

  spawnX = x + width;
}

// -------------------- SCORE AND HUD --------------------

function updateHUD() {
  ui.score.textContent = Math.floor(score);
  ui.best.textContent = best;

  ui.water.textContent = water;
  ui.sun.textContent = sun;
  ui.leaves.textContent = leaves;

  ui.mission.textContent =
    `Mission: collect ${missionTarget - missionProgress} ${missionType}`;
}

// -------------------- COMBO SYSTEM --------------------

function collectCombo() {
  combo = Math.min(combo + 1, 5);
  comboTimer = 2.5;

  const bonus = combo * 10;

  score += bonus;

  if (combo >= 3) {
    showToast(`🔥 ${combo}x COMBO! +${bonus} points`);
  }
}

function updateCombo(dt) {
  if (comboTimer > 0) {
    comboTimer -= dt;
  } else {
    combo = 1;
  }
}

// -------------------- PLANT EVOLUTION --------------------

function updateEvolution() {
  const oldLevel = evolutionLevel;

  evolutionLevel = Math.min(3, Math.floor(leaves / 5));

  const stages = [
    "Tiny Sprout",
    "Growing Plant",
    "Strong Plant",
    "Magical Flower"
  ];

  if (evolutionLevel > oldLevel) {
    showToast("🌟 Your plant evolved into " + stages[evolutionLevel] + "!");
    score += 100;
    puff(player.x, player.y, "#f6e99b", 18);
  }
}

// -------------------- MISSION SYSTEM --------------------

function completeMission() {
  score += 150;

  missionProgress = 0;
  missionTarget += 5;

  const types = ["water", "sunlight", "leaves"];

  const currentIndex = types.indexOf(missionType);

  missionType = types[(currentIndex + 1) % types.length];

  showToast("⭐ Mission completed! +150 points!");

  updateHUD();
}

function updateMission(itemType) {
  if (itemType === "water" && missionType === "water") {
    missionProgress++;
  }

  if (itemType === "sun" && missionType === "sunlight") {
    missionProgress++;
  }

  if (itemType === "leaf" && missionType === "leaves") {
    missionProgress++;
  }

  if (missionProgress >= missionTarget) {
    completeMission();
  }
}

// -------------------- PLAYER MOVEMENT --------------------

function jump() {
  if (player.onGround) {
    player.vy = -12.8;
    player.onGround = false;

    puff(
      player.x + player.w / 2,
      player.y + player.h,
      "#fff1c4",
      5
    );
  }
}

// -------------------- SPECIAL GROW POWER --------------------

function growBoost() {
  if (!running || paused) return;

  if (leaves < 3) {
    showToast("Collect 3 magical leaves first!");
    return;
  }

  leaves -= 3;

  boostTime = 4.5;
  shieldTime = Math.max(shieldTime, 2.2);

  player.vy = Math.min(player.vy, -5);

  showToast("🌿 GROW POWER ACTIVATED!");

  updateHUD();
}

// -------------------- COLLECTIBLES --------------------

function collectItem(item) {
  item.taken = true;

  totalCollected++;

  collectCombo();

  if (item.type === "water") {
    water++;
    score += 20;
    showToast("💧 Water collected!");
  }

  if (item.type === "sun") {
    sun++;
    score += 20;
    showToast("☀️ Sunshine collected!");
  }

  if (item.type === "leaf") {
    leaves++;
    score += 30;

    showToast("🍃 Magical leaf collected!");

    updateEvolution();
  }

  updateMission(item.type);

  puff(
    item.x,
    item.y,
    "#fff3b0",
    8
  );

  updateHUD();
}

// -------------------- HAZARDS --------------------

function hitPlayer() {
  if (player.invuln > 0 || shieldTime > 0) {
    return;
  }

  player.invuln = 1.3;

  score = Math.max(0, score - 35);

  player.vx = -3;
  player.vy = -5;

  showToast("Ouch! Avoid the obstacles!");
}

// -------------------- UPDATE GAME --------------------

function update(dt) {
  if (!running || paused) return;

  const step = Math.min(dt, 0.033) * 60;

  // Endless distance and difficulty

  distance += speed * step;

  speed = Math.min(7.5, 3.2 + distance / 4200);

  if (boostTime > 0) {
    boostTime -= dt;
  }

  if (shieldTime > 0) {
    shieldTime -= dt;
  }

  if (player.invuln > 0) {
    player.invuln -= dt;
  }

  // Combo timer

  updateCombo(dt);

  // Passive score

  score += 0.12 * step + speed * 0.04 * step;

  // Environment changes

  if (distance > 2200) biomeIndex = 1;
  if (distance > 4800) biomeIndex = 2;
  if (distance > 7600) biomeIndex = 3;

  if (distance > 9800) {
    biomeIndex = Math.floor(distance / 3000) % 4;
  }

  // Player movement

  player.vx =
    (keys.right ? 4.2 : 0) -
    (keys.left ? 4.2 : 0);

  if (keys.jump && !jumpWasDown) {
    jump();
  }

  jumpWasDown = keys.jump;

  const boostSpeed = boostTime > 0 ? 1.5 : 1;

  player.x += (speed * boostSpeed + player.vx) * step;

  player.vy += 0.58 * step;
  player.y += player.vy * step;

  player.onGround = false;

  // Platform collision

  for (const p of platforms) {
    if (
      player.x + player.w > p.x &&
      player.x < p.x + p.w &&
      player.y + player.h >= p.y &&
      player.y + player.h <= p.y + 20 &&
      player.vy >= 0
    ) {
      player.y = p.y - player.h;
      player.vy = 0;
      player.onGround = true;
    }
  }

  // Collectibles

  for (const item of items) {
    if (item.taken) continue;

    item.phase += dt * 3;

    const ix = item.x + Math.sin(item.phase) * 3;
    const iy = item.y + Math.cos(item.phase) * 5;

    const dx = player.x + player.w / 2 - ix;
    const dy = player.y + player.h / 2 - iy;

    if (Math.hypot(dx, dy) < 25) {
      collectItem(item);
    }
  }

  // Hazards

  for (const h of hazards) {
    h.phase += dt * 3;

    const hy = h.y + Math.sin(h.phase) * 7;

    const dx = player.x + player.w / 2 - h.x;
    const dy = player.y + player.h / 2 - hy;

    if (Math.hypot(dx, dy) < 27) {
      hitPlayer();
    }
  }

  // Falling off the world

  if (player.y > H + 100) {
    endGame("You fell off the path!");
    return;
  }

  // Camera follows player

  if (player.x - cameraX > W * 0.58) {
    cameraX = player.x - W * 0.58;
  }

  // Generate new world ahead

  while (spawnX < cameraX + W + 500) {
    generateChunk();
  }

  // Remove old objects to keep memory usage low

  platforms = platforms.filter(
    p => p.x + p.w > cameraX - 160
  );

  items = items.filter(
    i => i.x > cameraX - 100 && !i.taken
  );

  hazards = hazards.filter(
    h => h.x > cameraX - 100
  );

  // Particles

  for (const p of particles) {
    p.x += p.vx * step;
    p.y += p.vy * step;

    p.vy += 0.12 * step;
    p.life -= dt;
  }

  particles = particles.filter(p => p.life > 0);

  // Toast message timer

  if (toastTimer > 0) {
    toastTimer -= dt;

    if (toastTimer <= 0) {
      ui.toast.classList.remove("show");
    }
  }

  updateHUD();
}

// -------------------- BACKGROUND --------------------

function drawBackground() {
  const b = biomes[biomeIndex];

  const grad = ctx.createLinearGradient(0, 0, 0, H);

  grad.addColorStop(0, b.sky);
  grad.addColorStop(1, "#e8e5c6");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Distant hills

  ctx.fillStyle = b.far;

  for (let i = 0; i < 6; i++) {
    const x =
      ((i * 230 - cameraX * 0.18) % 1300 + 1300) % 1300 - 120;

    ctx.beginPath();
    ctx.ellipse(x, 390, 170, 90, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  // Clouds and night stars

  for (let i = 0; i < 7; i++) {
    const x =
      ((i * 190 - cameraX * 0.08) % 1200 + 1200) % 1200 - 80;

    if (biomeIndex === 3) {
      ctx.fillStyle = "#f5f1c8";

      ctx.beginPath();
      ctx.arc(x, 65 + (i % 3) * 28, 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = "#ffffff88";

      ctx.beginPath();
      ctx.arc(x, 75 + (i % 3) * 25, 17, 0, Math.PI * 2);
      ctx.arc(x + 20, 70 + (i % 3) * 25, 22, 0, Math.PI * 2);
      ctx.arc(x + 43, 77 + (i % 3) * 25, 15, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Background trees

  for (let i = 0; i < 12; i++) {
    const x =
      ((i * 105 - cameraX * 0.35) % 1200 + 1200) % 1200 - 60;

    ctx.fillStyle =
      biomeIndex === 3 ? "#263f4d" : "#547b5d";

    ctx.fillRect(x, 335, 8, 70);

    ctx.beginPath();
    ctx.arc(x + 4, 326, 25, 0, Math.PI * 2);
    ctx.fill();
  }
}

// -------------------- DRAW PLATFORMS --------------------

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawPlatform(p) {
  const x = p.x - cameraX;

  ctx.fillStyle = biomes[biomeIndex].ground;

  roundRect(x, p.y, p.w, p.h, 8);
  ctx.fill();

  ctx.fillStyle = "#a7c77d";

  roundRect(x, p.y - 5, p.w, 9, 6);
  ctx.fill();

  for (let i = 12; i < p.w - 8; i += 26) {
    ctx.strokeStyle = "#d2dfa0";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(x + i, p.y - 3);
    ctx.lineTo(x + i - 3, p.y - 10);
    ctx.stroke();
  }
}

// -------------------- DRAW EVOLVED PLAYER --------------------

function drawPlayer() {
  const x = player.x - cameraX;
  const y = player.y;

  if (
    player.invuln > 0 &&
    Math.floor(performance.now() / 90) % 2 === 0
  ) {
    return;
  }

  // Shield effect

  if (shieldTime > 0) {
    ctx.strokeStyle = "#fff2a6";
    ctx.lineWidth = 4;

    ctx.beginPath();
    ctx.arc(x + 15, y + 21, 31, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Plant body

  const bodyColors = [
    "#62ad67",
    "#4fbd73",
    "#3caa78",
    "#d28ac2"
  ];

  ctx.fillStyle = bodyColors[evolutionLevel];

  roundRect(x + 5, y + 12, 22, 27, 10);
  ctx.fill();

  // Leaves on head

  ctx.fillStyle = "#3d965b";

  ctx.beginPath();
  ctx.ellipse(x + 17, y + 1, 7, 14, -0.65, 0, Math.PI * 2);
  ctx.fill();

  if (evolutionLevel >= 1) {
    ctx.beginPath();
    ctx.ellipse(x + 5, y + 12, 7, 13, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  if (evolutionLevel >= 2) {
    ctx.beginPath();
    ctx.ellipse(x + 28, y + 12, 7, 13, -0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Flower petals at highest evolution

  if (evolutionLevel >= 3) {
    ctx.fillStyle = "#f5b4d7";

    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 2 / 5;

      ctx.beginPath();
      ctx.arc(
        x + 17 + Math.cos(angle) * 10,
        y - 7 + Math.sin(angle) * 10,
        6,
        0,
        Math.PI * 2
      );

      ctx.fill();
    }

    ctx.fillStyle = "#ffe68a";
    ctx.beginPath();
    ctx.arc(x + 17, y - 7, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eyes

  ctx.fillStyle = "#fff8df";

  ctx.beginPath();
  ctx.arc(x + 12, y + 23, 3, 0, Math.PI * 2);
  ctx.arc(x + 22, y + 23, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#294535";

  ctx.beginPath();
  ctx.arc(x + 13, y + 23, 1.5, 0, Math.PI * 2);
  ctx.arc(x + 23, y + 23, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Smile

  ctx.strokeStyle = "#315c3e";
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.arc(x + 17, y + 28, 4, 0.1, Math.PI - 0.1);
  ctx.stroke();

  // Feet

  ctx.fillStyle = "#77533c";

  ctx.fillRect(x + 5, y + 37, 8, 5);
  ctx.fillRect(x + 20, y + 37, 8, 5);
}

// -------------------- DRAW GAME --------------------

function draw() {
  drawBackground();

  // Platforms

  for (const p of platforms) {
    drawPlatform(p);
  }

  // Collectibles

  for (const item of items) {
    const x = item.x - cameraX;
    const y = item.y + Math.cos(item.phase) * 5;

    ctx.font = "22px serif";
    ctx.textAlign = "center";

    const emoji =
      item.type === "water" ? "💧" :
      item.type === "sun" ? "☀️" : "🍃";

    ctx.fillText(emoji, x, y + 8);
  }

  // Hazards

  for (const h of hazards) {
    const x = h.x - cameraX;
    const y = h.y + Math.sin(h.phase) * 7;

    ctx.font = "26px serif";
    ctx.textAlign = "center";

    ctx.fillText(
      h.type === "thorn" ? "🌵" : "🐛",
      x,
      y + 8
    );
  }

  // Particles

  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life);

    ctx.fillStyle = p.color;

    ctx.beginPath();
    ctx.arc(p.x - cameraX, p.y, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
  }

  // Player

  drawPlayer();

  // Distance bar

  ctx.fillStyle = "#173b2b88";
  ctx.fillRect(18, 16, 180, 8);

  ctx.fillStyle = "#f9e49a";
  ctx.fillRect(18, 16, Math.min(180, distance / 60), 8);

  ctx.fillStyle =
    biomeIndex === 3 ? "#fff8d8" : "#244d37";

  ctx.font = "bold 13px Nunito, sans-serif";
  ctx.textAlign = "left";

  ctx.fillText(
    `${biomes[biomeIndex].name} • ${Math.floor(distance / 10)} m`,
    18,
    40
  );

  // Combo display

  ctx.textAlign = "right";
  ctx.font = "bold 16px Nunito";

  ctx.fillStyle = combo >= 3 ? "#e07832" : "#244d37";

  ctx.fillText(
    `Combo: ${combo}x`,
    W - 20,
    55
  );

  // Evolution display

  const stages = [
    "Tiny Sprout",
    "Growing Plant",
    "Strong Plant",
    "Magical Flower"
  ];

  ctx.fillStyle =
    biomeIndex === 3 ? "#fff8d8" : "#244d37";

  ctx.fillText(
    `Evolution: ${stages[evolutionLevel]}`,
    W - 20,
    80
  );

  // Boost display

  if (boostTime > 0) {
    ctx.fillStyle = "#fff2a6";

    ctx.fillText(
      "GROW BOOST!",
      W - 20,
      105
    );
  }
}

// -------------------- GAME OVER --------------------

function endGame(reason) {
  running = false;

  if (score > best) {
    best = Math.floor(score);

    localStorage.setItem("sproutBest", best);
  }

  ui.title.textContent = "Adventure over!";

  ui.text.textContent =
    `${reason} You travelled ${Math.floor(distance / 10)} m and scored ${Math.floor(score)} points. Your best score is ${best}. Ready for another run?`;

  ui.start.textContent = "Play again";

  ui.overlay.classList.remove("hidden");

  updateHUD();
}

// -------------------- START GAME --------------------

function startGame() {
  resetGame();

  running = true;
  paused = false;

  ui.overlay.classList.add("hidden");

  lastTime = performance.now();

  requestAnimationFrame(loop);
}

// -------------------- GAME LOOP --------------------

function loop(now) {
  if (!running || paused) return;

  const dt = (now - lastTime) / 1000;

  lastTime = now;

  update(dt);
  draw();

  if (running && !paused) {
    requestAnimationFrame(loop);
  }
}

// -------------------- PAUSE GAME --------------------

function togglePause() {
  if (!running) return;

  paused = !paused;

  if (paused) {
    ui.title.textContent = "Paused";

    ui.text.textContent =
      "Take a little break. Your garden adventure is waiting.";

    ui.start.textContent = "Resume";

    ui.overlay.classList.remove("hidden");
  } else {
    ui.overlay.classList.add("hidden");

    lastTime = performance.now();

    requestAnimationFrame(loop);
  }
}

// -------------------- KEYBOARD CONTROLS --------------------

window.addEventListener("keydown", e => {
  if (
    ["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(e.code)
  ) {
    e.preventDefault();
  }

  if (e.code === "ArrowLeft" || e.code === "KeyA") {
    keys.left = true;
  }

  if (e.code === "ArrowRight" || e.code === "KeyD") {
    keys.right = true;
  }

  if (
    e.code === "Space" ||
    e.code === "ArrowUp" ||
    e.code === "KeyW"
  ) {
    keys.jump = true;
  }

  if (e.code === "KeyE") {
    growBoost();
  }

  if (e.code === "KeyP") {
    togglePause();
  }
});

window.addEventListener("keyup", e => {
  if (e.code === "ArrowLeft" || e.code === "KeyA") {
    keys.left = false;
  }

  if (e.code === "ArrowRight" || e.code === "KeyD") {
    keys.right = false;
  }

  if (
    e.code === "Space" ||
    e.code === "ArrowUp" ||
    e.code === "KeyW"
  ) {
    keys.jump = false;
  }
});

// -------------------- MOBILE CONTROLS --------------------

function bindHold(id, key) {
  const button = document.getElementById(id);

  const down = e => {
    e.preventDefault();
    keys[key] = true;
  };

  const up = e => {
    e.preventDefault();
    keys[key] = false;
  };

  button.addEventListener("pointerdown", down);

  ["pointerup", "pointerleave", "pointercancel"].forEach(event => {
    button.addEventListener(event, up);
  });
}

bindHold("leftBtn", "left");
bindHold("rightBtn", "right");
bindHold("jumpBtn", "jump");

document.getElementById("growBtn").addEventListener(
  "click",
  growBoost
);

// -------------------- BUTTON EVENTS --------------------

ui.start.addEventListener("click", () => {
  if (running && paused) {
    paused = false;

    ui.overlay.classList.add("hidden");

    lastTime = performance.now();

    requestAnimationFrame(loop);
  } else {
    startGame();
  }
});

// -------------------- INITIALIZE --------------------

resetGame();
draw();
