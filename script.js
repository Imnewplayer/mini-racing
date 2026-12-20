
(() => {
  "use strict";

  // MINI CAR RACING - CREATED BY 425

  const $ = id => document.getElementById(id);

  const defaultData = {
    coins: 0,
    best: 0,
    xp: 0,
    totalRaces: 0,
    totalCoins: 0,
    totalDistance: 0,
    unlocked: [0],
    selected: 0,
    lastDaily: "",
    dailyStreak: 0,
    music: true,
    records: []
  };

  let data;
  try {
    data = {
      ...defaultData,
      ...JSON.parse(localStorage.getItem("mr425Save") || "{}")
    };
  } catch {
    data = { ...defaultData };
  }

  function save() {
    localStorage.setItem("mr425Save", JSON.stringify(data));
    updateMenu();
  }

  const cars = [
    { name: "Starter", icon: "🚙", color: "#00eaff", price: 0 },
    { name: "Blaze", icon: "🏎️", color: "#ff405c", price: 250 },
    { name: "Neon", icon: "🚘", color: "#b45cff", price: 500 },
    { name: "Gold Rush", icon: "🏎️", color: "#ffc400", price: 800 },
    { name: "Phantom", icon: "🚗", color: "#b9c5d8", price: 1200 },
    { name: "Toxic", icon: "🏎️", color: "#6dff69", price: 1800 },
    { name: "Ocean", icon: "🚘", color: "#238bff", price: 2500 },
    { name: "Inferno", icon: "🏎️", color: "#ff7a22", price: 3500 },
    { name: "Shadow", icon: "🚗", color: "#9b9baf", price: 5000 },
    { name: "Legend", icon: "🏎️", color: "#ffdd62", price: 7500 }
  ];

  const missions = [
    {
      id: "race3",
      title: "Getting Started",
      description: "Finish 3 races",
      goal: 3,
      reward: 100,
      progress: () => data.totalRaces
    },
    {
      id: "coins250",
      title: "Coin Collector",
      description: "Collect 250 coins in total",
      goal: 250,
      reward: 150,
      progress: () => data.totalCoins
    },
    {
      id: "score500",
      title: "Speed Runner",
      description: "Reach 500 score in one race",
      goal: 500,
      reward: 200,
      progress: () => data.best
    },
    {
      id: "race10",
      title: "Racing Fan",
      description: "Finish 10 races",
      goal: 10,
      reward: 300,
      progress: () => data.totalRaces
    },
    {
      id: "coins1000",
      title: "Treasure Hunter",
      description: "Collect 1000 coins in total",
      goal: 1000,
      reward: 500,
      progress: () => data.totalCoins
    }
  ];

  const achievements = [
    {
      id: "first",
      title: "First Race",
      description: "Finish your first race",
      check: () => data.totalRaces >= 1
    },
    {
      id: "five",
      title: "Rookie Racer",
      description: "Finish 5 races",
      check: () => data.totalRaces >= 5
    },
    {
      id: "rich",
      title: "Coin Master",
      description: "Collect 1000 coins total",
      check: () => data.totalCoins >= 1000
    },
    {
      id: "speed",
      title: "Speed Legend",
      description: "Reach 1000 best score",
      check: () => data.best >= 1000
    },
    {
      id: "collector",
      title: "Car Collector",
      description: "Unlock 5 cars",
      check: () => data.unlocked.length >= 5
    }
  ];

  let completedMissions = data.completedMissions || [];
  let unlockedAchievements = data.unlockedAchievements || [];

  function showScreen(id) {
    document.querySelectorAll(".screen").forEach(s => {
      s.classList.remove("active");
    });
    $(id).classList.add("active");
  }

  function level() {
    return Math.floor(data.xp / 250) + 1;
  }

  function updateMenu() {
    $("menuCoins").textContent = data.coins;
    $("menuBest").textContent = data.best;
    $("menuLevel").textContent = level();
    if ($("gameLevel")) $("gameLevel").textContent = level();
    if ($("shopCoins")) $("shopCoins").textContent = data.coins;
  }

  function checkAchievements() {
    achievements.forEach(a => {
      if (a.check() && !unlockedAchievements.includes(a.id)) {
        unlockedAchievements.push(a.id);
      }
    });
    data.unlockedAchievements = unlockedAchievements;
    save();
  }

  function renderShop() {
    $("shopItems").innerHTML = cars.map((car, i) => {
      const owned = data.unlocked.includes(i);
      return `
        <div class="car-card">
          <div class="car-art" style="color:${car.color}">${car.icon}</div>
          <h3>${car.name}</h3>
          <p>${owned ? "UNLOCKED" : "Price: " + car.price + " coins"}</p>
          <button data-buy="${i}" ${owned || data.coins < car.price ? "disabled" : ""}>
            ${owned ? "OWNED ✓" : "BUY"}
          </button>
        </div>`;
    }).join("");

    $("shopItems").querySelectorAll("[data-buy]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.buy);
        const car = cars[i];

        if (data.unlocked.includes(i) || data.coins < car.price) return;

        data.coins -= car.price;
        data.unlocked.push(i);
        save();
        renderShop();
      });
    });
  }

  function renderGarage() {
    $("garageItems").innerHTML = data.unlocked.map(i => {
      const car = cars[i];
      return `
        <div class="car-card">
          <div class="car-art" style="color:${car.color}">${car.icon}</div>
          <h3>${car.name}</h3>
          <button data-select="${i}">
            ${data.selected === i ? "SELECTED ✓" : "SELECT CAR"}
          </button>
        </div>`;
    }).join("");

    $("garageItems").querySelectorAll("[data-select]").forEach(btn => {
      btn.addEventListener("click", () => {
        data.selected = Number(btn.dataset.select);
        save();
        renderGarage();
      });
    });
  }

  function renderMissions() {
    $("missionList").innerHTML = missions.map(m => {
      const progress = Math.min(m.goal, m.progress());
      const done = completedMissions.includes(m.id);

      return `
        <div class="item-card">
          <div style="flex:1">
            <h3>${done ? "✅ " : "🎯 "}${m.title}</h3>
            <p>${m.description}</p>
            <p>${progress} / ${m.goal}</p>
            <div class="progress">
              <div style="width:${progress / m.goal * 100}%"></div>
            </div>
          </div>
          <div>
            <div class="reward">+${m.reward} 🪙</div>
            <button data-mission="${m.id}" ${done || progress < m.goal ? "disabled" : ""}>
              ${done ? "DONE" : "CLAIM"}
            </button>
          </div>
        </div>`;
    }).join("");

    $("missionList").querySelectorAll("[data-mission]").forEach(btn => {
      btn.addEventListener("click", () => {
        const m = missions.find(x => x.id === btn.dataset.mission);
        if (!m || completedMissions.includes(m.id) || m.progress() < m.goal) return;

        completedMissions.push(m.id);
        data.coins += m.reward;
        data.xp += 50;
        data.completedMissions = completedMissions;
        save();
        renderMissions();
        renderAchievements();
      });
    });
  }

  function renderAchievements() {
    checkAchievements();

    $("achievementList").innerHTML = achievements.map(a => {
      const done = unlockedAchievements.includes(a.id);
      return `
        <div class="item-card">
          <div>
            <h3>${done ? "🏆 " : "🔒 "}${a.title}</h3>
            <p>${a.description}</p>
          </div>
          <div class="reward">${done ? "UNLOCKED" : "LOCKED"}</div>
        </div>`;
    }).join("");
  }

  function renderLeaderboard() {
    const records = [...(data.records || [])]
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);

    $("leaderboardList").innerHTML = records.length
      ? records.map((r, i) => `
        <div class="item-card">
          <h3>${["🥇", "🥈", "🥉"][i] || "#" + (i + 1)} ${r.car}</h3>
          <div class="reward">${r.score} pts</div>
        </div>`).join("")
      : '<div class="item-card"><p>No records yet. Start racing!</p></div>';
  }

  function todayKey() {
    const d = new Date();
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }

  function renderDaily() {
    const today = todayKey();
    const claimed = data.lastDaily === today;
    $("dailyTitle").textContent = claimed ? "Already claimed!" : "Your daily gift";
    $("dailyDescription").textContent = claimed
      ? "Come back tomorrow for another reward."
      : "Claim 100 coins and 50 XP today!";
    $("claimDailyBtn").disabled = claimed;
    $("claimDailyBtn").textContent = claimed ? "CLAIMED ✓" : "CLAIM REWARD";
  }

  function claimDaily() {
    if (data.lastDaily === todayKey()) return;

    data.coins += 100;
    data.xp += 50;
    data.lastDaily = todayKey();
    data.dailyStreak = (data.dailyStreak || 0) + 1;

    save();
    renderDaily();
  }

  // AUDIO

  let audioContext = null;

  function sound(frequency = 440, duration = .1, type = "sine") {
    if (!data.music) return;

    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === "suspended") audioContext.resume();

      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();

      osc.type = type;
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(.07, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        .001,
        audioContext.currentTime + duration
      );

      osc.connect(gain);
      gain.connect(audioContext.destination);
      osc.start();
      osc.stop(audioContext.currentTime + duration);
    } catch {}
  }

  $("musicBtn").addEventListener("click", () => {
    data.music = !data.music;
    $("musicBtn").textContent = data.music ? "🔊 MUSIC: ON" : "🔇 MUSIC: OFF";
    save();
  });

  // GAME

  const canvas = $("game");
  const ctx = canvas.getContext("2d");

  let running = false;
  let paused = false;
  let animation = 0;
  let lastTime = 0;
  let score = 0;
  let raceCoins = 0;
  let speed = 1;
  let roadOffset = 0;
  let spawnTimer = 0;
  let coinTimer = 0;
  let nitro = 100;
  let nitroActive = false;
  let playerLane = 1;
  let enemies = [];
  let pickups = [];
  let gameWidth = 360;
  let gameHeight = 500;

  const enemyColors = ["#ff405c", "#ffc400", "#b45cff", "#54ff9b", "#4b9dff"];

  function resizeGame() {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);

    gameWidth = rect.width || 360;
    gameHeight = rect.height || 500;

    canvas.width = Math.floor(gameWidth * ratio);
    canvas.height = Math.floor(gameHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function roadEdges(y) {
    const p = y / gameHeight;
    const roadWidth = gameWidth * (.35 + .48 * p);
    return {
      left: gameWidth / 2 - roadWidth / 2,
      right: gameWidth / 2 + roadWidth / 2,
      width: roadWidth
    };
  }

  function laneX(lane, y) {
    const e = roadEdges(y);
    return e.left + e.width * ((lane + .5) / 3);
  }

  function drawRoad() {
    const sky = ctx.createLinearGradient(0, 0, 0, gameHeight);
    sky.addColorStop(0, "#101a34");
    sky.addColorStop(1, "#203b4b");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, gameWidth, gameHeight);

    // Side scenery
    ctx.fillStyle = "#132b27";
    ctx.fillRect(0, gameHeight * .45, gameWidth, gameHeight * .55);

    // Road
    const top = roadEdges(0);
    const bottom = roadEdges(gameHeight);

    ctx.fillStyle = "#303744";
    ctx.beginPath();
    ctx.moveTo(top.left, 0);
    ctx.lineTo(top.right, 0);
    ctx.lineTo(bottom.right, gameHeight);
    ctx.lineTo(bottom.left, gameHeight);
    ctx.closePath();
    ctx.fill();

    // Road edges
    ctx.strokeStyle = "#e8f2ff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(top.left, 0);
    ctx.lineTo(bottom.left, gameHeight);
    ctx.moveTo(top.right, 0);
    ctx.lineTo(bottom.right, gameHeight);
    ctx.stroke();

    // Lane markings
    for (let lane = 1; lane <= 2; lane++) {
      for (let i = 0; i < 12; i++) {
        const y = ((i * 65 + roadOffset) % (gameHeight + 65)) - 25;
        const p = Math.max(0, y / gameHeight);
        const e = roadEdges(y);
        const x = e.left + e.width * lane / 3;
        ctx.fillStyle = "#e7edf5";
        ctx.globalAlpha = .45 + p * .55;
        ctx.fillRect(x - 2, y, 4 + p * 2, 25 + p * 25);
      }
    }
    ctx.globalAlpha = 1;

    // Neon roadside lights
    for (let i = 0; i < 8; i++) {
      const y = ((i * 90 + roadOffset * 1.4) % (gameHeight + 90)) - 30;
      const e = roadEdges(y);
      ctx.fillStyle = "#00eaff";
      ctx.globalAlpha = .3 + y / gameHeight * .6;
      ctx.fillRect(e.left - 7, y, 3, 13);
      ctx.fillRect(e.right + 4, y, 3, 13);
    }
    ctx.globalAlpha = 1;
  }

  function drawCar(x, y, width, height, color, isPlayer = false) {
    ctx.save();
    ctx.translate(x, y);

    // Shadow
    ctx.fillStyle = "#0009";
    ctx.beginPath();
    ctx.ellipse(0, height * .45, width * .65, height * .12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wheels
    ctx.fillStyle = "#080a10";
    ctx.fillRect(-width * .55, -height * .25, width * .2, height * .32);
    ctx.fillRect(width * .35, -height * .25, width * .2, height * .32);
    ctx.fillRect(-width * .55, height * .2, width * .2, height * .32);
    ctx.fillRect(width * .35, height * .2, width * .2, height * .32);

    // Body
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-width * .4, height * .42);
    ctx.lineTo(-width * .48, -height * .25);
    ctx.quadraticCurveTo(-width * .4, -height * .5, 0, -height * .5);
    ctx.quadraticCurveTo(width * .4, -height * .5, width * .48, -height * .25);
    ctx.lineTo(width * .4, height * .42);
    ctx.quadraticCurveTo(0, height * .55, -width * .4, height * .42);
    ctx.fill();

    // Windows
    ctx.fillStyle = "#12253c";
    ctx.beginPath();
    ctx.moveTo(-width * .29, -height * .2);
    ctx.lineTo(-width * .22, -height * .39);
    ctx.lineTo(width * .22, -height * .39);
    ctx.lineTo(width * .29, -height * .2);
    ctx.closePath();
    ctx.fill();

    // Windshield
    ctx.fillStyle = "#294b68";
    ctx.fillRect(-width * .28, -height * .13, width * .56, height * .12);

    // Headlights
    ctx.fillStyle = isPlayer ? "#fff6a5" : "#ffedbb";
    ctx.fillRect(-width * .35, -height * .48, width * .2, height * .07);
    ctx.fillRect(width * .15, -height * .48, width * .2, height * .07);

    if (isPlayer) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 18;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawCoin(x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.shadowColor = "#ffcb28";
    ctx.shadowBlur = 15;
    ctx.fillStyle = "#ffd83d";
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#a76600";
    ctx.font = `bold ${size}px Arial`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("$", 0, 1);
    ctx.restore();
  }

  function draw() {
    drawRoad();

    pickups.forEach(item => {
      const y = item.y;
      const size = 5 + y / gameHeight * 9;
      drawCoin(laneX(item.lane, y), y, size);
    });

    enemies.forEach(enemy => {
      const y = enemy.y;
      const scale = .45 + y / gameHeight * .65;
      drawCar(
        laneX(enemy.lane, y),
        y,
        29 * scale,
        55 * scale,
        enemy.color
      );
    });

    const car = cars[data.selected] || cars[0];
    const playerY = gameHeight * .82;
    drawCar(
      laneX(playerLane, playerY),
      playerY,
      43,
      78,
      car.color,
      true
    );

    if (nitroActive) {
      ctx.fillStyle = "#ff9d00";
      ctx.globalAlpha = .7;
      ctx.beginPath();
      ctx.moveTo(laneX(playerLane, playerY) - 9, playerY + 37);
      ctx.lineTo(laneX(playerLane, playerY), playerY + 75 + Math.random() * 15);
      ctx.lineTo(laneX(playerLane, playerY) + 9, playerY + 37);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function updateHUD() {
    $("score").textContent = Math.floor(score);
    $("coins").textContent = raceCoins;
    $("nitroBar").style.width = nitro + "%";
    $("nitroBtn").style.opacity = nitro > 0 ? "1" : ".45";
  }

  function moveLeft() {
    if (!running || paused) return;
    playerLane = Math.max(0, playerLane - 1);
  }

  function moveRight() {
    if (!running || paused) return;
    playerLane = Math.min(2, playerLane + 1);
  }

  function startGame() {
    cancelAnimationFrame(animation);
    resizeGame();

    score = 0;
    raceCoins = 0;
    speed = 1;
    roadOffset = 0;
    spawnTimer = 0;
    coinTimer = 0;
    nitro = 100;
    nitroActive = false;
    playerLane = 1;
    enemies = [];
    pickups = [];
    paused = false;
    running = true;
    lastTime = performance.now();

    $("pauseOverlay").classList.add("hidden");
    $("pauseBtn").textContent = "Ⅱ";
    updateHUD();
    showScreen("gameScreen");
    animation = requestAnimationFrame(gameLoop);
  }

  function endGame() {
    if (!running) return;
    running = false;
    cancelAnimationFrame(animation);

    const earnedCoins = raceCoins;
    const earnedXP = Math.floor(score / 10) + 20;

    data.coins += earnedCoins;
    data.totalCoins += earnedCoins;
    data.xp += earnedXP;
    data.totalRaces += 1;
    data.totalDistance += Math.floor(score);

    const final = Math.floor(score);
    data.best = Math.max(data.best, final);

    data.records.push({
      score: final,
      car: cars[data.selected].name,
      date: todayKey()
    });

    data.records.sort((a, b) => b.score - a.score);
    data.records = data.records.slice(0, 10);

    save();
    checkAchievements();

    $("finalScore").textContent = final;
    $("finalCoins").textContent = earnedCoins;
    $("xpEarned").textContent = "+" + earnedXP + " XP • LEVEL " + level();

    renderMissions();
    renderAchievements();
    renderLeaderboard();
    showScreen("gameOver");
  }

  function gameLoop(time) {
    if (!running || paused) return;

    const dt = Math.min((time - lastTime) / 16.67, 2);
    lastTime = time;

    const boost = nitroActive && nitro > 0;
    if (boost) {
      nitro = Math.max(0, nitro - .7 * dt);
    } else {
      nitro = Math.min(100, nitro + .12 * dt);
    }

    const currentSpeed = (2.8 + Math.min(score / 180, 3)) * (boost ? 1.8 : 1);

    roadOffset = (roadOffset + currentSpeed * 3 * dt) % 90;
    score += currentSpeed * .45 * dt;
    speed += .001 * dt;

    spawnTimer += dt;
    coinTimer += dt;

    if (spawnTimer > Math.max(24, 65 - score / 60)) {
      spawnTimer = 0;
      const lane = Math.floor(Math.random() * 3);
      enemies.push({
        lane,
        y: -60,
        color: enemyColors[Math.floor(Math.random() * enemyColors.length)]
      });
    }

    if (coinTimer > 38) {
      coinTimer = 0;
      pickups.push({
        lane: Math.floor(Math.random() * 3),
        y: -20
      });
    }

    enemies.forEach(enemy => enemy.y += currentSpeed * 2.5 * dt);
    pickups.forEach(item => item.y += currentSpeed * 2.5 * dt);

    const playerY = gameHeight * .82;

    enemies = enemies.filter(enemy => {
      if (enemy.lane === playerLane && Math.abs(enemy.y - playerY) < 48) {
        endGame();
        return false;
      }
      return enemy.y < gameHeight + 80;
    });

    pickups = pickups.filter(item => {
      if (item.lane === playerLane && Math.abs(item.y - playerY) < 45) {
        raceCoins += 1;
        sound(850, .08, "sine");
        return false;
      }
      return item.y < gameHeight + 30;
    });

    updateHUD();
    draw();

    if (running) animation = requestAnimationFrame(gameLoop);
  }

  function togglePause() {
    if (!running) return;
    paused = !paused;
    $("pauseOverlay").classList.toggle("hidden", !paused);
    $("pauseBtn").textContent = paused ? "▶" : "Ⅱ";

    if (!paused) {
      lastTime = performance.now();
      animation = requestAnimationFrame(gameLoop);
    }
  }

  // BUTTONS

  $("playBtn").addEventListener("click", startGame);
  $("retryBtn").addEventListener("click", startGame);

  $("menuBtn").addEventListener("click", () => {
    showScreen("menuScreen");
    updateMenu();
  });

  $("shopBtn").addEventListener("click", () => {
    renderShop();
    showScreen("shopScreen");
  });

  $("garageBtn").addEventListener("click", () => {
    renderGarage();
    showScreen("garageScreen");
  });

  $("dailyBtn").addEventListener("click", () => {
    renderDaily();
    showScreen("dailyScreen");
  });

  $("missionsBtn").addEventListener("click", () => {
    renderMissions();
    showScreen("missionsScreen");
  });

  $("achievementsBtn").addEventListener("click", () => {
    renderAchievements();
    showScreen("achievementsScreen");
  });

  $("leaderboardBtn").addEventListener("click", () => {
    renderLeaderboard();
    showScreen("leaderboardScreen");
  });

  $("backShop").addEventListener("click", () => showScreen("menuScreen"));
  $("backGarage").addEventListener("click", () => showScreen("menuScreen"));

  document.querySelectorAll("[data-menu]").forEach(btn => {
    btn.addEventListener("click", () => showScreen("menuScreen"));
  });

  $("claimDailyBtn").addEventListener("click", claimDaily);

  $("pauseBtn").addEventListener("click", togglePause);
  $("resumeBtn").addEventListener("click", togglePause);

  $("pauseMenuBtn").addEventListener("click", () => {
    running = false;
    paused = false;
    cancelAnimationFrame(animation);
    showScreen("menuScreen");
  });

  $("left").addEventListener("pointerdown", e => {
    e.preventDefault();
    moveLeft();
  });

  $("right").addEventListener("pointerdown", e => {
    e.preventDefault();
    moveRight();
  });

  $("nitroBtn").addEventListener("pointerdown", e => {
    e.preventDefault();
    nitroActive = true;
  });

  ["pointerup", "pointercancel", "pointerleave"].forEach(eventName => {
    $("nitroBtn").addEventListener(eventName, () => {
      nitroActive = false;
    });
  });

  window.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") moveLeft();
    if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") moveRight();
    if (e.key === " " && running) togglePause();
    if (e.key === "Shift") nitroActive = true;
  });

  window.addEventListener("keyup", e => {
    if (e.key === "Shift") nitroActive = false;
  });

  window.addEventListener("resize", () => {
    if ($("gameScreen").classList.contains("active")) {
      resizeGame();
      draw();
    }
  });

  // INITIAL SETUP

  $("musicBtn").textContent = data.music ? "🔊 MUSIC: ON" : "🔇 MUSIC: OFF";
  updateMenu();
  renderDaily();
  renderMissions();
  renderAchievements();
  renderLeaderboard();
  
  // PWA SERVICE WORKER
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function() {
      navigator.serviceWorker.register("./sw.js")
        .then(function() {
          console.log("Mini Racing app is ready!");
        })
        .catch(function(error) {
          console.error("Service Worker error:", error);
        });
    });
  }

})();
