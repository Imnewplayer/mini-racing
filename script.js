
(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const canvas = $("game");
  const ctx = canvas.getContext("2d");

  const W = canvas.width;
  const H = canvas.height;

  const skins = [
    { name: "Blue Neon", color: "#08cfff", price: 0 },
    { name: "Red Fury", color: "#ff303d", price: 100 },
    { name: "Golden Racer", color: "#ffc928", price: 250 },
    { name: "Purple Storm", color: "#ad58ff", price: 500 },
    { name: "Shadow Black", color: "#777e91", price: 1000 }
  ];

  function readNumber(key, fallback) {
    const n = Number(localStorage.getItem(key));
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  }

  let coins = readNumber("mrCoins", 0);
  let best = readNumber("mrBest", 0);

  let unlocked;
  try {
    unlocked = JSON.parse(localStorage.getItem("mrUnlocked") || "[0]");
    if (!Array.isArray(unlocked)) unlocked = [0];
  } catch {
    unlocked = [0];
  }

  unlocked = unlocked.filter(i =>
    Number.isInteger(i) && i >= 0 && i < skins.length
  );

  if (!unlocked.includes(0)) unlocked.push(0);

  let selected = readNumber("mrSelected", 0);
  if (!unlocked.includes(selected)) selected = 0;

  let running = false;
  let paused = false;
  let animationId = 0;
  let lastTime = 0;
  let score = 0;
  let speed = 4;
  let roadOffset = 0;
  let enemyTimer = 0;
  let coinTimer = 0;
  let playerX = 210;
  let enemies = [];
  let pickups = [];
  let leftPressed = false;
  let rightPressed = false;

  // ---------------- AUDIO ----------------

  let audio = null;
  let musicEnabled = true;
  let musicTimer = null;
  let musicStep = 0;

  const melody = [
    392, 440, 523, 440,
    349, 392, 523, 587,
    523, 440, 392, 330,
    349, 392, 440, 523
  ];

  function getAudio() {
    if (!audio) {
      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;

      if (!AudioContextClass) return null;
      audio = new AudioContextClass();
    }

    if (audio.state === "suspended") audio.resume();
    return audio;
  }

  function tone(freq, duration = 0.12, type = "sine", volume = 0.05) {
    const ac = getAudio();
    if (!ac) return;

    const oscillator = ac.createOscillator();
    const gain = ac.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(freq, ac.currentTime);

    gain.gain.setValueAtTime(volume, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      ac.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(ac.destination);

    oscillator.start();
    oscillator.stop(ac.currentTime + duration);
  }

  function startMusic() {
    if (!musicEnabled || musicTimer) return;

    getAudio();
    if (!audio) return;

    musicTimer = setInterval(() => {
      if (!musicEnabled || paused || !running) return;

      const note = melody[musicStep % melody.length];
      tone(note, 0.2, "triangle", 0.025);
      musicStep++;
    }, 260);

    $("musicBtn").textContent = "🎵 MUSIC: ON";
  }

  function stopMusic() {
    if (musicTimer) clearInterval(musicTimer);
    musicTimer = null;
  }

  function toggleMusic() {
    musicEnabled = !musicEnabled;

    if (musicEnabled) {
      startMusic();
    } else {
      stopMusic();
      $("musicBtn").textContent = "🔇 MUSIC: OFF";
    }
  }

  function playCoinSound() {
    tone(880, 0.09, "sine", 0.07);
    setTimeout(() => tone(1175, 0.12, "sine", 0.06), 80);
  }

  function playCrashSound() {
    tone(130, 0.35, "sawtooth", 0.09);
    setTimeout(() => tone(75, 0.4, "square", 0.05), 100);
  }

  // ---------------- STORAGE ----------------

  function save() {
    localStorage.setItem("mrCoins", coins);
    localStorage.setItem("mrBest", best);
    localStorage.setItem("mrUnlocked", JSON.stringify(unlocked));
    localStorage.setItem("mrSelected", selected);
  }

  function updateMenuStats() {
    $("menuCoins").textContent = coins;
    $("menuBest").textContent = best;
    $("shopCoins").textContent = coins;
  }

  // ---------------- SCREENS ----------------

  const screens = [
    $("menuScreen"),
    $("gameScreen"),
    $("shopScreen"),
    $("garageScreen"),
    $("gameOver")
  ];

  function showScreen(target) {
    screens.forEach(screen => screen.classList.add("hidden"));
    target.classList.remove("hidden");
    updateMenuStats();
  }

  // ---------------- SHOP ----------------

  function renderShop() {
    const area = $("shopItems");
    area.innerHTML = "";
    $("shopCoins").textContent = coins;

    skins.forEach((skin, index) => {
      const owned = unlocked.includes(index);
      const button = document.createElement("button");

      button.style.borderColor = skin.color;
      button.textContent = owned
        ? skin.name + " — OWNED"
        : skin.name + " — " + skin.price + " COINS";

      button.addEventListener("click", () => {
        if (owned) {
          selected = index;
          save();
          renderShop();
          return;
        }

        if (coins < skin.price) {
          alert("Not enough coins!");
          return;
        }

        coins -= skin.price;
        unlocked.push(index);
        selected = index;
        save();
        renderShop();
      });

      area.appendChild(button);
    });
  }

  function renderGarage() {
    const area = $("garageItems");
    area.innerHTML = "";

    skins.forEach((skin, index) => {
      if (!unlocked.includes(index)) return;

      const button = document.createElement("button");
      button.style.borderColor = skin.color;
      button.textContent =
        (selected === index ? "✓ " : "") + skin.name;

      button.addEventListener("click", () => {
        selected = index;
        save();
        renderGarage();
      });

      area.appendChild(button);
    });
  }

  // ---------------- PERSPECTIVE ROAD ----------------

  function roadWidth(t) {
    return 105 + 275 * t;
  }

  function roadLeft(t) {
    return W / 2 - roadWidth(t) / 2;
  }

  function laneX(lane, t) {
    return W / 2 + (lane - 1) * roadWidth(t) * 0.29;
  }

  function drawRoad() {
    const horizon = 160;

    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#101e3b");
    sky.addColorStop(0.28, "#283b50");
    sky.addColorStop(1, "#111b20");

    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Distant city buildings
    for (let i = 0; i < 16; i++) {
      const x = i * 29 - 5;
      const height = 30 + ((i * 37) % 80);

      ctx.fillStyle = i % 2 ? "#17263a" : "#1d3046";
      ctx.fillRect(x, horizon - height, 24, height);

      for (let j = 0; j < 3; j++) {
        ctx.fillStyle = "#ffdc7a55";
        ctx.fillRect(x + 5 + j * 6, horizon - height + 12, 3, 5);
      }
    }

    // Road surface
    ctx.beginPath();
    ctx.moveTo(roadLeft(0), horizon);
    ctx.lineTo(W - roadLeft(0), horizon);
    ctx.lineTo(W - roadLeft(1), H);
    ctx.lineTo(roadLeft(1), H);
    ctx.closePath();

    const roadGradient = ctx.createLinearGradient(0, horizon, 0, H);
    roadGradient.addColorStop(0, "#454b56");
    roadGradient.addColorStop(1, "#171a22");
    ctx.fillStyle = roadGradient;
    ctx.fill();

    // Road edges
    ctx.strokeStyle = "#e4f8ff";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(roadLeft(0), horizon);
    ctx.lineTo(roadLeft(1), H);
    ctx.moveTo(W - roadLeft(0), horizon);
    ctx.lineTo(W - roadLeft(1), H);
    ctx.stroke();

    // Red and white edge strips
    for (let i = 0; i < 16; i++) {
      const t1 = ((i / 16 + roadOffset / 650) % 1);
      const t2 = Math.min(1, t1 + 0.035);
      const y1 = horizon + t1 * (H - horizon);
      const y2 = horizon + t2 * (H - horizon);

      ctx.strokeStyle = i % 2 ? "#ffffff" : "#ff405b";
      ctx.lineWidth = 3 + t1 * 5;
      ctx.beginPath();
      ctx.moveTo(roadLeft(t1), y1);
      ctx.lineTo(roadLeft(t2), y2);
      ctx.moveTo(W - roadLeft(t1), y1);
      ctx.lineTo(W - roadLeft(t2), y2);
      ctx.stroke();
    }

    // Lane markings
    for (let lane = 1; lane <= 2; lane++) {
      for (let i = 0; i < 13; i++) {
        const t = ((i / 13 + roadOffset / 700) % 1);
        const t2 = Math.min(1, t + 0.045);

        const y1 = horizon + t * (H - horizon);
        const y2 = horizon + t2 * (H - horizon);
        const x1 = W / 2 + (lane - 1.5) * roadWidth(t) / 3;
        const x2 = W / 2 + (lane - 1.5) * roadWidth(t2) / 3;

        ctx.strokeStyle = "#ffffffbb";
        ctx.lineWidth = 1 + t * 5;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    }

    // Road glow
    ctx.fillStyle = "#00dfff0c";
    ctx.fillRect(0, horizon, W, H - horizon);
  }

  // ---------------- CAR DRAWING ----------------

  function polygon(points, color) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);

    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i][0], points[i][1]);
    }

    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function drawCar(x, y, color, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Shadow
    ctx.fillStyle = "#00000088";
    ctx.beginPath();
    ctx.ellipse(0, 10, 35, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wheels
    ctx.fillStyle = "#080a10";
    ctx.fillRect(-30, -20, 10, 36);
    ctx.fillRect(20, -20, 10, 36);

    // Body sides
    polygon([
      [-25, -39], [25, -39], [31, 18],
      [20, 31], [-20, 31], [-31, 18]
    ], "#090d16");

    // Main body
    const bodyGradient = ctx.createLinearGradient(-28, 0, 28, 0);
    bodyGradient.addColorStop(0, "#ffffff44");
    bodyGradient.addColorStop(0.2, color);
    bodyGradient.addColorStop(0.8, color);
    bodyGradient.addColorStop(1, "#00000088");

    polygon([
      [-24, -40], [24, -40], [27, 13],
      [18, 29], [-18, 29], [-27, 13]
    ], bodyGradient);

    // Hood shine
    polygon([
      [-19, -35], [19, -35], [17, -10], [-17, -10]
    ], "#ffffff22");

    // Windshield
    polygon([
      [-17, -7], [17, -7], [14, 9], [-14, 9]
    ], "#a9e8ff");

    polygon([
      [-15, -5], [0, -5], [0, 7], [-13, 7]
    ], "#ffffff55");

    // Roof
    polygon([
      [-14, 10], [14, 10], [18, 22], [-18, 22]
    ], "#101827");

    // Headlights
    ctx.fillStyle = "#fff7b0";
    ctx.shadowColor = "#fff0a0";
    ctx.shadowBlur = 12;
    ctx.fillRect(-19, -36, 9, 5);
    ctx.fillRect(10, -36, 9, 5);
    ctx.shadowBlur = 0;

    // Rear lights
    ctx.fillStyle = "#ff243c";
    ctx.fillRect(-19, 25, 8, 4);
    ctx.fillRect(11, 25, 8, 4);

    // Spoiler
    ctx.fillStyle = "#090d16";
    ctx.fillRect(-24, -43, 48, 5);

    ctx.restore();
  }

  function drawCoin(c) {
    ctx.save();
    ctx.translate(c.x, c.y);

    ctx.shadowColor = "#ffd700";
    ctx.shadowBlur = 15;

    const gradient = ctx.createRadialGradient(-3, -4, 2, 0, 0, 17);
    gradient.addColorStop(0, "#fff7ad");
    gradient.addColorStop(0.5, "#ffd700");
    gradient.addColorStop(1, "#b36b00");

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#8a5400";
    ctx.font = "bold 15px Arial";
    ctx.textAlign = "center";
    ctx.fillText("$", 0, 5);

    ctx.restore();
  }

  // ---------------- GAME ----------------

  function startGame() {
    cancelAnimationFrame(animationId);

    getAudio();

    playerX = 210;
    enemies = [];
    pickups = [];
    score = 0;
    speed = 4;
    roadOffset = 0;
    enemyTimer = 0;
    coinTimer = 0;
    lastTime = 0;
    leftPressed = false;
    rightPressed = false;
    running = true;
    paused = false;

    $("pauseBtn").textContent = "Ⅱ";
    showScreen($("gameScreen"));
    startMusic();

    animationId = requestAnimationFrame(gameLoop);
  }

  function spawnEnemy() {
    const lane = Math.floor(Math.random() * 3);
    enemies.push({
      lane,
      y: 175,
      color: ["#ff354e", "#f5a623", "#9b65ff", "#e6edf7"][
        Math.floor(Math.random() * 4)
      ]
    });
  }

  function spawnCoin() {
    const lane = Math.floor(Math.random() * 3);
    pickups.push({ lane, y: 175 });
  }

  function projectObject(lane, y) {
    const t = Math.max(0, Math.min(1, (y - 160) / (H - 160)));
    return {
      x: laneX(lane, t),
      scale: 0.25 + t * 0.85
    };
  }

  function update(dt) {
    const f = Math.min(dt / 16.67, 2);

    if (leftPressed) playerX -= 5.5 * f;
    if (rightPressed) playerX += 5.5 * f;

    playerX = Math.max(75, Math.min(345, playerX));

    score += f;
    speed = 4 + Math.min(score / 350, 7);
    roadOffset += speed * f * 4;

    enemyTimer += dt;
    coinTimer += dt;

    if (enemyTimer > Math.max(500, 1250 - score * 1.3)) {
      spawnEnemy();
      enemyTimer = 0;
    }

    if (coinTimer > 1100) {
      spawnCoin();
      coinTimer = 0;
    }

    enemies.forEach(e => {
      e.y += speed * f * 1.3;

      const projected = projectObject(e.lane, e.y);

      if (
        e.y > 550 &&
        e.y < 665 &&
        Math.abs(projected.x - playerX) < 43
      ) {
        endGame();
      }
    });

    pickups.forEach(c => {
      c.y += speed * f * 1.3;

      const projected = projectObject(c.lane, c.y);

      if (
        !c.collected &&
        c.y > 550 &&
        c.y < 665 &&
        Math.abs(projected.x - playerX) < 38
      ) {
        c.collected = true;
        coins += 10;
        save();
        playCoinSound();
      }
    });

    enemies = enemies.filter(e => e.y < H + 100);
    pickups = pickups.filter(c => c.y < H + 100 && !c.collected);

    $("score").textContent = Math.floor(score);
    $("coins").textContent = coins;
  }

  function draw() {
    drawRoad();

    // Draw traffic and coins
    enemies.forEach(e => {
      const p = projectObject(e.lane, e.y);
      drawCar(p.x, e.y, e.color, p.scale);
    });

    pickups.forEach(c => {
      const p = projectObject(c.lane, c.y);
      drawCoin({ x: p.x, y: c.y });
    });

    // Player car
    drawCar(playerX, 590, skins[selected].color, 1.08);

    // Speed lines
    if (speed > 7) {
      ctx.strokeStyle = "#ffffff35";
      ctx.lineWidth = 2;

      for (let i = 0; i < 8; i++) {
        const x = (i * 61 + 20) % W;
        const y = (i * 97 + roadOffset * 3) % H;

        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 22);
        ctx.stroke();
      }
    }
  }

  function gameLoop(time) {
    if (!running || paused) return;

    const dt = lastTime ? time - lastTime : 16.67;
    lastTime = time;

    update(dt);

    if (!running) return;

    draw();
    animationId = requestAnimationFrame(gameLoop);
  }

  function endGame() {
    if (!running) return;

    running = false;
    cancelAnimationFrame(animationId);
    playCrashSound();

    best = Math.max(best, Math.floor(score));
    save();
    stopMusic();

    $("finalScore").textContent = Math.floor(score);
    $("finalCoins").textContent = coins;

    showScreen($("gameOver"));
  }

  function togglePause() {
    if (!running) return;

    paused = !paused;

    if (paused) {
      cancelAnimationFrame(animationId);
      $("pauseBtn").textContent = "▶";
    } else {
      $("pauseBtn").textContent = "Ⅱ";
      lastTime = 0;
      animationId = requestAnimationFrame(gameLoop);
    }
  }

  // ---------------- CONTROLS ----------------

  function holdButton(id, direction) {
    const button = $(id);

    button.addEventListener("pointerdown", event => {
      event.preventDefault();
      if (direction === "left") leftPressed = true;
      else rightPressed = true;
    });

    function release() {
      if (direction === "left") leftPressed = false;
      else rightPressed = false;
    }

    ["pointerup", "pointercancel", "pointerleave"].forEach(event => {
      button.addEventListener(event, release);
    });
  }

  holdButton("left", "left");
  holdButton("right", "right");

  document.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
      leftPressed = true;
    }

    if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
      rightPressed = true;
    }
  });

  document.addEventListener("keyup", event => {
    if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
      leftPressed = false;
    }

    if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
      rightPressed = false;
    }
  });

  // ---------------- BUTTONS ----------------

  $("playBtn").addEventListener("click", startGame);

  $("shopBtn").addEventListener("click", () => {
    renderShop();
    showScreen($("shopScreen"));
  });

  $("garageBtn").addEventListener("click", () => {
    renderGarage();
    showScreen($("garageScreen"));
  });

  $("backShop").addEventListener("click", () => showScreen($("menuScreen")));
  $("backGarage").addEventListener("click", () => showScreen($("menuScreen")));

  $("retryBtn").addEventListener("click", startGame);
  $("menuBtn").addEventListener("click", () => {
    stopMusic();
    showScreen($("menuScreen"));
  });

  $("pauseBtn").addEventListener("click", togglePause);
  $("musicBtn").addEventListener("click", toggleMusic);

  // ---------------- START ----------------

  updateMenuStats();
  showScreen($("menuScreen"));
})();
