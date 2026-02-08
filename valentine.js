const root = document.documentElement;
const stage = document.querySelector(".stage");
const heartContainer = document.getElementById("heartsContainer");
const sparkles = document.getElementById("sparkles");

const questionPage = document.getElementById("questionPage");
const lovePage = document.getElementById("lovePage");
const yesBtn = document.getElementById("yesBtn");
const noBtn = document.getElementById("noBtn");
const actionsArea = document.getElementById("actionsArea");
const meterFill = document.getElementById("meterFill");
const teaseText = document.getElementById("teaseText");
const replayBtn = document.getElementById("replayBtn");
const loveMessage = document.getElementById("loveMessage");

const canvas = document.getElementById("confettiCanvas");
const ctx = canvas.getContext("2d");

const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)");

let noMoves = 0;
let sparkleCooldown = 0;
let confettiActive = false;
let confettiParticles = [];
let messageTimer = null;

const noLabels = [
  "No",
  "Really?",
  "Nice try",
  "Almost",
  "Still no",
  "Okay... maybe",
  "Fine, yes?",
];

const loveText =
  "You just made me the happiest person ever. You are beautiful, amazing, and so special to me. Happy Valentine's Day, my love.";

const confettiColors = ["#ff4f81", "#ffd36a", "#ffb3c6", "#ffc6a8", "#fff3b0"];

function setMeter(value) {
  meterFill.style.width = `${value}%`;
}

function createHeart(speedBoost = 1) {
  const heart = document.createElement("div");
  heart.className = "heart";

  const size = Math.random() * 18 + 14;
  const duration = (Math.random() * 4 + 6) / speedBoost;
  const drift = (Math.random() * 40 - 20).toFixed(2) + "vw";
  const x = (Math.random() * 100).toFixed(2) + "vw";

  heart.style.setProperty("--size", `${size}px`);
  heart.style.setProperty("--duration", `${duration}s`);
  heart.style.setProperty("--drift", drift);
  heart.style.setProperty("--x", x);

  heartContainer.appendChild(heart);
  setTimeout(() => heart.remove(), duration * 1000);
}

function startHearts() {
  if (prefersReduced.matches) {
    for (let i = 0; i < 10; i += 1) {
      createHeart(1.4);
    }
    return;
  }

  setInterval(() => createHeart(), 700);
}

function burstHearts() {
  if (prefersReduced.matches) {
    return;
  }
  for (let i = 0; i < 14; i += 1) {
    createHeart(1.8);
  }
}

function moveNoButton(advanceLabel = true) {
  const area = actionsArea.getBoundingClientRect();
  const button = noBtn.getBoundingClientRect();
  const yes = yesBtn.getBoundingClientRect();
  const current = {
    x: Number.parseFloat(noBtn.dataset.x || "0"),
    y: Number.parseFloat(noBtn.dataset.y || "0"),
  };
  const yesBox = {
    left: yes.left - area.left - 10,
    right: yes.right - area.left + 10,
    top: yes.top - area.top - 10,
    bottom: yes.bottom - area.top + 10,
  };
  const maxX = Math.max(0, area.width - button.width - 8);
  const maxY = Math.max(0, area.height - button.height - 8);

  const safePadding = 8;
  const rightZoneLeft = Math.min(
    maxX,
    Math.max(0, yesBox.right + safePadding)
  );
  const rightZoneWidth = Math.max(0, maxX - rightZoneLeft);
  const leftZoneWidth = Math.max(0, yesBox.left - safePadding);
  const diagonal = Math.hypot(maxX, maxY);
  const minDistance = Math.min(260, Math.max(120, diagonal * 0.45));

  const overlapsYes = (x, y) => {
    const candidate = {
      left: x,
      right: x + button.width,
      top: y,
      bottom: y + button.height,
    };
    return !(
      candidate.right < yesBox.left ||
      candidate.left > yesBox.right ||
      candidate.bottom < yesBox.top ||
      candidate.top > yesBox.bottom
    );
  };

  const preferRight = current.x < maxX / 2;
  const preferBottom = current.y < maxY / 2;
  const zoneOrder = preferRight ? ["right", "left"] : ["left", "right"];

  const pickX = () => {
    for (const zone of zoneOrder) {
      if (zone === "right" && rightZoneWidth >= button.width + 4) {
        return rightZoneLeft + Math.random() * (rightZoneWidth - 2);
      }
      if (zone === "left" && leftZoneWidth >= button.width + 4) {
        return Math.random() * leftZoneWidth;
      }
    }
    return Math.random() * maxX;
  };

  const pickY = () => {
    const topMax = Math.max(0, yesBox.top - button.height - safePadding);
    const bottomMin = Math.min(maxY, yesBox.bottom + safePadding);
    if (preferBottom && bottomMin < maxY) {
      return bottomMin + Math.random() * (maxY - bottomMin);
    }
    if (!preferBottom && topMax > 0) {
      return Math.random() * topMax;
    }
    return Math.random() * maxY;
  };

  let best = { x: pickX(), y: pickY(), distance: 0 };
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const candidateX = pickX();
    const candidateY = pickY();
    const distance = Math.hypot(candidateX - current.x, candidateY - current.y);
    if (!overlapsYes(candidateX, candidateY) && distance >= minDistance) {
      best = { x: candidateX, y: candidateY, distance };
      break;
    }
    if (!overlapsYes(candidateX, candidateY) && distance > best.distance) {
      best = { x: candidateX, y: candidateY, distance };
    }
  }

  const x = Math.max(0, Math.min(maxX, best.x));
  const y = Math.max(0, Math.min(maxY, best.y));

  noBtn.style.transform = `translate(${x}px, ${y}px)`;
  noBtn.dataset.x = `${x}`;
  noBtn.dataset.y = `${y}`;
  if (advanceLabel) {
    noMoves += 1;
  }

  const label = noLabels[Math.min(noMoves, noLabels.length - 1)];
  noBtn.textContent = label;
  setMeter(Math.min(100, 35 + noMoves * 10));

  if (noMoves === 3) {
    teaseText.textContent = "Plot twist: the universe is cheering for Yes.";
  }
}

function showLove() {
  questionPage.classList.remove("is-active");
  lovePage.classList.add("is-active");
  setMeter(100);
  burstHearts();
  startConfetti();
  typeMessage();
}

function resetLove() {
  lovePage.classList.remove("is-active");
  questionPage.classList.add("is-active");
  noMoves = 0;
  noBtn.textContent = noLabels[0];
  noBtn.style.transform = "translate(0, 0)";
  teaseText.textContent = 'P.S. The "No" button is shy.';
  setMeter(35);
  loveMessage.textContent = "";
  stopConfetti();
  if (messageTimer) {
    clearInterval(messageTimer);
    messageTimer = null;
  }
}

function typeMessage() {
  if (messageTimer) {
    clearInterval(messageTimer);
  }

  let index = 0;
  loveMessage.textContent = "";
  messageTimer = setInterval(() => {
    loveMessage.textContent = loveText.slice(0, index);
    index += 1;
    if (index > loveText.length) {
      clearInterval(messageTimer);
      messageTimer = null;
    }
  }, 30);
}

function createSparkle(x, y) {
  if (prefersReduced.matches) {
    return;
  }
  const sparkle = document.createElement("span");
  sparkle.className = "sparkle";
  sparkle.style.left = `${x}px`;
  sparkle.style.top = `${y}px`;
  sparkles.appendChild(sparkle);
  setTimeout(() => sparkle.remove(), 900);
}

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function seedConfetti() {
  confettiParticles = Array.from({ length: 180 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    size: Math.random() * 12 + 8,
    speed: Math.random() * 2.4 + 1,
    rotation: Math.random() * Math.PI,
    spin: (Math.random() - 0.5) * 0.06,
    wobble: Math.random() * Math.PI * 2,
    color: confettiColors[Math.floor(Math.random() * confettiColors.length)],
    shape: Math.random() > 0.35 ? "heart" : "flower",
  }));
}

function drawHeart(x, y, size, rotation, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.3);
  ctx.bezierCurveTo(-size * 0.5, -size * 0.2, -size * 0.7, size * 0.6, 0, size);
  ctx.bezierCurveTo(size * 0.7, size * 0.6, size * 0.5, -size * 0.2, 0, size * 0.3);
  ctx.fill();
  ctx.restore();
}

function drawFlower(x, y, size, rotation, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = color;

  const petalCount = 6;
  const petalSize = size * 0.55;

  for (let i = 0; i < petalCount; i += 1) {
    const angle = (Math.PI * 2 * i) / petalCount;
    const px = Math.cos(angle) * petalSize;
    const py = Math.sin(angle) * petalSize;
    ctx.beginPath();
    ctx.ellipse(px, py, size * 0.35, size * 0.55, angle, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#fff3b0";
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function animateConfetti() {
  if (!confettiActive) {
    return;
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  confettiParticles.forEach((particle) => {
    particle.y += particle.speed;
    particle.x += Math.sin(particle.y / 60 + particle.wobble) * 0.6;
    particle.rotation += particle.spin;

    if (particle.y > canvas.height + 30) {
      particle.y = -20;
      particle.x = Math.random() * canvas.width;
    }

    if (particle.shape === "flower") {
      drawFlower(particle.x, particle.y, particle.size, particle.rotation, particle.color);
    } else {
      drawHeart(particle.x, particle.y, particle.size, particle.rotation, particle.color);
    }
  });

  requestAnimationFrame(animateConfetti);
}

function startConfetti() {
  if (prefersReduced.matches || confettiActive) {
    return;
  }
  confettiActive = true;
  seedConfetti();
  animateConfetti();
}

function stopConfetti() {
  confettiActive = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}

stage.addEventListener("pointermove", (event) => {
  const x = (event.clientX / window.innerWidth) * 100;
  const y = (event.clientY / window.innerHeight) * 100;
  root.style.setProperty("--glow-x", `${x}%`);
  root.style.setProperty("--glow-y", `${y}%`);

  const now = Date.now();
  if (now - sparkleCooldown > 40) {
    createSparkle(event.clientX, event.clientY);
    sparkleCooldown = now;
  }
});

yesBtn.addEventListener("click", showLove);
noBtn.addEventListener("pointerenter", moveNoButton);
noBtn.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  moveNoButton();
});
replayBtn.addEventListener("click", resetLove);

window.addEventListener("resize", () => {
  resizeCanvas();
  moveNoButton(false);
});

resizeCanvas();
setMeter(35);
startHearts();
moveNoButton(false);
