/* ============================================
   LOADING OVERLAY
   ============================================ */
(function loadingOverlay() {
  const overlay  = document.getElementById('loading-overlay');
  const bar      = document.getElementById('loading-bar-fill');
  const MIN_MS   = 1800;
  const start    = Date.now();

  const imgs = Array.from(document.images);
  let loaded = 0;
  const total = imgs.length + 1; // +1 = fonts

  function tick() {
    loaded++;
    bar.style.width = Math.min(100, Math.round((loaded / total) * 100)) + '%';
  }

  const imagePromises = imgs.map(img =>
    img.complete
      ? Promise.resolve(tick())
      : new Promise(res => {
          img.addEventListener('load',  () => { tick(); res(); }, { once: true });
          img.addEventListener('error', () => { tick(); res(); }, { once: true });
        })
  );

  const fontPromise = document.fonts.ready.then(() => tick());

  Promise.all([...imagePromises, fontPromise]).then(() => {
    const elapsed = Date.now() - start;
    const wait    = Math.max(0, MIN_MS - elapsed);
    bar.style.width = '100%';
    setTimeout(() => {
      overlay.classList.add('fade-out');
      overlay.addEventListener('transitionend', () => {
        overlay.remove();
        // Loaing finished:
        document.dispatchEvent(new CustomEvent('loading-done'));
      }, { once: true });
    }, wait);
  });
})();

/* ============================================
   AUDIO SETUP
   ============================================ */
const bgAudio      = document.getElementById("bg-audio");
const sfxDoorOpen  = document.getElementById("sfx-door-open");
const sfxDoorClose = document.getElementById("sfx-door-close");
const sfxButton    = document.getElementById("sfx-button");
const btnSound     = document.getElementById("btn-sound");
const btnReserve   = document.getElementById("btn-reserve");
const cursorOrb    = document.getElementById("cursor-orb");
const doorLabel    = document.getElementById("door-label");
const candleGlow   = document.getElementById("candle-glow");
const zoomRoot     = document.getElementById("zoom-root");
let soundOn = true;

/* ============================================
   SAFARI / FIREFOX WARNING (desktop only)
   ============================================ */
(function safariWarning() {
  const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (isMobile) return;

  const isSafari  = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
  const isFirefox = /firefox/i.test(navigator.userAgent);
  if (!isSafari && !isFirefox) return;

  // Wait for loading bfr showing =)
  document.addEventListener('loading-done', () => {
    const modal = document.getElementById("safari-warning");
    if (!modal) return;
    modal.style.display = "flex";

    document.getElementById("safari-continue").addEventListener("click", () => {
      modal.style.transition = "opacity 0.4s ease";
      modal.style.opacity    = "0";
      modal.addEventListener("transitionend", () => modal.remove(), { once: true });
    });
  }, { once: true });
})();

/* ============================================
   Audio turn on on click
   ============================================ */
let audioUnlocked = false;
function unlockAudio() {
  if (audioUnlocked) return;
  audioUnlocked = true;
  [sfxDoorOpen, sfxDoorClose, sfxButton].forEach((el) => el.load());
}
document.addEventListener("click", unlockAudio, { once: true });
document.addEventListener("touchend", unlockAudio, { once: true });

/* ============================================
   SFX HELPER
   ============================================ */
function playSfx(el) {
  const clone = el.cloneNode();
  clone.volume = 0.5;
  clone.play().catch(() => {});
  clone.addEventListener("ended", () => clone.remove(), { once: true });
  document.body.appendChild(clone);

}

/* ============================================
   LETTER SOUND (name input)
   ============================================ */
const sfxLetter = document.getElementById("sfx-letter");

document.getElementById("reserve-panel").addEventListener("keydown", (e) => {
  if (e.key.length === 1) playSfx(sfxLetter);
});

/* ============================================
   SOUND TOGGLE (on/off)
   ============================================ */
function setSound(on) {
  soundOn = on;
  if (on) {
    bgAudio.volume = 0.3;
    bgAudio.play().catch(() => {});
    document.getElementById("btn-sound").textContent = "SOUND ON";
  } else {
    bgAudio.pause();
    document.getElementById("btn-sound").textContent = "SOUND OFF";
  }
}

btnSound.addEventListener("click", () => {
  playSfx(sfxButton);
  setSound(!soundOn);
});

/* ============================================
   RESERVATION STORAGE
   ============================================ */
function generateReservationNumber() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "MFH-";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function saveReservation(reservation) {
  try {
    const existing = JSON.parse(localStorage.getItem("mfh_reservations") || "[]");
    existing.push(reservation);
    localStorage.setItem("mfh_reservations", JSON.stringify(existing));
    return true;
  } catch (e) {
    console.error("Could not save reservation:", e);
    return false;
  }
}

/* ============================================
   RESERVE OVERLAY
   ============================================ */
function setReserve(open) {
  document.body.classList.toggle("reserve-open", open);
  const reserveBtn = document.getElementById("btn-reserve");
  if (reserveBtn) reserveBtn.textContent = open ? "CLOSE" : "RESERVE ROOM";
  if (bgAudio) bgAudio.volume = open ? 0.04 : 0.3;
  if (open) {
    cursorOrb.classList.remove("active");
    doorLabel.style.opacity = "0";
    showReserveForm();
  }
}

btnReserve.addEventListener("click", (e) => {
  e.stopPropagation();
  playSfx(sfxButton);
  setReserve(!document.body.classList.contains("reserve-open"));
});

document.getElementById("reserve-overlay").addEventListener("click", () => {
  setReserve(false);
});

/* ============================================
   RESERVE FORM
   ============================================ */
function showReserveForm() {
  document.querySelector(".reserve-eyebrow").style.display = "";
  document.querySelector(".reserve-title").style.display   = "";
  document.querySelector(".reserve-fields").style.display  = "";
  const conf = document.getElementById("reserve-confirmation");
  if (conf) conf.style.display = "none";
}

function showConfirmation(reservationNumber, name, room) {
  document.querySelector(".reserve-eyebrow").style.display = "none";
  document.querySelector(".reserve-title").style.display   = "none";
  document.querySelector(".reserve-fields").style.display  = "none";

  let conf = document.getElementById("reserve-confirmation");
  if (!conf) {
    conf = document.createElement("div");
    conf.id = "reserve-confirmation";
    document.getElementById("reserve-panel").appendChild(conf);
  }

  conf.innerHTML = `
    <p class="conf-eyebrow">Reservation confirmed</p>
    <p class="conf-number">${reservationNumber}</p>
    <p class="conf-message">Thank you, ${name}.<br>Your stay at <em>${room}</em> has been reserved.</p>
    <p class="conf-sub">Please keep your reservation number for check-in.<br>We look forward to welcoming you.</p>
    <button class="conf-close-btn" id="conf-close-btn">Close</button>
  `;
  conf.style.display = "flex";

  document.getElementById("conf-close-btn").addEventListener("click", () => {
    playSfx(sfxButton);
    setReserve(false);
  });
}

document.querySelector(".reserve-submit").addEventListener("click", () => {
  playSfx(sfxButton);

  const fields = document.querySelectorAll("#reserve-panel select, #reserve-panel input");
  const room      = fields[0].value;
  const guests    = fields[1].value;
  const arrival   = fields[2].value;
  const departure = fields[3].value;
  const name      = fields[4].value.trim();

  if (!room || !arrival || !departure || !name) {
    fields.forEach((f) => {
      if (!f.value.trim()) f.style.borderColor = "rgba(203,100,100,0.6)";
      else f.style.borderColor = "";
    });
    return;
  }

  fields.forEach((f) => (f.style.borderColor = ""));
  const reservationNumber = generateReservationNumber();
  saveReservation({
    id: reservationNumber,
    timestamp: new Date().toISOString(),
    room,
    guests,
    arrival,
    departure,
    name,
  });
  fields.forEach((f) => (f.value = ""));
  showConfirmation(reservationNumber, name, room);
});

/* ============================================
   CANVAS LIGHT SYSTEM
   ============================================ */
const lightCanvas = document.createElement("canvas");
lightCanvas.id = "light-canvas";
Object.assign(lightCanvas.style, {
  position: "fixed",
  inset: "0",
  width: "100%",
  height: "100%",
  pointerEvents: "none",
  zIndex: "9998",
  mixBlendMode: "hard-light",
});
document.body.appendChild(lightCanvas);
const lightCtx = lightCanvas.getContext("2d");

function resizeLightCanvas() {
  lightCanvas.width  = window.innerWidth;
  lightCanvas.height = window.innerHeight;
}
resizeLightCanvas();
window.addEventListener("resize", resizeLightCanvas);

let rawMouseX = window.innerWidth  / 2;
let rawMouseY = window.innerHeight / 2;
let flickerIntensity = 1;
let flickerTimer = 0;
let lightX = rawMouseX;
let lightY = rawMouseY;
let hitFrame = 0;
const HIT_EVERY = 4;

document.addEventListener("mousemove", (e) => {
  rawMouseX = e.clientX;
  rawMouseY = e.clientY;
  cursorOrb.style.left = e.clientX + "px";
  cursorOrb.style.top  = e.clientY + "px";
});

function flicker() {
  flickerTimer++;
  const r = Math.random();
  if      (r > 0.995) flickerIntensity = 0.88 + Math.random() * 0.06; // Flicker on cursor
  else if (r > 0.96)  flickerIntensity = 0.93 + Math.random() * 0.04; // Flicker on cursor
  else                flickerIntensity = 0.97 + Math.random() * 0.03; // Flicker on cursor
  if (flickerTimer % 300 === 0) flickerIntensity = 0.92 + Math.random() * 0.06; // Flicker on cursor
}

function animateLights() {
  flicker();
  const reserveOpen = document.body.classList.contains("reserve-open");

  if (!reserveOpen) {
    lightX += (rawMouseX - lightX) * 0.12;
    lightY += (rawMouseY - lightY) * 0.12;
  }

  const W  = lightCanvas.width;
  const H  = lightCanvas.height;
  const fi = flickerIntensity;

  lightCtx.clearRect(0, 0, W, H);

  if (!reserveOpen) {
    const vignette = lightCtx.createRadialGradient(lightX, lightY, 0, lightX, lightY, Math.max(W, H) * 0.6);
    vignette.addColorStop(0,    `rgba(0,0,0,0)`);
    vignette.addColorStop(0.2,  `rgba(0,0,0,${0.1  * fi})`);
    vignette.addColorStop(0.45, `rgba(0,0,0,${0.3  * fi})`);
    vignette.addColorStop(0.7,  `rgba(0,0,0,0.20)`);
    vignette.addColorStop(1.0,  `rgba(0,0,0,0.45)`);
    lightCtx.fillStyle = vignette;
    lightCtx.fillRect(0, 0, W, H);

    const rv  = Math.round(255 * fi);
    const gv  = Math.round(245 * fi);
    const bv  = Math.round(210 * fi);
    const key = lightCtx.createRadialGradient(lightX, lightY, 0, lightX, lightY, Math.min(W, H) * 0.45);
    key.addColorStop(0,   `rgba(${rv},${gv},${bv},${0.08 * fi})`);
    key.addColorStop(0.4, `rgba(${rv},${Math.round(230 * fi)},${Math.round(170 * fi)},${0.02 * fi})`);
    key.addColorStop(1,   `rgba(0,0,0,0)`);
    lightCtx.save();
    lightCtx.globalCompositeOperation = "source-over";
    lightCtx.globalAlpha = fi;
    lightCtx.fillStyle = key;
    lightCtx.fillRect(0, 0, W, H);
    lightCtx.restore();
  }

  if (candleGlow) {
    candleGlow.style.opacity = ((0.6 + Math.random() * 0.35) * fi).toFixed(3);
  }

  const onNav    = rawMouseY < 82;
  const onBottom = rawMouseY > window.innerHeight - 82;
  if (reserveOpen || onNav || onBottom) {
    cursorOrb.classList.remove("active");
  } else {
    cursorOrb.classList.add("active");
  }

  hitFrame++;
  if (hitFrame % HIT_EVERY === 0) {
    const hit    = document.elementFromPoint(rawMouseX, rawMouseY);
    const onDoor = !reserveOpen && hit && (
      hit.classList.contains("face")       ||
      hit.classList.contains("wood-grain") ||
      hit.classList.contains("handle")
    );
    if (onDoor) {
      const scene  = hit.closest(".scene");
      const isOpen = scene && scene.classList.contains("open");
      doorLabel.textContent   = isOpen ? "click to close" : "click to open";
      doorLabel.style.opacity = "1";
    } else {
      doorLabel.style.opacity = "0";
    }
    doorLabel.style.left = rawMouseX + "px";
    doorLabel.style.top  = rawMouseY + "px";
  }

  requestAnimationFrame(animateLights);
}

animateLights();

/* ============================================
   DOOR SIZES & TOGGLE (responsive on desktops)
   ============================================ */
function updateDoors() {
  document.querySelectorAll(".scene").forEach((scene) => {
    const w = scene.offsetWidth;
    const h = scene.offsetHeight;
    scene.querySelectorAll(".face.right").forEach((el) => {
      el.style.transform = `rotateY(90deg) translateZ(${w - 5}px)`;
    });
    scene.querySelectorAll(".face.bottom").forEach((el) => {
      el.style.transform = `rotateX(-90deg) translateZ(${h - 5}px)`;
    });
  });
}

document.querySelectorAll(".scene").forEach((scene) => {
  scene.addEventListener("click", () => {
    const wasOpen = scene.classList.contains("open");
    scene.classList.toggle("open");
    playSfx(wasOpen ? sfxDoorClose : sfxDoorOpen);
    doorLabel.style.opacity = "0";

    if (!wasOpen) {
      const rect = scene.getBoundingClientRect();
      const cx = rect.left + rect.width  / 2;
      const cy = rect.top  + rect.height / 2;
      zoomRoot.style.transformOrigin = `${cx}px ${cy}px`;
      zoomRoot.style.willChange      = "transform";
      zoomRoot.style.transition      = "transform 1s cubic-bezier(0.2, 0.7, 0.2, 1)";
      zoomRoot.style.transform       = "scale(1.06)";
    } else {
      zoomRoot.style.willChange = "transform";
      zoomRoot.style.transition = "transform 0.9s cubic-bezier(0.4, 0, 0.2, 1)";
      zoomRoot.style.transform  = "scale(1)";
    }

    zoomRoot.addEventListener("transitionend", () => {
      zoomRoot.style.willChange = "auto";
    }, { once: true });
  });
});

updateDoors();
window.addEventListener("resize", updateDoors);

/* ============================================
   WINDOW LIGHT SHAFT CONNECTOR, clip path % states
   ============================================ */
const CONNECTOR_PCTS = [
  [66.17, 81.93],
  [71.37, 90.23],
  [92.60, 90.13],
  [97.60, 56.20],
  [97.28, 24.98],
  [92.41, 26.58],
  [73.86, 70.85],
];

function updateConnector() {
  const polygon = `polygon(${CONNECTOR_PCTS.map(
    ([xp, yp]) => `${xp.toFixed(3)}% ${yp.toFixed(3)}%`,
  ).join(", ")})`;
  const shape = document.querySelector(".connector-shape");
  const dust  = document.querySelector(".connector-dust");
  if (shape) shape.style.clipPath = polygon;
  if (dust)  dust.style.clipPath  = polygon;
}

updateConnector();
window.addEventListener("resize", updateConnector);

/* ============================================
   CONNECTOR DUST (thanks AI)
   · ImageData pixel writes (1 putImageData/frame)
   · Pre-baked scanline clip mask (no per-particle PIP)
   · Struct-of-arrays layout (cache friendly)
   · Particles outside mask skipped before any draw
   · Counts: 500 + 400 + 200 = 1100
   ============================================ */
(function connectorDust() {
  const canvas = document.getElementById("connector-dust-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d", { willReadFrequently: false });

  const LUT     = 4096;
  const LUT_INV = LUT / (Math.PI * 2);
  const sinLUT  = new Float32Array(LUT);
  for (let i = 0; i < LUT; i++) sinLUT[i] = Math.sin((i / LUT) * Math.PI * 2);
  const fastSin = (v) => sinLUT[((v * LUT_INV) | 0) & (LUT - 1)];

  const COUNTS  = [700, 600, 350, 500];
  const SPEEDS  = [1.0, 0.65, 0.35, 0.15];
  const ALPHAS  = [0.99, 0.92, 0.72, 0.55];
  const FLICK_D = [0.35, 0.25, 0.18, 0.12];
  const TOTAL   = COUNTS.reduce((a, b) => a + b, 0);

  const px        = new Float32Array(TOTAL);
  const py        = new Float32Array(TOTAL);
  const speedX    = new Float32Array(TOTAL);
  const speedY    = new Float32Array(TOTAL);
  const wobbleF   = new Float32Array(TOTAL);
  const wobbleA   = new Float32Array(TOTAL);
  const wobbleO   = new Float32Array(TOTAL);
  const flickerF  = new Float32Array(TOTAL);
  const flickerP  = new Float32Array(TOTAL);
  const baseAlpha = new Float32Array(TOTAL);
  const flickD    = new Float32Array(TOTAL);
  const pt        = new Int32Array(TOTAL);

  let W = 0, H = 0;
  let clipMask    = null;
  let imageBuffer = null;
  let pixels      = null;

  function rebuildMask(w, h) {
    W = w; H = h;
    clipMask    = new Uint8Array(w * h);
    imageBuffer = ctx.createImageData(w, h);
    pixels      = new Uint32Array(imageBuffer.data.buffer);

    const polyXs = CONNECTOR_PCTS.map(([xp]) => (xp / 100) * w);
    const polyYs = CONNECTOR_PCTS.map(([, yp]) => (yp / 100) * h);
    const n = polyXs.length;

    for (let y = 0; y < h; y++) {
      const xs = [];
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const yi = polyYs[i], yj = polyYs[j];
        if ((yi <= y && yj > y) || (yj <= y && yi > y)) {
          xs.push(polyXs[i] + ((y - yi) / (yj - yi)) * (polyXs[j] - polyXs[i]));
        }
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const x0 = Math.max(0, Math.ceil(xs[k]));
        const x1 = Math.min(w - 1, Math.floor(xs[k + 1]));
        clipMask.fill(1, y * w + x0, y * w + x1 + 1);
      }
    }
  }

  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    rebuildMask(canvas.width, canvas.height);
    for (let i = 0; i < TOTAL; i++) {
      px[i] = Math.random() * canvas.width;
      py[i] = Math.random() * canvas.height;
    }
  }

  let idx = 0;
  for (let layer = 0; layer < COUNTS.length; layer++) {
    for (let n = 0; n < COUNTS[layer]; n++, idx++) {
      px[idx]        = Math.random() * (window.innerWidth  || 1920);
      py[idx]        = Math.random() * (window.innerHeight || 1080);
      speedX[idx]    = (0.06 + Math.random() * 0.18) * SPEEDS[layer];
      speedY[idx]    = -(0.003 + Math.random() * 0.025) * SPEEDS[layer];
      wobbleF[idx]   = 0.002 + Math.random() * 0.005;
      wobbleA[idx]   = 0.06  + Math.random() * 0.2;
      wobbleO[idx]   = Math.random() * 6.2832;
      flickerF[idx]  = 0.012 + Math.random() * 0.05;
      flickerP[idx]  = Math.random() * 6.2832;
      baseAlpha[idx] = ALPHAS[layer];
      flickD[idx]    = FLICK_D[layer];
      pt[idx]        = (Math.random() * 3000) | 0;
    }
  }

  resize();
  window.addEventListener("resize", resize);

  const DR = 255, DG = 240, DB = 200;

  function drawDust() {
    if (!pixels) { requestAnimationFrame(drawDust); return; }

    pixels.fill(0);

    for (let i = 0; i < TOTAL; i++) {
      pt[i]++;
      px[i] -= speedX[i];
      py[i] += speedY[i] + fastSin(pt[i] * wobbleF[i] + wobbleO[i]) * wobbleA[i] * 0.01;

      if (px[i] < -4) {
        px[i] = W + 4;
        py[i] = Math.random() * H;
        pt[i] = (Math.random() * 3000) | 0;
      }

      const ix = px[i] | 0;
      const iy = py[i] | 0;

      if (ix < 0 || ix >= W || iy < 0 || iy >= H) continue;
      if (clipMask[iy * W + ix] === 0) continue;

      const a  = Math.max(0.04, Math.min(0.98, baseAlpha[i] +
                   fastSin(pt[i] * flickerF[i] + flickerP[i]) * flickD[i] * 0.25));
      const ai = (a * 255) | 0;

      pixels[iy * W + ix] = (ai << 24) | (DB << 16) | (DG << 8) | DR;
    }

    ctx.putImageData(imageBuffer, 0, 0);
    requestAnimationFrame(drawDust);
  }

  drawDust();
})();

/* ============================================
   ELEVATOR DOORS
   ============================================ */
(function elevatorDoors() {
  const doors = document.getElementById("elevator-doors");
  if (!doors) return;

  const topNav       = document.querySelector(".top-nav");
  const originalHTML = topNav.innerHTML;

  // fae in nav after loading is done
  const navContent = document.createElement("div");
  navContent.style.cssText = "display:contents;";
  navContent.innerHTML = `<h1 style="grid-column:1/-1;font-size:1.8rem;letter-spacing:8px;opacity:0;transition:opacity 0.8s ease;">Enable sound and click anywhere to start</h1>`;

  topNav.innerHTML = "";
  topNav.appendChild(navContent);

  // Fade in the prompt after loading is done
  document.addEventListener("loading-done", () => {
    const h1 = navContent.querySelector("h1");
    if (h1) setTimeout(() => { h1.style.opacity = "0.6"; }, 80);
  }, { once: true });

  function setNavChildOpacity(val, withTransition) {
    Array.from(navContent.children).forEach((child) => {
      child.style.transition = withTransition ? "opacity 0.5s ease" : "none";
      child.style.opacity    = val;
    });
  }

  function openDoors() {
    doors.classList.add("open");
    setNavChildOpacity("0", true);

    setTimeout(() => {
      navContent.innerHTML = originalHTML;

      setNavChildOpacity("0", false);
      void navContent.offsetWidth; 
      setNavChildOpacity("1", true);

      const newBtnSound   = document.getElementById("btn-sound");
      const newBtnReserve = document.getElementById("btn-reserve");

      if (newBtnSound) {
        newBtnSound.addEventListener("click", () => {
          playSfx(sfxButton);
          setSound(!soundOn);
        });
      }

      if (newBtnReserve) {
        newBtnReserve.addEventListener("click", (e) => {
          e.stopPropagation();
          playSfx(sfxButton);
          setReserve(!document.body.classList.contains("reserve-open"));
        });
      }

      if (soundOn) {
        bgAudio.volume = document.body.classList.contains("reserve-open") ? 0.04 : 0.3;
        bgAudio.play().catch(() => {});
      }
    }, 500);

    doors.addEventListener("transitionend", () => {
      doors.classList.add("done");
    }, { once: true });
  }

  doors.addEventListener("click", openDoors, { once: true });

  // Only trigger switch on keydown if not typing in an input/select/textarea 
  function onKeyDown(e) {
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
    openDoors();
  }
  document.addEventListener("keydown", onKeyDown, { once: true });
})();