import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

/**
 * 小狗踢足球 — 3D 互动场景
 * 使用 Three.js 几何、光照、材质实现，无雾化，支持鼠标/触摸拖拽。
 */

// ------------------------------------------------------------------
// 工具函数
// ------------------------------------------------------------------

function createCanvasTexture(width, height, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

function createFurMaterial(color) {
  // 在颜色上叠加轻微噪声，让“毛发”更有层次
  const map = createCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const len = 1 + Math.random() * 3;
      const angle = Math.random() * Math.PI;
      ctx.strokeStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
      ctx.stroke();
    }
  });
  map.repeat.set(3, 3);
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    map,
    roughness: 0.92,
    metalness: 0.0,
    bumpMap: map,
    bumpScale: 0.015,
  });
}

function createGrassBladeTexture() {
  return createCanvasTexture(64, 128, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0, '#4a8f30');
    grad.addColorStop(0.6, '#7cb342');
    grad.addColorStop(1, '#aed581');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    // 用半透明边缘做出草叶的尖细感
    ctx.globalCompositeOperation = 'destination-in';
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.quadraticCurveTo(w, h * 0.3, w * 0.85, h);
    ctx.lineTo(w * 0.15, h);
    ctx.quadraticCurveTo(0, h * 0.3, w / 2, 0);
    ctx.fill();
  });
}

function createGroundTexture() {
  return createCanvasTexture(1024, 1024, (ctx, w, h) => {
    // 底色：不均匀草地
    const base = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.75);
    base.addColorStop(0, '#7cb342');
    base.addColorStop(0.55, '#689f38');
    base.addColorStop(1, '#558b2f');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    // 随机斑驳
    for (let i = 0; i < 24000; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = 1 + Math.random() * 2.5;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 淡淡的同心圆，暗示球场
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, h * 0.35, 0, Math.PI * 2);
    ctx.stroke();
  });
}

function createSoccerBallTexture() {
  // 标准足球展开：中心正五边形 + 周围五边形/六边形
  return createCanvasTexture(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    const pentagons = [
      { x: w * 0.5, y: h * 0.5, s: 60 },
      { x: w * 0.15, y: h * 0.25, s: 42 },
      { x: w * 0.85, y: h * 0.25, s: 42 },
      { x: w * 0.15, y: h * 0.75, s: 42 },
      { x: w * 0.85, y: h * 0.75, s: 42 },
      { x: w * 0.35, y: h * 0.12, s: 36 },
      { x: w * 0.65, y: h * 0.12, s: 36 },
      { x: w * 0.35, y: h * 0.88, s: 36 },
      { x: w * 0.65, y: h * 0.88, s: 36 },
    ];

    ctx.fillStyle = '#1a1a1a';
    pentagons.forEach((p) => drawPentagon(ctx, p.x, p.y, p.s));

    // 用细黑线连接，模拟五边形/六边形缝线
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 40; i++) {
      const x1 = Math.random() * w;
      const y1 = Math.random() * h;
      const x2 = x1 + (Math.random() - 0.5) * 120;
      const y2 = y1 + (Math.random() - 0.5) * 120;
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.stroke();
  });
}

function drawPentagon(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 3;
  ctx.stroke();
}

// ------------------------------------------------------------------
// 场景搭建
// ------------------------------------------------------------------

const canvas = document.querySelector('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
// 用背景色替代雾化，保持远景干净
scene.background = new THREE.Color(0xe0f7fa);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 120);
camera.position.set(0, 5.2, 12);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 5;
controls.maxDistance = 22;
controls.maxPolarAngle = Math.PI / 2 - 0.05; // 防止钻到地底
controls.target.set(0, 0.8, 0);
controls.enablePan = false;

// 灯光
const hemiLight = new THREE.HemisphereLight(0xffffff, 0x558b2f, 0.55);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff5d6, 1.45);
sunLight.position.set(8, 14, 6);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 0.5;
sunLight.shadow.camera.far = 60;
sunLight.shadow.camera.left = -18;
sunLight.shadow.camera.right = 18;
sunLight.shadow.camera.top = 18;
sunLight.shadow.camera.bottom = -18;
sunLight.shadow.bias = -0.0006;
sunLight.shadow.normalBias = 0.02;
scene.add(sunLight);

// 柔和补光，减少阴影死黑
const fillLight = new THREE.DirectionalLight(0xc8e6c9, 0.35);
fillLight.position.set(-6, 4, -6);
scene.add(fillLight);

// 地面
const groundTex = createGroundTexture();
groundTex.repeat.set(6, 6);
const groundGeo = new THREE.CircleGeometry(38, 64);
const groundMat = new THREE.MeshStandardMaterial({
  map: groundTex,
  color: 0xffffff,
  roughness: 0.95,
  metalness: 0.0,
});
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

//  instanced grass blades
const bladeGeo = new THREE.PlaneGeometry(0.12, 0.45, 1, 4);
bladeGeo.translate(0, 0.225, 0);
const bladeMat = new THREE.MeshStandardMaterial({
  map: createGrassBladeTexture(),
  alphaTest: 0.35,
  side: THREE.DoubleSide,
  roughness: 0.9,
  metalness: 0,
});
const bladeCount = 7000;
const grass = new THREE.InstancedMesh(bladeGeo, bladeMat, bladeCount);
grass.receiveShadow = true;
grass.castShadow = false;
const dummy = new THREE.Object3D();
const _color = new THREE.Color();
for (let i = 0; i < bladeCount; i++) {
  const angle = Math.random() * Math.PI * 2;
  const radius = 1.2 + Math.sqrt(Math.random()) * 17;
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;
  dummy.position.set(x, 0, z);
  dummy.rotation.y = Math.random() * Math.PI;
  dummy.rotation.x = (Math.random() - 0.5) * 0.25;
  dummy.scale.setScalar(0.6 + Math.random() * 0.8);
  dummy.updateMatrix();
  grass.setMatrixAt(i, dummy.matrix);
  // 让草色有深浅变化，避免单调
  _color.setHSL(0.27 + Math.random() * 0.06, 0.55 + Math.random() * 0.25, 0.35 + Math.random() * 0.25);
  grass.setColorAt(i, _color);
}
scene.add(grass);

// ------------------------------------------------------------------
// 足球
// ------------------------------------------------------------------

const ballRadius = 0.55;
const ballGeo = new THREE.IcosahedronGeometry(ballRadius, 2);
const ballMat = new THREE.MeshStandardMaterial({
  map: createSoccerBallTexture(),
  roughness: 0.55,
  metalness: 0.05,
});
const ball = new THREE.Mesh(ballGeo, ballMat);
ball.position.set(2.2, ballRadius, 1.2);
ball.castShadow = true;
ball.receiveShadow = true;
scene.add(ball);

// 足球阴影下的接触暗圈，增加落地感
const ballContactGeo = new THREE.CircleGeometry(ballRadius * 0.85, 32);
const ballContactMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22 });
const ballContact = new THREE.Mesh(ballContactGeo, ballContactMat);
ballContact.rotation.x = -Math.PI / 2;
ballContact.position.y = 0.015;
scene.add(ballContact);

// ------------------------------------------------------------------
// 小狗
// ------------------------------------------------------------------

const furLight = createFurMaterial('#f5d7a3'); // 浅棕
const furCream = createFurMaterial('#fff8e1'); // 奶白
const furDark = createFurMaterial('#8d6e63');  // 耳朵/尾巴尖
const noseMat = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.7 });
const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.2 });
const tongueMat = new THREE.MeshStandardMaterial({ color: 0xff8a80, roughness: 0.5 });

const puppy = new THREE.Group();
puppy.position.set(-2, 0, -1);
scene.add(puppy);

// 身体
const bodyGeo = new THREE.CapsuleGeometry(0.55, 0.85, 8, 16);
const body = new THREE.Mesh(bodyGeo, furLight);
body.position.y = 0.75;
body.rotation.x = -Math.PI / 2.4;
body.castShadow = true;
body.receiveShadow = true;
puppy.add(body);

// 肚皮（奶白色斑块）
const bellyGeo = new THREE.CapsuleGeometry(0.36, 0.62, 8, 16);
const belly = new THREE.Mesh(bellyGeo, furCream);
belly.position.set(0, 0.68, 0.22);
belly.rotation.x = -Math.PI / 2.4;
belly.scale.set(1, 1, 0.6);
belly.castShadow = true;
belly.receiveShadow = true;
puppy.add(belly);

// 头
const headGroup = new THREE.Group();
headGroup.position.set(0, 1.45, 0.55);
puppy.add(headGroup);

const headGeo = new THREE.SphereGeometry(0.52, 32, 32);
const head = new THREE.Mesh(headGeo, furLight);
head.castShadow = true;
head.receiveShadow = true;
headGroup.add(head);

// 吻部
const snoutGeo = new THREE.SphereGeometry(0.26, 24, 24);
const snout = new THREE.Mesh(snoutGeo, furCream);
snout.position.set(0, -0.08, 0.42);
snout.scale.set(1, 0.78, 1.1);
snout.castShadow = true;
headGroup.add(snout);

const nose = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), noseMat);
nose.position.set(0, 0.02, 0.68);
headGroup.add(nose);

// 眼睛
const eyeGeo = new THREE.SphereGeometry(0.075, 16, 16);
const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
eyeL.position.set(-0.18, 0.08, 0.46);
headGroup.add(eyeL);
const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
eyeR.position.set(0.18, 0.08, 0.46);
headGroup.add(eyeR);

// 眉毛（增加活泼表情）
const browGeo = new THREE.CapsuleGeometry(0.03, 0.14, 4, 8);
const browL = new THREE.Mesh(browGeo, furDark);
browL.position.set(-0.18, 0.22, 0.48);
browL.rotation.z = 0.25;
headGroup.add(browL);
const browR = new THREE.Mesh(browGeo, furDark);
browR.position.set(0.18, 0.22, 0.48);
browR.rotation.z = -0.25;
headGroup.add(browR);

// 耳朵
const earGeo = new THREE.CapsuleGeometry(0.14, 0.42, 4, 12);
const earL = new THREE.Mesh(earGeo, furDark);
earL.position.set(-0.42, 0.12, 0);
earL.rotation.z = 0.55;
earL.rotation.x = 0.15;
earL.castShadow = true;
headGroup.add(earL);
const earR = new THREE.Mesh(earGeo, furDark);
earR.position.set(0.42, 0.12, 0);
earR.rotation.z = -0.55;
earR.rotation.x = 0.15;
earR.castShadow = true;
headGroup.add(earR);

// 舌头
const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.28), tongueMat);
tongue.position.set(0, -0.18, 0.58);
tongue.rotation.x = 0.35;
headGroup.add(tongue);

// 尾巴
const tailGroup = new THREE.Group();
tailGroup.position.set(0, 0.95, -0.55);
puppy.add(tailGroup);
const tailGeo = new THREE.CapsuleGeometry(0.1, 0.55, 6, 12);
const tail = new THREE.Mesh(tailGeo, furDark);
tail.position.set(0, 0.2, -0.15);
tail.rotation.x = 0.8;
tail.castShadow = true;
tailGroup.add(tail);

// 腿
function createLeg(x, z, isBack = false) {
  const legG = new THREE.Group();
  legG.position.set(x, 0.6, z);
  const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.42, 6, 12), furLight);
  upper.position.y = -0.18;
  upper.castShadow = true;
  legG.add(upper);
  const paw = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 16), furCream);
  paw.position.set(0, -0.45, 0.06);
  paw.scale.set(1, 0.7, 1.3);
  paw.castShadow = true;
  legG.add(paw);
  // 后大腿更粗
  if (isBack) {
    upper.scale.set(1.25, 1, 1.25);
    paw.scale.set(1.15, 0.75, 1.35);
  }
  return legG;
}

const legFL = createLeg(-0.28, 0.42);
const legFR = createLeg(0.28, 0.42);
const legBL = createLeg(-0.3, -0.45, true);
const legBR = createLeg(0.3, -0.45, true);
puppy.add(legFL, legFR, legBL, legBR);

// ------------------------------------------------------------------
// 状态与动画
// ------------------------------------------------------------------

const state = {
  mode: 'chase', // chase, kick, idle
  timer: 0,
  nextSwitch: 2.5,
  ballVel: new THREE.Vector3(0, 0, 0),
  kickCooldown: 0,
  wagPhase: Math.random() * 10,
};

const ballRestY = ballRadius;
const gravity = 18;
const kickPower = 5.5;

function resetBall() {
  ball.position.set(2.2, ballRestY, 1.2);
  state.ballVel.set(0, 0, 0);
}

function updateBall(dt) {
  // 阻力
  state.ballVel.x *= 0.985;
  state.ballVel.z *= 0.985;

  // 重力
  state.ballVel.y -= gravity * dt;
  ball.position.addScaledVector(state.ballVel, dt);

  // 地面碰撞
  if (ball.position.y <= ballRestY) {
    ball.position.y = ballRestY;
    state.ballVel.y *= -0.72;
    // 滚动摩擦
    state.ballVel.x *= 0.96;
    state.ballVel.z *= 0.96;
    if (Math.abs(state.ballVel.y) < 0.4) state.ballVel.y = 0;
  }

  // 边界
  const limit = 12;
  if (ball.position.x > limit) {
    ball.position.x = limit;
    state.ballVel.x *= -0.7;
  }
  if (ball.position.x < -limit) {
    ball.position.x = -limit;
    state.ballVel.x *= -0.7;
  }
  if (ball.position.z > limit) {
    ball.position.z = limit;
    state.ballVel.z *= -0.7;
  }
  if (ball.position.z < -limit) {
    ball.position.z = -limit;
    state.ballVel.z *= -0.7;
  }

  // 旋转（根据移动速度）
  const speed = Math.hypot(state.ballVel.x, state.ballVel.z);
  if (speed > 0.05) {
    const axis = new THREE.Vector3(state.ballVel.z, 0, -state.ballVel.x).normalize();
    ball.rotateOnWorldAxis(axis, (speed / ballRadius) * dt);
  }

  // 更新接触阴影位置
  ballContact.position.set(ball.position.x, 0.015, ball.position.z);
  ballContact.scale.setScalar(1 - Math.min(1, (ball.position.y - ballRestY) / 1.5) * 0.35);
  ballContact.material.opacity = 0.22 * (1 - Math.min(1, (ball.position.y - ballRestY) / 2));
}

const targetPos = new THREE.Vector3();
const puppyVel = new THREE.Vector3();
const puppyForward = new THREE.Vector3(0, 0, 1);

function updatePuppy(dt, time) {
  const dist = puppy.position.distanceTo(ball.position);

  // 状态切换：自然追球 / 围绕 /  idle
  state.timer += dt;
  state.kickCooldown = Math.max(0, state.kickCooldown - dt);

  if (state.mode === 'chase') {
    targetPos.copy(ball.position);

    // 接近后随机选择：踢球、绕圈、idle
    if (dist < 1.2 && state.kickCooldown === 0) {
      const r = Math.random();
      if (r < 0.45) {
        state.mode = 'kick';
        state.timer = 0;
      } else if (r < 0.75) {
        state.mode = 'circle';
        state.timer = 0;
        state.nextSwitch = 1.2 + Math.random() * 1.2;
      } else {
        state.mode = 'idle';
        state.timer = 0;
        state.nextSwitch = 0.6 + Math.random() * 0.8;
      }
    }
  } else if (state.mode === 'circle') {
    const angle = Math.atan2(ball.position.z - puppy.position.z, ball.position.x - puppy.position.x) + 1.4;
    targetPos.set(ball.position.x - Math.cos(angle) * 1.6, ball.position.y, ball.position.z - Math.sin(angle) * 1.6);
    if (state.timer > state.nextSwitch) {
      state.mode = 'chase';
      state.timer = 0;
    }
  } else if (state.mode === 'idle') {
    targetPos.copy(puppy.position).add(puppyForward.clone().multiplyScalar(0.2));
    if (state.timer > state.nextSwitch) {
      state.mode = 'chase';
      state.timer = 0;
    }
  } else if (state.mode === 'kick') {
    targetPos.copy(ball.position);
    if (state.timer > 0.25 && dist < 1.0) {
      // 踢球！
      const kickDir = new THREE.Vector3()
        .subVectors(ball.position, puppy.position)
        .normalize();
      kickDir.y = 0.35 + Math.random() * 0.25;
      kickDir.normalize();
      state.ballVel.copy(kickDir).multiplyScalar(kickPower + Math.random() * 2);
      state.mode = 'chase';
      state.timer = 0;
      state.kickCooldown = 1.2;
    } else if (state.timer > 0.7) {
      state.mode = 'chase';
      state.timer = 0;
    }
  }

  // 如果球滚太远，重置
  if (ball.position.length() > 16) {
    resetBall();
  }

  // 朝向目标平滑转向
  const toTarget = new THREE.Vector3().subVectors(targetPos, puppy.position);
  toTarget.y = 0;
  const targetAngle = Math.atan2(toTarget.x, toTarget.z);
  let angleDiff = targetAngle - puppy.rotation.y;
  while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
  while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
  puppy.rotation.y += angleDiff * Math.min(1, dt * 6);

  // 移动
  const moveSpeed = state.mode === 'kick' ? 3.5 : state.mode === 'chase' ? 2.8 : state.mode === 'circle' ? 2.2 : 0;
  const forward = new THREE.Vector3(Math.sin(puppy.rotation.y), 0, Math.cos(puppy.rotation.y));
  if (toTarget.length() > 0.35) {
    puppyVel.copy(forward).multiplyScalar(moveSpeed);
  } else {
    puppyVel.set(0, 0, 0);
  }
  puppy.position.addScaledVector(puppyVel, dt);

  // 身体起伏（跑动）
  const runFreq = state.mode === 'chase' ? 10 : state.mode === 'circle' ? 8 : 4;
  const runAmp = state.mode === 'idle' ? 0.01 : 0.035;
  puppy.position.y = Math.max(0, Math.sin(time * runFreq) * runAmp);

  // 头部看向球
  const headTarget = ball.position.clone();
  headTarget.y = Math.max(headTarget.y, 0.3);
  headGroup.lookAt(headTarget);
  headGroup.rotation.x = THREE.MathUtils.clamp(headGroup.rotation.x, -0.35, 0.35);
  headGroup.rotation.y = THREE.MathUtils.clamp(headGroup.rotation.y, -0.6, 0.6);

  // 尾巴摇摆
  state.wagPhase += dt * (state.mode === 'chase' ? 14 : 8);
  tailGroup.rotation.y = Math.sin(state.wagPhase) * 0.45;
  tailGroup.rotation.z = Math.cos(state.wagPhase * 0.7) * 0.15;

  // 耳朵飘动
  earL.rotation.z = 0.55 + Math.sin(time * 5) * 0.05;
  earR.rotation.z = -0.55 - Math.sin(time * 5 + 1) * 0.05;

  // 腿部动画（交替迈步）
  const legSwing = state.mode === 'idle' ? 0.08 : 0.45;
  const legFreq = state.mode === 'chase' ? 10 : state.mode === 'circle' ? 8 : 3;
  legFL.rotation.x = Math.sin(time * legFreq) * legSwing;
  legFR.rotation.x = Math.sin(time * legFreq + Math.PI) * legSwing;
  legBL.rotation.x = Math.sin(time * legFreq + Math.PI) * legSwing;
  legBR.rotation.x = Math.sin(time * legFreq) * legSwing;

  // kick 姿态：抬起前腿
  if (state.mode === 'kick') {
    const kickSwing = Math.sin((state.timer / 0.35) * Math.PI) * 0.9;
    legFR.rotation.x = -kickSwing;
  }
}

// ------------------------------------------------------------------
// 环境细节：几朵低压低多边形云，增加空间层次而不灰蒙
// ------------------------------------------------------------------

function createCloud() {
  const cloud = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    transparent: true,
    opacity: 0.9,
    flatShading: true,
  });
  const n = 4 + Math.floor(Math.random() * 4);
  for (let i = 0; i < n; i++) {
    const s = 0.6 + Math.random() * 0.8;
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), mat);
    puff.position.set((Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 1.2);
    cloud.add(puff);
  }
  return cloud;
}

for (let i = 0; i < 6; i++) {
  const cloud = createCloud();
  const angle = (i / 6) * Math.PI * 2 + Math.random() * 0.5;
  const r = 18 + Math.random() * 12;
  cloud.position.set(Math.cos(angle) * r, 9 + Math.random() * 4, Math.sin(angle) * r);
  scene.add(cloud);
}

// ------------------------------------------------------------------
// 渲染循环
// ------------------------------------------------------------------

const clock = new THREE.Clock();
let firstFrame = true;

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;

  updateBall(dt);
  updatePuppy(dt, time);
  controls.update();
  renderer.render(scene, camera);

  if (firstFrame) {
    firstFrame = false;
    const loader = document.getElementById('loader');
    if (loader) loader.classList.add('hidden');
  }
}

// ------------------------------------------------------------------
// 响应式
// ------------------------------------------------------------------

function onResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);

  // 移动端拉远一点点，避免模型与文字重叠
  const isMobile = w < 640;
  if (isMobile && camera.position.length() < 12) {
    camera.position.setLength(13.5);
  }
}

window.addEventListener('resize', onResize);
onResize();

animate();
