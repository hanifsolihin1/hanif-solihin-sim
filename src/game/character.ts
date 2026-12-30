import * as THREE from 'three';

export type OutfitType = 'sekolah' | 'rumah' | 'npc_boy' | 'npc_girl' | 'teacher' | 'family_dad' | 'family_mom' | 'family_bro' | 'family_sis';
export type ActionPose = 'none' | 'wave' | 'salute' | 'sit' | 'shoot' | 'interact' | 'phone';
export type CharacterExpression = 'senang' | 'santai' | 'kaget' | 'semangat' | 'sedih' | 'marah';

export const HANIF_PHOTO_SRC = '/assets/aistudio/karakter_hanif_solihin_8304174d.png';

export interface CharacterRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  animState: {
    phase: number;
    blinkTimer: number;
    blinkDuration: number;
    action: ActionPose;
    actionTimer: number;
    squash: number;
    holdingPhone: boolean;
    expression: CharacterExpression;
    baseExpression: CharacterExpression;
    expressionTimer: number;
  };
  updateAnimation: (
    dt: number,
    moveSpeed: number,
    maxWalkSpeed: number,
    grounded: boolean,
    elapsed: number
  ) => void;
  triggerAction: (action: ActionPose, duration?: number) => void;
  setHoldingPhone: (holding: boolean) => void;
  setExpression: (expr: CharacterExpression, duration?: number) => void;
}

// Cache loaded user photo so switching modes/recreating Hanif reuses it instantaneously
let cachedPhoto: HTMLImageElement | null = null;
const photoListeners: Array<(img: HTMLImageElement) => void> = [];

function onHanifPhotoReady(cb: (img: HTMLImageElement) => void) {
  if (cachedPhoto && cachedPhoto.complete && cachedPhoto.naturalWidth > 0) {
    cb(cachedPhoto);
    return;
  }
  photoListeners.push(cb);
  if (!cachedPhoto) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      cachedPhoto = img;
      while (photoListeners.length > 0) {
        photoListeners.shift()?.(img);
      }
    };
    img.src = HANIF_PHOTO_SRC;
  }
}

function makeCasualShirtTexture(color: string, label: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)';
    ctx.fillRect(0, y, 256, 2);
  }
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(68, 74, 120, 10);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = '800 28px "Barlow Condensed", sans-serif';
  ctx.fillText(label, 128, 114);
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('REDMI 9 · IDN', 128, 136);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeSmaShirtTexture(drawBadgeFromPhoto?: HTMLImageElement): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  // Match crisp cool-white uniform tone from Hanif's photo
  ctx.fillStyle = '#eceef4';
  ctx.fillRect(0, 0, 256, 256);
  // Subtle fabric fold shadows
  const shade = ctx.createLinearGradient(0, 0, 256, 0);
  shade.addColorStop(0, 'rgba(0,0,0,0.05)');
  shade.addColorStop(0.5, 'rgba(255,255,255,0.06)');
  shade.addColorStop(1, 'rgba(0,0,0,0.06)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 256, 256);

  // Center button placket
  ctx.strokeStyle = '#cfd4e0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.stroke();
  for (let y = 40; y < 230; y += 44) {
    ctx.fillStyle = '#c5cad6';
    ctx.beginPath();
    ctx.arc(128, y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Left chest pocket
  ctx.strokeStyle = '#c3c8d4';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(154, 68, 60, 62);

  if (drawBadgeFromPhoto) {
    // Crop the real school crest badge from Hanif's uploaded photo!
    const w = drawBadgeFromPhoto.naturalWidth;
    const h = drawBadgeFromPhoto.naturalHeight;
    ctx.drawImage(
      drawBadgeFromPhoto,
      w * 0.222,
      h * 0.308,
      w * 0.062,
      h * 0.062,
      160,
      74,
      48,
      48
    );
  } else {
    // Fallback crest until image finishes decoding
    ctx.fillStyle = '#201f22';
    ctx.fillRect(162, 76, 44, 44);
    ctx.fillStyle = '#b46238';
    ctx.beginPath();
    ctx.arc(184, 98, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e6e8ec';
    ctx.beginPath();
    ctx.arc(184, 98, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeHanifPhotoFaceCanvas(img?: HTMLImageElement): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  // Warm Indonesian medium-tan base tone matching the uploaded photo
  ctx.fillStyle = '#9b6c50';
  ctx.fillRect(0, 0, 256, 256);

  if (img) {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    // Crop Hanif's head/face closely from the uploaded cutout PNG (736x981)
    ctx.drawImage(
      img,
      w * 0.292,
      h * 0.085,
      w * 0.145,
      h * 0.155,
      8,
      0,
      240,
      256
    );
    // Soft feathered skin border on edges so face merges smoothly into 3D skull
    const topFade = ctx.createLinearGradient(0, 0, 0, 32);
    topFade.addColorStop(0, 'rgba(28,22,20,0.65)');
    topFade.addColorStop(1, 'rgba(28,22,20,0)');
    ctx.fillStyle = topFade;
    ctx.fillRect(0, 0, 256, 32);

    const botFade = ctx.createLinearGradient(0, 224, 0, 256);
    botFade.addColorStop(0, 'rgba(155,108,80,0)');
    botFade.addColorStop(1, 'rgba(155,108,80,0.8)');
    ctx.fillStyle = botFade;
    ctx.fillRect(0, 224, 256, 32);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Detailed 3D Redmi 9 Smartphone Accessory (Sunset Purple / Carbon Grey Quad Camera!)
function createRedmi9Prop(): THREE.Group {
  const phone = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x3b354d, // Redmi 9 Sunset Purple / Carbon tone
    roughness: 0.24,
    metalness: 0.55,
  });
  const bezelMat = new THREE.MeshStandardMaterial({
    color: 0x101214,
    roughness: 0.2,
    metalness: 0.3,
  });
  const lensRingMat = new THREE.MeshStandardMaterial({
    color: 0x050608,
    roughness: 0.15,
    metalness: 0.85,
  });

  // Mini glowing screen texture (Redmi 9 MIUI icons!)
  const sc = document.createElement('canvas');
  sc.width = 64;
  sc.height = 128;
  const sctx = sc.getContext('2d')!;
  const sg = sctx.createLinearGradient(0, 0, 64, 128);
  sg.addColorStop(0, '#1e3c72');
  sg.addColorStop(1, '#2a5298');
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 64, 128);
  const colors = ['#22c55e', '#f5a623', '#ef4444', '#38bdf8', '#a855f7', '#eab308'];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      sctx.fillStyle = colors[(r * 3 + c) % colors.length];
      sctx.fillRect(10 + c * 16, 26 + r * 20, 11, 11);
    }
  }
  const scrTex = new THREE.CanvasTexture(sc);
  scrTex.colorSpace = THREE.SRGBColorSpace;
  scrTex.needsUpdate = true;
  const screenMat = new THREE.MeshBasicMaterial({ map: scrTex });

  // Main phone chassis (slightly enlarged for crisp readability in 3rd-person view)
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.22, 0.018),
    [bodyMat, bodyMat, bodyMat, bodyMat, screenMat, bodyMat]
  );
  phone.add(chassis);

  // Iconic Redmi 9 vertical quad-camera pill strip on the back (-Z)
  const pill = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.095, 0.008), bezelMat);
  pill.position.set(0, 0.048, -0.01);
  phone.add(pill);

  // 4 camera lenses + fingerprint circle below
  const lensGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.006, 8);
  lensGeo.rotateX(Math.PI / 2);
  [0.072, 0.052, 0.032].forEach((ly) => {
    const lens = new THREE.Mesh(lensGeo, lensRingMat);
    lens.position.set(0, ly, -0.013);
    phone.add(lens);
  });
  // Fingerprint sensor circle
  const fp = new THREE.Mesh(lensGeo, new THREE.MeshStandardMaterial({ color: 0x262133, roughness: 0.4 }));
  fp.position.set(0, 0.01, -0.013);
  phone.add(fp);

  return phone;
}

export function createHanifCharacter(
  outfit: OutfitType,
  contactShadowTex: THREE.CanvasTexture,
  options?: {
    shirtColor?: string;
    pantsColor?: number;
    skinColor?: number;
    hairColor?: number;
    hijabColor?: number;
    shirtLabel?: string;
    scale?: number;
    initialExpression?: CharacterExpression;
  }
): CharacterRig {
  const root = new THREE.Group();
  const isUniform = outfit === 'sekolah' || outfit === 'npc_boy' || outfit === 'npc_girl';
  const isGirl = outfit === 'npc_girl' || outfit === 'family_mom' || outfit === 'family_sis';
  const isTeacher = outfit === 'teacher';
  const isHanif = outfit === 'sekolah' || outfit === 'rumah';

  // Classic natural Indonesian skin & dark hair tones
  const skinColor = options?.skinColor ?? 0xc48e68;
  const hairColor = options?.hairColor ?? 0x1a1514;

  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.68,
    metalness: 0.0,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairColor,
    roughness: 0.88,
    metalness: 0.04,
  });

  const defaultShirtColor =
    outfit === 'family_dad'
      ? '#6d4c3d'
      : outfit === 'family_mom'
      ? '#b56576'
      : outfit === 'family_bro'
      ? '#2b5876'
      : outfit === 'family_sis'
      ? '#d4a017'
      : '#1b5e55';
  const defaultLabel =
    outfit === 'family_dad'
      ? 'AYAH'
      : outfit === 'family_mom'
      ? 'IBU'
      : outfit === 'family_bro'
      ? 'KAKAK'
      : outfit === 'family_sis'
      ? 'ADIK'
      : isTeacher
      ? 'GURU'
      : 'HANIF';

  // Shirt material
  const shirtTex = isUniform
    ? makeSmaShirtTexture()
    : makeCasualShirtTexture(
        options?.shirtColor ?? (isTeacher ? '#3f5e4d' : defaultShirtColor),
        options?.shirtLabel ?? defaultLabel
      );
  const shirtMat = new THREE.MeshStandardMaterial({
    map: shirtTex,
    color: 0xffffff,
    roughness: 0.82,
    metalness: 0.0,
  });
  const shirtPlainMat = new THREE.MeshStandardMaterial({
    color: isUniform
      ? 0xeceef4
      : isTeacher
      ? 0x3f5e4d
      : options?.shirtColor ?? defaultShirtColor,
    roughness: 0.82,
    metalness: 0.0,
  });

  // Pants material
  const pantsMat = new THREE.MeshStandardMaterial({
    color:
      options?.pantsColor ??
      (isUniform
        ? 0x4b5c68
        : isTeacher
        ? 0x22262b
        : outfit === 'family_mom'
        ? 0x4a343b
        : outfit === 'family_sis'
        ? 0x4b4252
        : 0x262f3b),
    roughness: 0.88,
    metalness: 0.02,
  });

  const shoeMat = new THREE.MeshStandardMaterial({
    color: isUniform ? 0x1a1c1f : 0x3b4856,
    roughness: isUniform ? 0.36 : 0.62,
    metalness: 0.08,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: isUniform ? 0x111214 : 0xe9e6df,
    roughness: 0.88,
  });
  const sockMat = new THREE.MeshStandardMaterial({
    color: 0xf4f4f2,
    roughness: 0.9,
  });
  const beltMat = new THREE.MeshStandardMaterial({
    color: 0x181717,
    roughness: 0.4,
    metalness: 0.25,
  });
  const buckleMat = new THREE.MeshStandardMaterial({
    color: 0xd4ad4f,
    roughness: 0.24,
    metalness: 0.88,
  });

  // Ground contact shadow plane
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.48,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.015;
  root.add(shadowPlane);

  const hips = new THREE.Group();
  hips.position.y = 0.92;
  root.add(hips);

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.21), pantsMat);
  pelvis.castShadow = true;
  pelvis.receiveShadow = true;
  hips.add(pelvis);

  if (isUniform && !isHanif) {
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.335, 0.042, 0.224), beltMat);
    belt.position.y = 0.07;
    belt.castShadow = true;
    hips.add(belt);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.046, 0.02), buckleMat);
    buckle.position.set(0, 0.07, 0.116);
    hips.add(buckle);
  }

  if (isGirl) {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.27, 0.56, 12), pantsMat);
    skirt.position.y = -0.22;
    skirt.castShadow = true;
    hips.add(skirt);
  }

  const torso = new THREE.Group();
  torso.position.y = 0.08;
  hips.add(torso);

  const torsoMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.5, 0.22),
    [shirtPlainMat, shirtPlainMat, shirtPlainMat, shirtPlainMat, shirtMat, shirtPlainMat]
  );
  torsoMesh.position.y = 0.24;
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torso.add(torsoMesh);

  if (isUniform) {
    const collarL = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.055, 0.03), shirtPlainMat);
    collarL.position.set(-0.072, 0.48, 0.095);
    collarL.rotation.set(0.25, 0, -0.32);
    torso.add(collarL);
    const collarR = collarL.clone();
    collarR.position.x = 0.072;
    collarR.rotation.z = 0.32;
    torso.add(collarR);

    // Classic SMA tie only for NPCs; Hanif wears open collar matching his real photo!
    if (!isHanif) {
      const tieMat = new THREE.MeshStandardMaterial({ color: 0x5c6672, roughness: 0.72 });
      const tieKnot = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.052, 0.025), tieMat);
      tieKnot.position.set(0, 0.445, 0.115);
      torso.add(tieKnot);
      const tieBody = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.26, 0.018), tieMat);
      tieBody.position.set(0, 0.30, 0.116);
      torso.add(tieBody);
    }

    // Backpack for school mode
    if (!isGirl) {
      const bagMat = new THREE.MeshStandardMaterial({
        color: outfit === 'sekolah' ? 0x1d2630 : 0x3f4e3c,
        roughness: 0.85,
      });
      const bagAccentMat = new THREE.MeshStandardMaterial({
        color: outfit === 'sekolah' ? 0xd99b26 : 0x8f9d8c,
        roughness: 0.65,
      });
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.14), bagMat);
      bag.position.set(0, 0.26, -0.175);
      bag.castShadow = true;
      torso.add(bag);
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.04), bagAccentMat);
      pocket.position.set(0, 0.17, -0.255);
      torso.add(pocket);
      const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.38, 0.02), bagMat);
      strapL.position.set(-0.13, 0.29, 0.116);
      torso.add(strapL);
      const strapR = strapL.clone();
      strapR.position.x = 0.13;
      torso.add(strapR);
    }
  } else {
    const crew = new THREE.Mesh(
      new THREE.TorusGeometry(0.088, 0.018, 6, 14),
      shirtPlainMat
    );
    crew.position.set(0, 0.49, 0.005);
    crew.rotation.x = Math.PI / 2;
    torso.add(crew);
  }

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.11, 10), skinMat);
  neck.position.set(0, 0.53, 0);
  neck.castShadow = true;
  torso.add(neck);

  // Head group
  const head = new THREE.Group();
  head.position.set(0, 0.69, 0);
  torso.add(head);

  // Classic clean 3D face for Hanif, students, and teacher
  const skull = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 0.285, 0.23),
    [skinMat, skinMat, hairMat, skinMat, skinMat, skinMat]
  );
  skull.castShadow = true;
  skull.receiveShadow = true;
  head.add(skull);

  // Ears
  const earL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.065, 0.045), skinMat);
  earL.position.set(-0.134, 0.0, 0);
  head.add(earL);
  const earR = earL.clone();
  earR.position.x = 0.134;
  head.add(earR);

  // Sculpted 3D facial features (eyes, blinking eyelids, brows, nose, mouth)
  const lidGeo = new THREE.BoxGeometry(0.046, 0.036, 0.014);
  const leftEyelid = new THREE.Mesh(lidGeo, skinMat);
  const rightEyelid = new THREE.Mesh(lidGeo, skinMat);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.055, 0.035), skinMat);
  nose.position.set(0, -0.01, 0.125);
  head.add(nose);

  const scleraMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x1a1512 });
  const brows: THREE.Mesh[] = [];
  const pupils: THREE.Mesh[] = [];
  [-0.055, 0.055].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.032, 0.01), scleraMat);
    eye.position.set(ex, 0.025, 0.116);
    head.add(eye);
    const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.024, 0.012), pupilMat);
    pupil.position.set(ex, 0.025, 0.118);
    head.add(pupil);
    pupils.push(pupil);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.015, 0.012), hairMat);
    brow.position.set(ex, 0.06, 0.118);
    head.add(brow);
    brows.push(brow);
  });
  const [leftPupil, rightPupil] = pupils;
  const [leftBrow, rightBrow] = brows;

  // Soft cheek blush planes (visible when 'senang' or 'semangat')
  const blushMat = new THREE.MeshBasicMaterial({
    color: 0xe57373,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const blushL = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.018, 0.008), blushMat);
  blushL.position.set(-0.072, -0.028, 0.116);
  head.add(blushL);
  const blushR = blushL.clone();
  blushR.position.x = 0.072;
  head.add(blushR);

  leftEyelid.position.set(-0.055, 0.025, 0.119);
  leftEyelid.scale.y = 0.01;
  head.add(leftEyelid);
  rightEyelid.position.set(0.055, 0.025, 0.119);
  rightEyelid.scale.y = 0.01;
  head.add(rightEyelid);

  // Teacher / Dad glasses frame
  if (isTeacher || outfit === 'family_dad') {
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.3, metalness: 0.8 });
    [-0.055, 0.055].forEach((gx) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.048, 0.014), glassMat);
      frame.position.set(gx, 0.026, 0.123);
      head.add(frame);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.01, 0.012), glassMat);
    bridge.position.set(0, 0.03, 0.125);
    head.add(bridge);
  }

  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.072, 0.016, 0.012),
    new THREE.MeshBasicMaterial({ color: 0x6b3a2e })
  );
  mouth.position.set(0, -0.068, 0.116);
  head.add(mouth);

  // Hair / Hijab styling
  if (isGirl) {
    const hijabColor =
      options?.hijabColor ??
      (outfit === 'family_mom' ? 0xe8b4bc : outfit === 'family_sis' ? 0xf6d55c : 0xf4f6f8);
    const hijabMat = new THREE.MeshStandardMaterial({ color: hijabColor, roughness: 0.85 });
    const hijabCap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.31, 0.26), hijabMat);
    hijabCap.position.set(0, 0.01, -0.02);
    hijabCap.castShadow = true;
    head.add(hijabCap);
    const hijabDrape = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.3, 8), hijabMat);
    hijabDrape.position.set(0, -0.18, 0);
    head.add(hijabDrape);
  } else if (isHanif) {
    // Neat short cropped dark hair matching Hanif's uploaded photo!
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.258, 0.052, 0.238), hairMat);
    hairTop.position.set(0, 0.142, -0.008);
    hairTop.castShadow = true;
    head.add(hairTop);
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.254, 0.21, 0.048), hairMat);
    hairBack.position.set(0, 0.032, -0.115);
    head.add(hairBack);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.11, 0.12), hairMat);
    sideL.position.set(-0.126, 0.07, -0.04);
    head.add(sideL);
    const sideR = sideL.clone();
    sideR.position.x = 0.126;
    head.add(sideR);
  } else {
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.255), hairMat);
    hairTop.position.set(0, 0.14, -0.005);
    hairTop.castShadow = true;
    head.add(hairTop);
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.252, 0.21, 0.065), hairMat);
    hairBack.position.set(0, 0.03, -0.11);
    head.add(hairBack);
  }

  // Arms builder
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.24, 0.43, 0);
    torso.add(shoulder);

    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.19, 0.135), shirtPlainMat);
    sleeve.position.y = -0.06;
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.16, 0.095), skinMat);
    upperArm.position.y = -0.20;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.27;
    shoulder.add(elbow);

    const foreArm = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.24, 0.088), skinMat);
    foreArm.position.y = -0.12;
    foreArm.castShadow = true;
    elbow.add(foreArm);

    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.09, 0.075), skinMat);
    hand.position.y = -0.265;
    hand.castShadow = true;
    elbow.add(hand);

    return { shoulder, elbow, hand };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Attach HP Redmi 9 Accessory to Hanif's right hand!
  if (isHanif) {
    const redmi9 = createRedmi9Prop();
    redmi9.position.set(0.015, -0.29, 0.085);
    redmi9.rotation.set(-0.35, -0.2, 0);
    rightArm.elbow.add(redmi9);
  }

  // Legs builder
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.098, -0.04, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.142, 0.42, 0.148), pantsMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.41;
    hip.add(knee);

    const isShorts = outfit === 'rumah';
    const calf = new THREE.Mesh(
      new THREE.BoxGeometry(isShorts ? 0.105 : 0.132, 0.36, isShorts ? 0.105 : 0.138),
      isShorts ? skinMat : pantsMat
    );
    calf.position.y = -0.18;
    calf.castShadow = true;
    calf.receiveShadow = true;
    knee.add(calf);

    const sock = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.09, 0.112), sockMat);
    sock.position.y = -0.36;
    knee.add(sock);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.085, 0.22), shoeMat);
    shoe.position.set(0, -0.42, 0.045);
    shoe.castShadow = true;
    knee.add(shoe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.134, 0.028, 0.23), soleMat);
    sole.position.set(0, -0.456, 0.045);
    knee.add(sole);

    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  const baseExpr = options?.initialExpression ?? 'senang';
  const animState = {
    phase: 0,
    blinkTimer: 1.5 + Math.random() * 2.5,
    blinkDuration: 0,
    action: 'none' as ActionPose,
    actionTimer: 0,
    squash: 0,
    holdingPhone: false,
    expression: baseExpr as CharacterExpression,
    baseExpression: baseExpr as CharacterExpression,
    expressionTimer: 0,
  };

  const triggerAction = (action: ActionPose, duration = 1.6) => {
    animState.action = action;
    animState.actionTimer = duration;
  };

  const setHoldingPhone = (holding: boolean) => {
    animState.holdingPhone = holding;
  };

  const setExpression = (expr: CharacterExpression, duration = 0) => {
    animState.expression = expr;
    animState.expressionTimer = duration;
  };

  const baseScale = options?.scale ?? 1.0;

  const damp = THREE.MathUtils.damp;

  const updateAnimation = (
    dt: number,
    moveSpeed: number,
    maxWalkSpeed: number,
    grounded: boolean,
    elapsed: number
  ) => {
    animState.blinkTimer -= dt;
    if (animState.blinkTimer <= 0) {
      animState.blinkDuration = 0.13;
      animState.blinkTimer = 2.6 + Math.random() * 3.0;
    }
    if (animState.blinkDuration > 0) {
      animState.blinkDuration -= dt;
      leftEyelid.scale.y = damp(leftEyelid.scale.y, 1, 28, dt);
      rightEyelid.scale.y = damp(rightEyelid.scale.y, 1, 28, dt);
    } else {
      leftEyelid.scale.y = damp(leftEyelid.scale.y, 0.01, 24, dt);
      rightEyelid.scale.y = damp(rightEyelid.scale.y, 0.01, 24, dt);
    }

    if (animState.actionTimer > 0) {
      animState.actionTimer = Math.max(0, animState.actionTimer - dt);
      if (animState.actionTimer === 0) {
        animState.action = 'none';
      }
    }

    const speedRatio = Math.min(moveSpeed / Math.max(maxWalkSpeed, 0.1), 1.75);
    const isMoving = speedRatio > 0.08;

    let targetHipsY = 0.92;
    let targetTorsoX = 0;
    let targetTorsoY = 0;
    let targetHeadX = 0;
    let targetHeadY = 0;
    let lHipX = 0;
    let rHipX = 0;
    let lKneeX = 0;
    let rKneeX = 0;
    let lShX = 0;
    let rShX = 0;
    let lShZ = 0.08;
    let rShZ = -0.08;
    let lElX = -0.1;
    let rElX = -0.1;

    if (!grounded) {
      targetTorsoX = 0.1;
      lHipX = -0.45;
      rHipX = 0.25;
      lKneeX = 0.65;
      rKneeX = 0.45;
      lShX = -0.85;
      rShX = -0.55;
      lShZ = 0.35;
      rShZ = -0.35;
      lElX = -0.5;
      rElX = -0.4;
    } else if (isMoving) {
      const freq = 6.2 + speedRatio * 5.2;
      animState.phase += dt * freq;
      const p = animState.phase;
      const swing = Math.sin(p);
      const bounce = Math.abs(Math.cos(p));
      const amp = Math.min(speedRatio, 1.45);

      targetHipsY = 0.91 + bounce * (0.048 * amp);
      targetTorsoX = 0.06 * amp + (speedRatio > 1.1 ? 0.14 : 0);
      targetTorsoY = -swing * 0.09 * amp;

      lHipX = swing * 0.68 * amp;
      rHipX = -swing * 0.68 * amp;
      lKneeX = Math.max(0, -Math.sin(p + 0.55)) * 0.95 * amp;
      rKneeX = Math.max(0, Math.sin(p + 0.55)) * 0.95 * amp;

      lShX = -swing * 0.65 * amp;
      rShX = swing * 0.65 * amp;
      lElX = -0.25 - Math.max(0, -swing) * 0.55 * amp;
      rElX = -0.25 - Math.max(0, swing) * 0.55 * amp;
    } else {
      const breath = Math.sin(elapsed * 2.1);
      targetHipsY = 0.92 + breath * 0.012;
      targetTorsoX = breath * 0.025;
      targetHeadX = -breath * 0.02;
      targetHeadY = Math.sin(elapsed * 0.65) * 0.08;
      lShZ = 0.09 + breath * 0.02;
      rShZ = -0.09 - breath * 0.02;
      lElX = -0.14;
      rElX = -0.14;
    }

    // Holding Redmi 9 phone pose!
    if (animState.holdingPhone || animState.action === 'phone') {
      rShX = -0.82;
      rShZ = -0.28;
      rElX = -0.92;
      targetHeadX = 0.22;
    } else if (animState.action === 'salute') {
      rShX = -1.65;
      rShZ = -0.35;
      rElX = -1.55;
      targetTorsoX = -0.04;
      targetHeadX = -0.08;
    } else if (animState.action === 'wave') {
      rShX = -2.1;
      rShZ = -0.55 + Math.sin(elapsed * 14) * 0.25;
      rElX = -0.75 + Math.sin(elapsed * 14) * 0.2;
    } else if (animState.action === 'shoot') {
      rShX = -2.45;
      lShX = -2.0;
      rElX = -0.35;
      lElX = -0.55;
      targetHipsY = 0.99;
      targetTorsoX = -0.12;
    } else if (animState.action === 'interact') {
      rShX = -0.95;
      rElX = -0.55;
      targetTorsoX = 0.1;
    } else if (animState.action === 'sit') {
      targetHipsY = 0.64;
      lHipX = -1.35;
      rHipX = -1.35;
      lKneeX = 1.38;
      rKneeX = 1.38;
      lShX = -0.25;
      rShX = -0.25;
    }

    const k = 14;
    hips.position.y = damp(hips.position.y, targetHipsY, k, dt);
    torso.rotation.x = damp(torso.rotation.x, targetTorsoX, k, dt);
    torso.rotation.y = damp(torso.rotation.y, targetTorsoY, k, dt);
    head.rotation.x = damp(head.rotation.x, targetHeadX, k, dt);
    head.rotation.y = damp(head.rotation.y, targetHeadY, k, dt);

    leftLeg.hip.rotation.x = damp(leftLeg.hip.rotation.x, lHipX, k, dt);
    rightLeg.hip.rotation.x = damp(rightLeg.hip.rotation.x, rHipX, k, dt);
    leftLeg.knee.rotation.x = damp(leftLeg.knee.rotation.x, lKneeX, k, dt);
    rightLeg.knee.rotation.x = damp(rightLeg.knee.rotation.x, rKneeX, k, dt);

    leftArm.shoulder.rotation.x = damp(leftArm.shoulder.rotation.x, lShX, k, dt);
    rightArm.shoulder.rotation.x = damp(rightArm.shoulder.rotation.x, rShX, k, dt);
    leftArm.shoulder.rotation.z = damp(leftArm.shoulder.rotation.z, lShZ, k, dt);
    rightArm.shoulder.rotation.z = damp(rightArm.shoulder.rotation.z, rShZ, k, dt);
    leftArm.elbow.rotation.x = damp(leftArm.elbow.rotation.x, lElX, k, dt);
    rightArm.elbow.rotation.x = damp(rightArm.elbow.rotation.x, rElX, k, dt);

    // Facial expression timer & smooth morph targets
    if (animState.expressionTimer > 0) {
      animState.expressionTimer = Math.max(0, animState.expressionTimer - dt);
      if (animState.expressionTimer === 0) {
        animState.expression = animState.baseExpression;
      }
    }

    let browY = 0.06;
    let browZ = 0;
    let mouthSX = 1.0;
    let mouthSY = 1.0;
    let mouthY = -0.068;
    let pupilS = 1.0;
    let blushOp = 0.0;

    switch (animState.expression) {
      case 'senang':
        browY = 0.064;
        browZ = 0.06;
        mouthSX = 1.32;
        mouthSY = 1.35;
        mouthY = -0.064;
        blushOp = 0.34;
        break;
      case 'semangat':
        browY = 0.072;
        browZ = 0.1;
        mouthSX = 1.4;
        mouthSY = 2.05;
        mouthY = -0.066;
        pupilS = 1.18;
        blushOp = 0.42;
        break;
      case 'kaget':
        browY = 0.086;
        browZ = 0.14;
        mouthSX = 0.56;
        mouthSY = 2.6;
        mouthY = -0.068;
        pupilS = 1.24;
        break;
      case 'sedih':
        browY = 0.058;
        browZ = 0.28;
        mouthSX = 0.85;
        mouthSY = 0.85;
        mouthY = -0.077;
        break;
      case 'marah':
        browY = 0.048;
        browZ = -0.32;
        mouthSX = 1.05;
        mouthSY = 0.78;
        mouthY = -0.074;
        break;
      case 'santai':
      default:
        browY = 0.06;
        browZ = 0;
        mouthSX = 0.92;
        mouthSY = 0.88;
        mouthY = -0.069;
        break;
    }

    leftBrow.position.y = damp(leftBrow.position.y, browY, 12, dt);
    rightBrow.position.y = damp(rightBrow.position.y, browY, 12, dt);
    leftBrow.rotation.z = damp(leftBrow.rotation.z, browZ, 12, dt);
    rightBrow.rotation.z = damp(rightBrow.rotation.z, -browZ, 12, dt);
    mouth.scale.x = damp(mouth.scale.x, mouthSX, 12, dt);
    mouth.scale.y = damp(mouth.scale.y, mouthSY, 12, dt);
    mouth.position.y = damp(mouth.position.y, mouthY, 12, dt);
    leftPupil.scale.setScalar(damp(leftPupil.scale.x, pupilS, 12, dt));
    rightPupil.scale.setScalar(damp(rightPupil.scale.x, pupilS, 12, dt));
    blushMat.opacity = damp(blushMat.opacity, blushOp, 10, dt);

    animState.squash = damp(animState.squash, 0, 12, dt);
    const sY = (1 - animState.squash * 0.14) * baseScale;
    const sXZ = (1 + animState.squash * 0.08) * baseScale;
    root.scale.set(sXZ, sY, sXZ);
  };

  return {
    root,
    hips,
    torso,
    head,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    leftEyelid,
    rightEyelid,
    animState,
    updateAnimation,
    triggerAction,
    setHoldingPhone,
    setExpression,
  };
}
