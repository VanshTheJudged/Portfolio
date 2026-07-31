/* ═══════════════════════════════════════════════════════════════════════════
   STEVE — interactive 3D Minecraft character.

   Real Steve, not the half-baked v1 with flat colors: a full 64x64 skin
   texture is drawn on a canvas, then UV-mapped onto every face of every
   body part so shirt/sleeves/hair/hands land where they should.

   Fails open: if Three.js, WebGL, OrbitControls, or the shader path breaks,
   the static <picture> fallback stays visible.
   ═══════════════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  const mount = document.querySelector('#steveMount');
  if (!mount || !window.THREE) return;

  try {
    const t = document.createElement('canvas');
    if (!(t.getContext('webgl2') || t.getContext('webgl'))) return;
  } catch (e) { return; }

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── COLOURS ────────────────────────────────────────────────────────
     Sampled to feel like the classic Steve skin without cloning it. */
  const SKIN     = '#F9C49A';
  const SKIN_D   = '#D9915B';
  const HAIR     = '#2A190E';
  const SHIRT    = '#00B0B0';
  const SHIRT_D  = '#006F6F';
  const PANTS    = '#3B3B7A';
  const PANTS_D  = '#232351';
  const SHOES    = '#4B382A';
  const EYE_W    = '#EAEAEA';
  const EYE_I    = '#3B4EA0';
  const MOUTH    = '#4E2E14';


  /* ── SKIN TEXTURE ───────────────────────────────────────────────────
     Modern 64x64 layout. Every body part reads from the correct region;
     the UV helper below points each face at the right rectangle. */
  const SKIN_SIZE = 64;
  const skinCanvas = document.createElement('canvas');
  skinCanvas.width = skinCanvas.height = SKIN_SIZE;
  drawSteveSkin(skinCanvas.getContext('2d'));

  const skinTex = new THREE.CanvasTexture(skinCanvas);
  skinTex.magFilter = THREE.NearestFilter;
  skinTex.minFilter = THREE.NearestFilter;
  skinTex.generateMipmaps = false;
  if ('colorSpace' in skinTex) skinTex.colorSpace = THREE.SRGBColorSpace;
  else if (THREE.sRGBEncoding) skinTex.encoding = THREE.sRGBEncoding;

  function drawSteveSkin(ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, SKIN_SIZE, SKIN_SIZE);

    // ── HEAD (rows 0..15) ─────────────────────────────────────────
    // Base skin over the whole head band, then hair on top/back/sides.
    fill(ctx, 0, 8, 32, 8, SKIN);
    fill(ctx, 8, 0, 16, 8, SKIN);          // top + bottom (chin)
    fill(ctx, 8, 0, 8, 8, HAIR);           // top of head (hair)
    fill(ctx, 24, 8, 8, 8, HAIR);          // back of head
    // hair drops onto forehead + temples on the front face
    fill(ctx, 8, 8, 8, 2, HAIR);
    fill(ctx, 0, 8, 8, 3, HAIR);           // right side top → hair
    fill(ctx, 16, 8, 8, 3, HAIR);          // left side top → hair
    fill(ctx, 8, 10, 1, 2, HAIR);          // right sideburn edge
    fill(ctx, 15, 10, 1, 2, HAIR);         // left sideburn edge

    // Face (front face is the 8x8 block starting at (8, 8))
    // Eyes at rows 12-13, 2 pixels wide each
    fill(ctx, 9, 12, 2, 2, EYE_W);
    fill(ctx, 13, 12, 2, 2, EYE_W);
    fill(ctx, 10, 12, 1, 2, EYE_I);        // right iris
    fill(ctx, 13, 12, 1, 2, EYE_I);        // left iris
    // Nose
    fill(ctx, 11, 13, 2, 1, SKIN_D);
    // Mustache / beard row
    fill(ctx, 10, 14, 4, 1, MOUTH);
    fill(ctx, 11, 15, 2, 1, MOUTH);

    // ── BODY (16..39, 16..31) ────────────────────────────────────
    fill(ctx, 16, 16, 24, 16, SHIRT);
    // Faux shadow along body sides for a hint of dimension
    fill(ctx, 16, 16, 4, 4, SHIRT_D);      // right-side top corner
    fill(ctx, 36, 16, 4, 4, SHIRT_D);      // left-side top corner

    // ── RIGHT ARM (40..55, 16..31) ───────────────────────────────
    // Whole arm skin, then a sleeve painted over the top 4 rows.
    fill(ctx, 40, 16, 16, 16, SKIN);
    fill(ctx, 40, 20, 16, 4, SHIRT);       // sleeve wrap on sides
    fill(ctx, 44, 16, 4, 4, SHIRT);        // sleeve top face

    // ── RIGHT LEG (0..15, 16..31) ────────────────────────────────
    fill(ctx, 0, 16, 16, 16, PANTS);
    fill(ctx, 4, 16, 8, 4, PANTS);         // top face (hip)
    fill(ctx, 8, 16, 4, 4, SHOES);         // bottom face (sole)
    fill(ctx, 0, 30, 16, 2, SHOES);        // shoe rim on the four sides
    fill(ctx, 0, 20, 4, 12, PANTS_D);      // outer-leg shadow stripe

    // ── LEFT ARM (32..47, 48..63) — mirror of right arm ──────────
    fill(ctx, 32, 48, 16, 16, SKIN);
    fill(ctx, 32, 52, 16, 4, SHIRT);
    fill(ctx, 36, 48, 4, 4, SHIRT);

    // ── LEFT LEG (16..31, 48..63) ────────────────────────────────
    fill(ctx, 16, 48, 16, 16, PANTS);
    fill(ctx, 20, 48, 8, 4, PANTS);
    fill(ctx, 24, 48, 4, 4, SHOES);
    fill(ctx, 16, 62, 16, 2, SHOES);
    fill(ctx, 28, 52, 4, 12, PANTS_D);     // outer-leg shadow stripe
  }

  function fill(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }


  /* ── UV MAPPING ─────────────────────────────────────────────────────
     Point each BoxGeometry face at a pixel rectangle in the skin texture.

     Three.js BoxGeometry face order is +X, -X, +Y, -Y, +Z, -Z.  For each
     face, the four vertex UVs are in order: top-left, top-right,
     bottom-left, bottom-right, in UV space where Y=0 is the bottom of the
     texture. We convert pixel coords (top-left origin, Y-down) into that. */
  function setFaceUV(geo, faceIndex, px, py, pw, ph) {
    const uv = geo.attributes.uv;
    const u1 = px / SKIN_SIZE;
    const u2 = (px + pw) / SKIN_SIZE;
    const v1 = 1 - py / SKIN_SIZE;
    const v2 = 1 - (py + ph) / SKIN_SIZE;
    const base = faceIndex * 4;
    uv.setXY(base,     u1, v1);
    uv.setXY(base + 1, u2, v1);
    uv.setXY(base + 2, u1, v2);
    uv.setXY(base + 3, u2, v2);
    uv.needsUpdate = true;
  }

  function mapBox(geo, faces) {
    // faces = [right, left, top, bottom, front, back], each = [x, y, w, h]
    faces.forEach((rect, i) => setFaceUV(geo, i, ...rect));
  }


  /* ── SCENE ──────────────────────────────────────────────────────── */

  const scene = new THREE.Scene();
  /* Steve stands ~3.8 units tall (arms extended). At the old FOV/distance the
     legs clipped off the bottom of the canvas. Wider FOV + slight back-off
     fits him with a comfortable margin on both axes. */
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0.25, 7.2);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
  else if ('outputEncoding' in renderer && THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
  mount.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', 'Interactive Minecraft character — drag to rotate');
  renderer.domElement.setAttribute('role', 'img');

  scene.add(new THREE.AmbientLight(0xffffff, 0.85));
  const key = new THREE.DirectionalLight(0xffffff, 0.55);
  key.position.set(1.5, 3.5, 2.5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffb060, 0.32);
  rim.position.set(-2.5, 1.5, -2);
  scene.add(rim);


  /* ── BUILD STEVE ────────────────────────────────────────────────── */

  const S = 0.12;   // 1 minecraft pixel → 0.12 world units

  function skinnedBox(w, h, d, faces) {
    const geo = new THREE.BoxGeometry(w * S, h * S, d * S);
    mapBox(geo, faces);
    return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: skinTex, transparent: false }));
  }

  const steve = new THREE.Group();

  // Head — 8×8×8.
  const head = skinnedBox(8, 8, 8, [
    [16, 8, 8, 8],   // +X  right cheek (Steve's left in his own frame)
    [0,  8, 8, 8],   // -X  left cheek  (Steve's right)
    [8,  0, 8, 8],   // +Y  top (hair)
    [16, 0, 8, 8],   // -Y  chin
    [8,  8, 8, 8],   // +Z  face
    [24, 8, 8, 8],   // -Z  back of head
  ]);
  head.name = 'head';
  head.position.y = 10 * S;
  steve.add(head);

  // Body — 8×12×4.
  const body = skinnedBox(8, 12, 4, [
    [28, 20, 4, 12], // +X  right side
    [16, 20, 4, 12], // -X  left side
    [20, 16, 8, 4],  // +Y  shoulders
    [28, 16, 8, 4],  // -Y  hem
    [20, 20, 8, 12], // +Z  chest
    [32, 20, 8, 12], // -Z  back
  ]);
  steve.add(body);

  // A pivoted limb: the pivot is at the shoulder/hip, and the geometry
  // hangs below by half its height so it swings from the top.
  function limb(name, xoff, isLeg, faces) {
    const pivot = new THREE.Group();
    pivot.name = name;
    pivot.position.set(xoff, isLeg ? -6 * S : 6 * S, 0);
    const mesh = skinnedBox(4, 12, 4, faces);
    mesh.position.y = -6 * S;
    pivot.add(mesh);
    steve.add(pivot);
    return pivot;
  }

  // Steve's own right arm sits at world -X (Steve faces +Z toward the camera).
  const rightArm = limb('rightArm', -6 * S, false, [
    [48, 20, 4, 12], // +X  inner (toward body)
    [40, 20, 4, 12], // -X  outer
    [44, 16, 4, 4],  // +Y  shoulder
    [48, 16, 4, 4],  // -Y  hand
    [44, 20, 4, 12], // +Z  front
    [52, 20, 4, 12], // -Z  back
  ]);

  const leftArm = limb('leftArm', 6 * S, false, [
    [40, 52, 4, 12], // +X  outer (Steve's left = world +X)
    [48, 52, 4, 12], // -X  inner
    [36, 48, 4, 4],  // +Y  shoulder
    [40, 48, 4, 4],  // -Y  hand
    [36, 52, 4, 12], // +Z  front
    [44, 52, 4, 12], // -Z  back
  ]);

  const rightLeg = limb('rightLeg', -2 * S, true, [
    [8,  20, 4, 12], // +X inner
    [0,  20, 4, 12], // -X outer
    [4,  16, 4, 4],  // +Y hip
    [8,  16, 4, 4],  // -Y sole
    [4,  20, 4, 12], // +Z front
    [12, 20, 4, 12], // -Z back
  ]);

  const leftLeg = limb('leftLeg', 2 * S, true, [
    [24, 52, 4, 12], // +X outer
    [16, 52, 4, 12], // -X inner
    [20, 48, 4, 4],  // +Y hip
    [24, 48, 4, 4],  // -Y sole
    [20, 52, 4, 12], // +Z front
    [28, 52, 4, 12], // -Z back
  ]);

  /* Steve's model spans y=-2.16 (feet) to y=+1.6 (top of hair). Raise the
     group so his geometric centre sits at world y=0, then the camera's
     look-at target (0,0,0) frames him vertically. */
  steve.position.y = 0.28;
  scene.add(steve);


  /* ── CONTROLS ────────────────────────────────────────────────────── */

  let controls = null;
  if (window.THREE.OrbitControls) {
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.rotateSpeed = 0.7;
    controls.autoRotate = !prefersReduced;
    controls.autoRotateSpeed = 0.9;
    // Restrict vertical drag so users can't tilt him upside-down.
    controls.minPolarAngle = Math.PI * 0.25;
    controls.maxPolarAngle = Math.PI * 0.75;
    controls.target.set(0, 0, 0);

    const stopAuto = () => { controls.autoRotate = false; mount.classList.add('is-grabbed'); };
    ['pointerdown', 'touchstart'].forEach((ev) =>
      renderer.domElement.addEventListener(ev, stopAuto, { once: true, passive: true })
    );
  } else {
    // Fallback drag if OrbitControls didn't load.
    let dragging = false, lastX = 0, lastY = 0, targetY = 0.3, targetX = 0;
    const onDown = (e) => { dragging = true; const p = e.touches ? e.touches[0] : e; lastX = p.clientX; lastY = p.clientY; mount.classList.add('is-grabbed'); };
    const onMove = (e) => {
      if (!dragging) return;
      const p = e.touches ? e.touches[0] : e;
      targetY += (p.clientX - lastX) * 0.01;
      targetX += (p.clientY - lastY) * 0.01;
      targetX = Math.max(-0.6, Math.min(0.6, targetX));
      lastX = p.clientX; lastY = p.clientY;
    };
    const onUp = () => { dragging = false; };
    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    controls = { update() {
      steve.rotation.y += (targetY - steve.rotation.y) * 0.1;
      steve.rotation.x += (targetX - steve.rotation.x) * 0.1;
    }};
  }


  /* ── SIZE ───────────────────────────────────────────────────────── */

  function resize() {
    const w = mount.clientWidth;
    const h = mount.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(mount);
  resize();


  /* ── ANIMATION LOOP ─────────────────────────────────────────────── */

  const clock = new THREE.Clock();
  let firstFrame = true;

  function loop() {
    requestAnimationFrame(loop);
    const t = clock.getElapsedTime();

    if (!prefersReduced) {
      const swing = Math.sin(t * 2.2) * 0.18;
      leftArm.rotation.x  =  swing;
      rightArm.rotation.x = -swing;
      leftLeg.rotation.x  = -swing * 0.55;
      rightLeg.rotation.x =  swing * 0.55;
      head.rotation.y = Math.sin(t * 0.85) * 0.16;
      head.rotation.z = Math.sin(t * 0.6) * 0.03;
      steve.position.y = 0.28 + Math.sin(t * 2.2) * 0.018;
    }

    if (controls) controls.update();
    renderer.render(scene, camera);

    if (firstFrame) {
      firstFrame = false;
      requestAnimationFrame(() => {
        mount.classList.add('is-ready');
        const fig = mount.closest('.hero-figure');
        if (fig) fig.classList.add('has-3d');
      });
    }
  }
  loop();

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clock.stop(); else clock.start();
  });
})();
