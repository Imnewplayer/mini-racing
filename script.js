
(() => {
  "use strict";

  const $ = id => document.getElementById(id);

  const menu = $("menuScreen");
  const gameScreen = $("gameScreen");
  const shopScreen = $("shopScreen");
  const garageScreen = $("garageScreen");
  const gameOver = $("gameOver");
  const canvas = $("game");
  const ctx = canvas.getContext("2d");

  const W = canvas.width;
  const H = canvas.height;

  const skins = [
    { name: "Blue Neon", color: "#00d9ff", price: 0 },
    { name: "Red Fury", color: "#ff3030", price: 100 },
    { name: "Golden Racer", color: "#ffd700", price: 250 },
    { name: "Purple Storm", color: "#a855f7", price: 500 },
    { name: "Shadow Black", color: "#777777", price: 1000 }
  ];

  let coins = Number(localStorage.getItem("mrCoins")) || 0;
  let best = Number(localStorage.getItem("mrBest")) || 0;
  let unlocked = JSON.parse(localStorage.getItem("mrUnlocked") || "[0]");
  let selected = Number(localStorage.getItem("mrSelected")) || 0;

  if (!unlocked.includes(0)) unlocked.push(0);
  if (!unlocked.includes(selected)) selected = 0;

  let player, enemies, coinItems;
  let score = 0;
  let running = false;
  let animationId = null;
  let lastTime = 0;
  let enemyTimer = 0;
  let coinTimer = 0;
  let speed = 4;
  let leftPressed = false;
  let rightPressed = false;

  function save() {
    localStorage.setItem("mrCoins", coins);
    localStorage.setItem("mrBest", best);
    localStorage.setItem("mrUnlocked", JSON.stringify(unlocked));
    localStorage.setItem("mrSelected", selected);
  }

  function showScreen(screen) {
    [menu, gameScreen, shopScreen, garageScreen, gameOver]
      .forEach(s => s.classList.add("hidden"));

    screen.classList.remove("hidden");
  }

  function renderShop() {
    const area = $("shopItems");
    area.innerHTML = "";

    const balance = document.createElement("p");
    balance.textContent = "🪙 Coins: " + coins;
    area.appendChild(balance);

    skins.forEach((skin, i) => {
      const button = document.createElement("button");
      const owned = unlocked.includes(i);

      button.textContent = owned
        ? `${skin.name} - OWNED`
        : `${skin.name} - ${skin.price} 🪙`;

      button.style.borderColor = skin.color;

      button.addEventListener("click", () => {
        if (owned) {
          selected = i;
          save();
          renderShop();
        } else if (coins >= skin.price) {
          coins -= skin.price;
          unlocked.push(i);
          selected = i;
          save();
          renderShop();
        } else {
          alert("Not enough coins!");
        }
      });

      area.appendChild(button);
    });
  }

  function renderGarage() {
    const area = $("garageItems");
    area.innerHTML = "";

    skins.forEach((skin, i) => {
      if (!unlocked.includes(i)) return;

      const button = document.createElement("button");
      button.textContent =
        (selected === i ? "✓ SELECTED " : "SELECT ") + skin.name;
      button.style.borderColor = skin.color;

      button.addEventListener("click", () => {
        selected = i;
        save();
        renderGarage();
      });

      area.appendChild(button);
    });
  }

  function startGame() {
    cancelAnimationFrame(animationId);

    player = {
      x: W / 2 - 20,
      y: H - 105,
      w: 40,
      h: 70
    };

    enemies = [];
    coinItems = [];
    score = 0;
    speed = 4;
    enemyTimer = 0;
    coinTimer = 0;
    leftPressed = false;
    rightPressed = false;
    running = true;
    lastTime = 0;

    showScreen(gameScreen);
    animationId = requestAnimationFrame(gameLoop);
  }

  function drawRoad() {
    ctx.fillStyle = "#252525";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#16833b";
    ctx.fillRect(0, 0, 35, H);
    ctx.fillRect(W - 35, 0, 35, H);

    ctx.fillStyle = "#eeeeee";
    ctx.fillRect(32, 0, 4, H);
    ctx.fillRect(W - 36, 0, 4, H);

    ctx.fillStyle = "#ffffff";

    for (let y = -60; y < H; y += 100) {
      const offset = (performance.now() * speed / 40) % 100;
      ctx.fillRect(W / 2 - 4, y + offset, 8, 48);
    }
  }

  function drawCar(x, y, color, w = 40, h = 70) {
    ctx.fillStyle = "#111";
    ctx.fillRect(x - 3, y + 10, 7, 18);
    ctx.fillRect(x + w - 4, y + 10, 7, 18);
    ctx.fillRect(x - 3, y + h - 27, 7, 18);
    ctx.fillRect(x + w - 4, y + h - 27, 7, 18);

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 9);
    ctx.fill();

    ctx.fillStyle = "#bdefff";
    ctx.fillRect(x + 7, y + 12, w - 14, 17);

    ctx.fillStyle = "#111827";
    ctx.fillRect(x + 7, y + 39, w - 14, 18);

    ctx.fillStyle = "#fff3a0";
    ctx.fillRect(x + 5, y + 3, 9, 5);
    ctx.fillRect(x + w - 14, y + 3, 9, 5);
  }

  function drawCoin(c) {
    ctx.beginPath();
    ctx.arc(c.x, c.y, 11, 0, Math.PI * 2);
    ctx.fillStyle = "#ffd700";
    ctx.fill();
    ctx.strokeStyle = "#fff2a0";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = "#8a5a00";
    ctx.font = "bold 13px Arial";
    ctx.textAlign = "center";
    ctx.fillText("$", c.x, c.y + 5);
  }

  function spawnEnemy() {
    const lanes = [65, 145, 225, 305];
    const x = lanes[Math.floor(Math.random() * lanes.length)];

    enemies.push({
      x,
      y: -85,
      w: 40,
      h: 70,
      color: ["#ff3030", "#ff8800", "#b45cff", "#eeeeee"][
        Math.floor(Math.random() * 4)
      ]
    });
  }

  function spawnCoin() {
    const lanes = [65, 145, 225, 305];
    coinItems.push({
      x: lanes[Math.floor(Math.random() * lanes.length)] + 20,
      y: -20
    });
  }

  function collision(a, b) {
    return (
      a.x + 6 < b.x + b.w - 6 &&
      a.x + a.w - 6 > b.x + 6 &&
      a.y + 8 < b.y + b.h - 8 &&
      a.y + a.h - 8 > b.y + 8
    );
  }

  function update(dt) {
    const factor = Math.min(dt / 16.67, 2);

    if (leftPressed) player.x -= 5 * factor;
    if (rightPressed) player.x += 5 * factor;

    player.x = Math.max(42, Math.min(W - 82, player.x));

    score += factor;
    speed = 4 + Math.min(score / 300, 5);

    enemyTimer += dt;
    coinTimer += dt;

    if (enemyTimer > Math.max(450, 1100 - score)) {
      spawnEnemy();
      enemyTimer = 0;
    }

    if (coinTimer > 1000) {
      spawnCoin();
      coinTimer = 0;
    }

    enemies.forEach(e => {
      e.y += speed * factor;

      if (collision(player, e)) {
        endGame();
      }
    });

    coinItems.forEach(c => {
      c.y += speed * factor;

      if (
        player.x < c.x + 12 &&
        player.x + player.w > c.x - 12 &&
        player.y < c.y + 12 &&
        player.y + player.h > c.y - 12
      ) {
        coins += 10;
        c.collected = true;
        save();
      }
    });

    enemies = enemies.filter(e => e.y < H + 100);
    coinItems = coinItems.filter(c => c.y < H + 30 && !c.collected);
  }

  function draw() {
    drawRoad();

    enemies.forEach(e => drawCar(e.x, e.y, e.color));
    coinItems.forEach(drawCoin);

    drawCar(player.x, player.y, skins[selected].color);

    ctx.fillStyle = "white";
    ctx.font = "bold 18px Arial";
    ctx.textAlign = "left";
    ctx.fillText("Score: " + Math.floor(score), 12, 28);
    ctx.fillText("Coins: " + coins, 12, 53);
    ctx.textAlign = "right";
    ctx.fillText("Best: " + best, W - 12, 28);
  }

  function gameLoop(time) {
    if (!running) return;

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

    best = Math.max(best, Math.floor(score));
    save();

    const title = gameOver.querySelector("h2");
    title.textContent = "GAME OVER";

    const result = document.createElement("p");
    result.id = "finalScore";
    result.textContent =
      "Score: " + Math.floor(score) + " | Coins: " + coins;

    const old = $("finalScore");
    if (old) old.remove();

    gameOver.insertBefore(result, $("retryBtn"));
    showScreen(gameOver);
  }

  $("playBtn").addEventListener("click", startGame);

  $("shopBtn").addEventListener("click", () => {
    renderShop();
    showScreen(shopScreen);
  });

  $("garageBtn").addEventListener("click", () => {
    renderGarage();
    showScreen(garageScreen);
  });

  $("backShop").addEventListener("click", () => showScreen(menu));
  $("backGarage").addEventListener("click", () => showScreen(menu));
  $("retryBtn").addEventListener("click", startGame);
  $("menuBtn").addEventListener("click", () => showScreen(menu));

  function holdButton(id, direction) {
    const button = $(id);

    button.addEventListener("pointerdown", e => {
      e.preventDefault();
      if (direction === "left") leftPressed = true;
      else rightPressed = true;
    });

    ["pointerup", "pointercancel", "pointerleave"].forEach(event => {
      button.addEventListener(event, () => {
        if (direction === "left") leftPressed = false;
        else rightPressed = false;
      });
    });
  }

  holdButton("left", "left");
  holdButton("right", "right");

  document.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft" || e.key === "a") leftPressed = true;
    if (e.key === "ArrowRight" || e.key === "d") rightPressed = true;
  });

  document.addEventListener("keyup", e => {
    if (e.key === "ArrowLeft" || e.key === "a") leftPressed = false;
    if (e.key === "ArrowRight" || e.key === "d") rightPressed = false;
  });

  save();
  showScreen(menu);
})();
