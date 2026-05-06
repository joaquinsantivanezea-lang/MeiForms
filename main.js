/* ✦ MI MEI — Premium Particle Engine ✦ */

let scene, camera, renderer, particles;
let pointTexture;

const IS_MOBILE = window.innerWidth < 500;
const count     = IS_MOBILE ? 15000 : 35000;
let currentState = 'heart';
let heartbeatAnim = null;
let introActive  = true;

const introMessages = [
    { text: "Bienvenida Mei", color: [1.0, 0.38, 0.38] },
    { text: "Welcome Mei",   color: [0.38, 0.65, 1.0]  },
    { text: "Bem-vinda Mei", color: [0.38, 1.0,  0.58] },
    { text: "欢迎 Mei",       color: [1.0,  0.65, 0.25] },
    { text: "ようこそ Mei",   color: [0.75, 0.42, 1.0]  },
];

let introIndex = 0;

/* ─────────────────────────────────────────
   INIT
───────────────────────────────────────── */
function init() {
    scene    = new THREE.Scene();
    camera   = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });

    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 1);
    document.getElementById('container').appendChild(renderer.domElement);

    camera.position.z = IS_MOBILE ? 22 : 18;

    pointTexture = createCircleTexture();

    createParticles();
    setupEventListeners();
    animate();

    setTimeout(playIntroSequence, 800);
}

/* ─────────────────────────────────────────
   CIRCLE TEXTURE — sharp, defined particles
   OBJETIVO 1: gradiente más duro, menos glow
───────────────────────────────────────── */
function createCircleTexture() {
    const size = 64;
    const cv   = document.createElement('canvas');
    cv.width   = size; cv.height = size;
    const ctx  = cv.getContext('2d');
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0,  'rgba(255,255,255,1.0)');
    grad.addColorStop(0.25, 'rgba(255,255,255,0.85)');
    grad.addColorStop(0.55, 'rgba(255,255,255,0.15)');
    grad.addColorStop(1.0,  'rgba(255,255,255,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(cv);
    tex.needsUpdate = true;
    return tex;
}

/* ─────────────────────────────────────────
   HEART DISTRIBUTION — clean 3D parametric
───────────────────────────────────────── */
function heartPoint(i, total, scale) {
    const t = (i / total) * Math.PI * 2;
    const x2D = 16 * Math.pow(Math.sin(t), 3);
    const y2D =
        13 * Math.cos(t)
        - 5 * Math.cos(2 * t)
        - 2 * Math.cos(3 * t)
        - Math.cos(4 * t);
    const depth = (Math.random() - 0.5) * 1.2;
    const s = scale * 0.025;
    return {
        x: x2D * s,
        y: y2D * s + 2,
        z: depth
    };
}

/* ─────────────────────────────────────────
   CREATE PARTICLES
   OBJETIVO 1: NormalBlending + size reducido
───────────────────────────────────────── */
function createParticles() {
    const geometry  = new THREE.BufferGeometry();
    const posArray  = new Float32Array(count * 3);
    const colArray  = new Float32Array(count * 3);
    const sizeArray = new Float32Array(count);
    const scale     = IS_MOBILE ? 10 : 14;

    for (let i = 0; i < count; i++) {
        const p = heartPoint(i, count, scale);
        posArray[i*3]   = p.x;
        posArray[i*3+1] = p.y;
        posArray[i*3+2] = p.z;
        colArray[i*3]   = 1.0;
        colArray[i*3+1] = 0.62 + Math.random() * 0.1;
        colArray[i*3+2] = 0.62 + Math.random() * 0.1;
        sizeArray[i]    = 0.06 + Math.random() * 0.04;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    geometry.setAttribute('color',    new THREE.BufferAttribute(colArray, 3));

    const material = new THREE.PointsMaterial({
        size: IS_MOBILE ? 0.09 : 0.07,       // OBJETIVO 1: reducido (era 0.13 / 0.1)
        map: pointTexture,
        vertexColors: true,
        blending: THREE.NormalBlending,       // OBJETIVO 1: era AdditiveBlending
        transparent: true,
        depthWrite: false,
        opacity: 0,
        sizeAttenuation: true,
    });

    particles = new THREE.Points(geometry, material);
    scene.add(particles);
}

/* ─────────────────────────────────────────
   EXPLOSION — organic, non-spherical
───────────────────────────────────────── */
function explodeParticles() {
    stopHeartbeat();
    const pos = particles.geometry.attributes.position.array;

    for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const theta   = Math.random() * Math.PI * 2;
        const phi     = Math.random() * Math.PI;
        const radius  = 14 + Math.random() * 22;
        const drift   = (Math.random() - 0.48) * 12;

        const tx = Math.sin(phi) * Math.cos(theta) * radius;
        const ty = Math.sin(phi) * Math.sin(theta) * radius * 0.6 + drift;
        const tz = Math.cos(phi) * radius * 0.55 + (Math.random() - 0.5) * 8;

        const delay    = Math.random() * 0.18;
        const duration = 0.6 + Math.random() * 0.5;

        gsap.to(pos, {
            [i3]:   tx,
            [i3+1]: ty,
            [i3+2]: tz,
            duration,
            delay,
            ease: "expo.out",
            onUpdate: i === 0
                ? () => { particles.geometry.attributes.position.needsUpdate = true; }
                : null,
        });
    }
}

/* ─────────────────────────────────────────
   FADE
───────────────────────────────────────── */
function fadeParticles(val, duration = 1.0) {
    gsap.to(particles.material, { opacity: val, duration, ease: "power2.inOut" });
}

/* ─────────────────────────────────────────
   COLOR TRANSITION
───────────────────────────────────────── */
function transitionColor(targetRGB, duration = 1.2) {
    const cols = particles.geometry.attributes.color.array;
    const [r, g, b] = targetRGB;

    for (let i = 0; i < count; i += 8) {
        const i3 = i * 3;
        gsap.to(cols, {
            [i3]:   r + (Math.random() - 0.5) * 0.06,
            [i3+1]: g + (Math.random() - 0.5) * 0.06,
            [i3+2]: b + (Math.random() - 0.5) * 0.06,
            duration: duration + Math.random() * 0.3,
            ease: "power2.inOut",
            onUpdate: i === 0
                ? () => { particles.geometry.attributes.color.needsUpdate = true; }
                : null,
        });
    }
    for (let i = 0; i < count; i++) {
        if (i % 8 !== 0) {
            cols[i*3]   = r;
            cols[i*3+1] = g;
            cols[i*3+2] = b;
        }
    }
    particles.geometry.attributes.color.needsUpdate = true;
}

/* ─────────────────────────────────────────
   EMOJI COLOR EXTRACTOR
   OBJETIVO 2: detecta emoji y extrae color dominante
───────────────────────────────────────── */
function getEmojiColor(text) {
    const emojiRegex = /\p{Emoji_Presentation}|\p{Emoji}\uFE0F/u;
    const match = text.match(emojiRegex);
    if (!match) return null;

    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const ctx = cv.getContext('2d');
    ctx.font = '48px serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(match[0], 32, 34);

    const data = ctx.getImageData(0, 0, 64, 64).data;
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] > 30) {
            r += data[i];
            g += data[i + 1];
            b += data[i + 2];
            n++;
        }
    }
    if (n === 0) return null;
    return [r / n / 255, g / n / 255, b / n / 255];
}

/* ─────────────────────────────────────────
   TEXT POINTS — crisp, well-scaled
───────────────────────────────────────── */
function createTextPoints(text) {
    const canvas    = document.createElement('canvas');
    const ctx       = canvas.getContext('2d');
    const dpr       = Math.min(window.devicePixelRatio, 2);
    const fontSize  = IS_MOBILE ? 72 : 90;
    const maxWidth  = IS_MOBILE ? 520 : 660;
    const lineH     = fontSize * 1.3;

    ctx.font = `700 ${fontSize}px Arial, sans-serif`;
    const words = text.split(' ');
    let lines = [], cur = words[0];
    for (let i = 1; i < words.length; i++) {
        if (ctx.measureText(cur + ' ' + words[i]).width < maxWidth) cur += ' ' + words[i];
        else { lines.push(cur); cur = words[i]; }
    }
    lines.push(cur);

    canvas.width  = (maxWidth + 120) * dpr;
    canvas.height = (lines.length * lineH + 120) * dpr;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = 'white';
    ctx.font      = `700 ${fontSize}px Arial, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.textAlign    = 'center';
    const cw = (maxWidth + 120) / 2;
    const ch = (lines.length * lineH + 120) / 2;

    lines.forEach((line, idx) => {
        const y = ch - ((lines.length - 1) * lineH) / 2 + idx * lineH;
        ctx.fillText(line, cw, y);
    });

    const data   = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const pixels = [];
    const stride = IS_MOBILE ? 2 : 1;
    for (let y = 0; y < canvas.height; y += stride) {
        for (let x = 0; x < canvas.width; x += stride) {
            if (data[(y * canvas.width + x) * 4] > 100) pixels.push({ x, y });
        }
    }

    const scaleFactor = IS_MOBILE ? 0.018 : 0.016;
    const scaleX = scaleFactor / dpr;
    const scaleY = scaleFactor / dpr;

    const pts = [];
    for (let i = 0; i < count; i++) {
        const p = pixels[i % pixels.length];
        pts.push({
            x:  (p.x - canvas.width  / 2) * scaleX,
            y: -(p.y - canvas.height / 2) * scaleY,
            z:  (Math.random() - 0.5) * 0.15,
        });
    }
    return pts;
}

/* ─────────────────────────────────────────
   MORPH TO TEXT
───────────────────────────────────────── */
function morphToText(text) {
    currentState = 'text';
    stopHeartbeat();

    const pts = createTextPoints(text);
    const pos = particles.geometry.attributes.position.array;

    for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        gsap.to(pos, {
            [i3]:   pts[i].x,
            [i3+1]: pts[i].y,
            [i3+2]: pts[i].z,
            duration: 1.6 + Math.random() * 0.4,
            ease: "expo.inOut",
            onUpdate: i === 0
                ? () => { particles.geometry.attributes.position.needsUpdate = true; }
                : null,
        });
    }

    gsap.to(particles.rotation, { y: 0, duration: 1.2, ease: "power3.out" });
}

/* ─────────────────────────────────────────
   MORPH TO HEART
───────────────────────────────────────── */
function morphToHeart() {
    currentState = 'heart';
    const pos   = particles.geometry.attributes.position.array;
    const scale = IS_MOBILE ? 10 : 14;

    for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const p  = heartPoint(i, count, scale);
        gsap.to(pos, {
            [i3]:   p.x,
            [i3+1]: p.y,
            [i3+2]: p.z,
            duration: 2.2 + Math.random() * 0.6,
            ease: "power3.inOut",
            onUpdate: i === 0
                ? () => { particles.geometry.attributes.position.needsUpdate = true; }
                : null,
        });
    }

    setTimeout(startHeartbeat, 2800);
}

/* ─────────────────────────────────────────
   RESET TO HEART
   OBJETIVO 3: botón reset
───────────────────────────────────────── */
function resetToHeart() {
    if (introActive) return;
    document.getElementById('morphText').value = '';
    transitionColor([1.0, 0.55, 0.55], 1.2);
    morphToHeart();
    fadeParticles(0.85, 0.8);
}

/* ─────────────────────────────────────────
   HEARTBEAT — subtle, smooth scale pulse
───────────────────────────────────────── */
function startHeartbeat() {
    if (currentState !== 'heart') return;
    stopHeartbeat();

    const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.5 });
    tl.to(particles.scale, { x: 1.06, y: 1.06, z: 1.06, duration: 0.18, ease: "power2.out" })
      .to(particles.scale, { x: 1.0,  y: 1.0,  z: 1.0,  duration: 0.22, ease: "power2.in"  })
      .to(particles.scale, { x: 1.04, y: 1.04, z: 1.04, duration: 0.14, ease: "power2.out" })
      .to(particles.scale, { x: 1.0,  y: 1.0,  z: 1.0,  duration: 0.30, ease: "power2.inOut" });

    heartbeatAnim = tl;
}

function stopHeartbeat() {
    if (heartbeatAnim) {
        heartbeatAnim.kill();
        heartbeatAnim = null;
        gsap.to(particles.scale, { x: 1, y: 1, z: 1, duration: 0.4, ease: "power2.out" });
    }
}

/* ─────────────────────────────────────────
   INTRO SEQUENCE
───────────────────────────────────────── */
function playIntroSequence() {
    if (introIndex >= introMessages.length) {
        fadeParticles(0, 0.7);
        setTimeout(() => {
            introActive = false;
            transitionColor([1.0, 0.55, 0.55], 1.5);
            morphToHeart();
            fadeParticles(0.85, 1.5);
        }, 900);
        return;
    }

    const { text, color } = introMessages[introIndex];

    if (introIndex === 0) {
        explodeParticles();
        setTimeout(() => showIntroText(text, color), 350);
    } else {
        fadeParticles(0, 0.35);
        setTimeout(() => showIntroText(text, color), 450);
    }
}

function showIntroText(text, color) {
    morphToText(text);
    transitionColor(color, 0.9);
    fadeParticles(0.92, 0.7);

    introIndex++;
    const delay = text.length > 20 ? 5000 : 3800;
    setTimeout(playIntroSequence, delay);
}

/* ─────────────────────────────────────────
   EVENT LISTENERS
───────────────────────────────────────── */
function setupEventListeners() {
    const btn      = document.getElementById('typeBtn');
    const input    = document.getElementById('morphText');
    const resetBtn = document.getElementById('resetBtn');

    // OBJETIVO 2: detectar emoji y aplicar color automático
    const trigger = () => {
        if (!introActive && input.value.trim()) {
            const text = input.value.trim();
            stopHeartbeat();
            const emojiColor = getEmojiColor(text);
            if (emojiColor) {
                transitionColor(emojiColor, 1.0);
            } else {
                transitionColor([1.0, 0.55, 0.55], 1.0);
            }
            morphToText(text);
        }
    };

    if (btn)      btn.addEventListener('click', trigger);
    if (input)    input.addEventListener('keypress', e => { if (e.key === 'Enter') trigger(); });
    if (resetBtn) resetBtn.addEventListener('click', resetToHeart); // OBJETIVO 3

    document.addEventListener('dblclick', () => {
        if (!introActive && currentState === 'text') {
            transitionColor([1.0, 0.55, 0.55], 1.2);
            morphToHeart();
            fadeParticles(0.85, 0.8);
        }
    });
}

/* ─────────────────────────────────────────
   ANIMATE LOOP
───────────────────────────────────────── */
function animate() {
    requestAnimationFrame(animate);

    if (currentState === 'heart') {
        particles.rotation.y += 0.003;
        particles.rotation.x = 0;
    } else {
        particles.rotation.y *= 0.92;
        particles.rotation.x = 0;
    }

    renderer.render(scene, camera);
}

/* ─────────────────────────────────────────
   RESIZE
───────────────────────────────────────── */
window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
});


init();
