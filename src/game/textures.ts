import * as THREE from 'three';

export interface TextureLibrary {
  ceramicTile: THREE.CanvasTexture;
  terraceTile: THREE.CanvasTexture;
  classroomTile: THREE.CanvasTexture;
  woodTeak: THREE.CanvasTexture;
  clayRoof: THREE.CanvasTexture;
  clayRoofBump: THREE.CanvasTexture;
  plasterCream: THREE.CanvasTexture;
  plasterSage: THREE.CanvasTexture;
  plasterWarm: THREE.CanvasTexture;
  stoneWall: THREE.CanvasTexture;
  pavingBlock: THREE.CanvasTexture;
  asphaltRoad: THREE.CanvasTexture;
  grassField: THREE.CanvasTexture;
  basketballCourt: THREE.CanvasTexture;
  chalkboard: THREE.CanvasTexture;
  schoolSign: THREE.CanvasTexture;
  canteenBanner: THREE.CanvasTexture;
  madingBoard: THREE.CanvasTexture;
  merahPutih: THREE.CanvasTexture;
  garudaWall: THREE.CanvasTexture;
  tvScreen: THREE.CanvasTexture;
  batikAccent: THREE.CanvasTexture;
  houseNumber: THREE.CanvasTexture;
  housingSign: THREE.CanvasTexture;
  laptopDesktop: THREE.CanvasTexture;
  windowGlass: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { canvas: c, ctx: c.getContext('2d')! };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor = true,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function addNoiseGrain(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  alpha = 0.04,
  step = 2
) {
  const count = Math.min(2200, Math.floor((w * h) / (step * step * 18)));
  for (let i = 0; i < count; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const v = Math.random();
    if (v > 0.5) {
      ctx.fillStyle = `rgba(255,255,255,${(v - 0.5) * alpha * 2.2})`;
    } else {
      ctx.fillStyle = `rgba(0,0,0,${(0.5 - v) * alpha * 2.2})`;
    }
    ctx.fillRect(x, y, step + 1, step + 1);
  }
}

export function createTextureLibrary(maxAnisotropy: number): TextureLibrary {
  const aniso = Math.min(Math.max(maxAnisotropy, 1), 8);
  const all: THREE.CanvasTexture[] = [];
  const reg = (t: THREE.CanvasTexture) => {
    all.push(t);
    return t;
  };

  // 1. Ceramic Living Room Tile (60x60 Indonesian glossy marble porcelain)
  const ceramic = makeCanvas(512, 512);
  ceramic.ctx.fillStyle = '#ebe4d6';
  ceramic.ctx.fillRect(0, 0, 512, 512);
  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      const ox = tx * 256;
      const oy = ty * 256;
      const grad = ceramic.ctx.createLinearGradient(ox, oy, ox + 256, oy + 256);
      grad.addColorStop(0, '#f4efe4');
      grad.addColorStop(0.5, '#eae1d1');
      grad.addColorStop(1, '#f1ebde');
      ceramic.ctx.fillStyle = grad;
      ceramic.ctx.fillRect(ox + 3, oy + 3, 250, 250);
      // subtle marble veins
      ceramic.ctx.strokeStyle = 'rgba(165, 148, 120, 0.22)';
      ceramic.ctx.lineWidth = 2;
      ceramic.ctx.beginPath();
      ceramic.ctx.moveTo(ox + 18, oy + 40 + tx * 35);
      ceramic.ctx.bezierCurveTo(ox + 95, oy + 120, ox + 165, oy + 75, ox + 240, oy + 205);
      ceramic.ctx.stroke();
      ceramic.ctx.strokeStyle = 'rgba(180, 165, 140, 0.15)';
      ceramic.ctx.lineWidth = 1.2;
      ceramic.ctx.beginPath();
      ceramic.ctx.moveTo(ox + 65, oy + 225);
      ceramic.ctx.quadraticCurveTo(ox + 140, oy + 155, ox + 235, oy + 110);
      ceramic.ctx.stroke();
    }
  }
  // Grout lines
  ceramic.ctx.strokeStyle = '#b9afa0';
  ceramic.ctx.lineWidth = 5;
  ceramic.ctx.strokeRect(0, 0, 512, 512);
  ceramic.ctx.beginPath();
  ceramic.ctx.moveTo(256, 0);
  ceramic.ctx.lineTo(256, 512);
  ceramic.ctx.moveTo(0, 256);
  ceramic.ctx.lineTo(512, 256);
  ceramic.ctx.stroke();
  const ceramicTile = reg(finalizeTexture(ceramic.canvas, aniso, true, 4, 4));

  // 2. Decorative Indonesian Terrace Tile (Classic batik/terracotta motif)
  const terrace = makeCanvas(512, 512);
  terrace.ctx.fillStyle = '#e7dcc8';
  terrace.ctx.fillRect(0, 0, 512, 512);
  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      const cx = tx * 256 + 128;
      const cy = ty * 256 + 128;
      terrace.ctx.fillStyle = '#efe6d5';
      terrace.ctx.fillRect(tx * 256 + 4, ty * 256 + 4, 248, 248);
      terrace.ctx.strokeStyle = '#b85c38';
      terrace.ctx.lineWidth = 6;
      terrace.ctx.strokeRect(tx * 256 + 18, ty * 256 + 18, 220, 220);
      // Center diamond motif
      terrace.ctx.save();
      terrace.ctx.translate(cx, cy);
      terrace.ctx.fillStyle = '#496e5d';
      for (let i = 0; i < 4; i++) {
        terrace.ctx.rotate(Math.PI / 2);
        terrace.ctx.beginPath();
        terrace.ctx.moveTo(0, -14);
        terrace.ctx.quadraticCurveTo(32, -55, 0, -88);
        terrace.ctx.quadraticCurveTo(-32, -55, 0, -14);
        terrace.ctx.fill();
      }
      terrace.ctx.fillStyle = '#c86a3a';
      terrace.ctx.beginPath();
      terrace.ctx.arc(0, 0, 24, 0, Math.PI * 2);
      terrace.ctx.fill();
      terrace.ctx.fillStyle = '#e7dcc8';
      terrace.ctx.beginPath();
      terrace.ctx.arc(0, 0, 10, 0, Math.PI * 2);
      terrace.ctx.fill();
      terrace.ctx.restore();
    }
  }
  terrace.ctx.strokeStyle = '#8b7f6e';
  terrace.ctx.lineWidth = 6;
  terrace.ctx.strokeRect(0, 0, 512, 512);
  terrace.ctx.beginPath();
  terrace.ctx.moveTo(256, 0);
  terrace.ctx.lineTo(256, 512);
  terrace.ctx.moveTo(0, 256);
  terrace.ctx.lineTo(512, 256);
  terrace.ctx.stroke();
  const terraceTile = reg(finalizeTexture(terrace.canvas, aniso, true, 3, 2));

  // 3. School Classroom / Corridor Tile (classic clean cream/terazzo SMA tile)
  const clsTile = makeCanvas(512, 512);
  clsTile.ctx.fillStyle = '#dedad0';
  clsTile.ctx.fillRect(0, 0, 512, 512);
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const shade = (tx + ty) % 2 === 0 ? '#e5e2d8' : '#dbd7cc';
      clsTile.ctx.fillStyle = shade;
      clsTile.ctx.fillRect(tx * 128 + 2, ty * 128 + 2, 124, 124);
    }
  }
  addNoiseGrain(clsTile.ctx, 512, 512, 0.05, 4);
  clsTile.ctx.strokeStyle = '#9f9b90';
  clsTile.ctx.lineWidth = 3;
  for (let i = 0; i <= 4; i++) {
    clsTile.ctx.beginPath();
    clsTile.ctx.moveTo(i * 128, 0);
    clsTile.ctx.lineTo(i * 128, 512);
    clsTile.ctx.moveTo(0, i * 128);
    clsTile.ctx.lineTo(512, i * 128);
    clsTile.ctx.stroke();
  }
  const classroomTile = reg(finalizeTexture(clsTile.canvas, aniso, true, 8, 4));

  // 4. Warm Teak Wood (Kayu Jati)
  const wood = makeCanvas(512, 512);
  wood.ctx.fillStyle = '#7c4e29';
  wood.ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y++) {
    const wave = Math.sin(y * 0.09) * 14 + Math.cos(y * 0.03) * 8;
    const tone = Math.floor(110 + Math.sin(y * 0.14 + wave * 0.1) * 18);
    wood.ctx.fillStyle = `rgb(${tone + 18}, ${Math.floor(tone * 0.65)}, ${Math.floor(tone * 0.34)})`;
    wood.ctx.fillRect(0, y, 512, 1);
  }
  // Plank lines
  wood.ctx.strokeStyle = 'rgba(42, 22, 9, 0.55)';
  wood.ctx.lineWidth = 3;
  for (let i = 1; i < 4; i++) {
    wood.ctx.beginPath();
    wood.ctx.moveTo(0, i * 128);
    wood.ctx.lineTo(512, i * 128);
    wood.ctx.stroke();
  }
  addNoiseGrain(wood.ctx, 512, 512, 0.04, 2);
  const woodTeak = reg(finalizeTexture(wood.canvas, aniso, true, 1, 1));

  // 5. Clay Roof Tiles (Genteng Tanah Liat Indonesia) + Bump
  const roof = makeCanvas(512, 512);
  const roofBump = makeCanvas(512, 512);
  roof.ctx.fillStyle = '#8b3a1e';
  roof.ctx.fillRect(0, 0, 512, 512);
  roofBump.ctx.fillStyle = '#606060';
  roofBump.ctx.fillRect(0, 0, 512, 512);
  const cols = 8;
  const rows = 8;
  const cw = 512 / cols;
  const rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw;
      const y = r * rh;
      const varHue = (Math.random() - 0.5) * 16;
      const rg = roof.ctx.createLinearGradient(x, y, x + cw, y);
      rg.addColorStop(0, `rgb(${150 + varHue}, ${58 + varHue * 0.4}, ${30})`);
      rg.addColorStop(0.45, `rgb(${208 + varHue}, ${92 + varHue * 0.5}, ${44})`);
      rg.addColorStop(0.85, `rgb(${168 + varHue}, ${68 + varHue * 0.4}, ${34})`);
      rg.addColorStop(1, `rgb(${108}, ${40}, ${20})`);
      roof.ctx.fillStyle = rg;
      roof.ctx.fillRect(x, y, cw - 1, rh - 3);
      // Bottom overlap shadow
      roof.ctx.fillStyle = 'rgba(42, 14, 6, 0.52)';
      roof.ctx.fillRect(x, y + rh - 5, cw, 5);

      const bg = roofBump.ctx.createLinearGradient(x, y, x + cw, y);
      bg.addColorStop(0, '#383838');
      bg.addColorStop(0.5, '#dcdcdc');
      bg.addColorStop(1, '#202020');
      roofBump.ctx.fillStyle = bg;
      roofBump.ctx.fillRect(x, y, cw, rh - 2);
      roofBump.ctx.fillStyle = '#181818';
      roofBump.ctx.fillRect(x, y + rh - 4, cw, 4);
    }
  }
  addNoiseGrain(roof.ctx, 512, 512, 0.04, 2);
  const clayRoof = reg(finalizeTexture(roof.canvas, aniso, true, 5, 3));
  const clayRoofBump = reg(finalizeTexture(roofBump.canvas, aniso, false, 5, 3));

  // 6. Plaster Walls (Cream, Sage Green, Warm Beige)
  const makePlaster = (base: string, dark: string) => {
    const p = makeCanvas(512, 512);
    const g = p.ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, base);
    g.addColorStop(0.85, base);
    g.addColorStop(1, dark);
    p.ctx.fillStyle = g;
    p.ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 420; i++) {
      const rx = Math.random() * 512;
      const ry = Math.random() * 512;
      const rad = 10 + Math.random() * 35;
      p.ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(60,50,40,0.035)';
      p.ctx.beginPath();
      p.ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      p.ctx.fill();
    }
    addNoiseGrain(p.ctx, 512, 512, 0.035, 3);
    return reg(finalizeTexture(p.canvas, aniso, true, 2, 1));
  };
  const plasterCream = makePlaster('#f0e8d7', '#d8cfbc');
  const plasterSage = makePlaster('#b8c7b0', '#91a488');
  const plasterWarm = makePlaster('#e7d1b2', '#cbb191');

  // 7. Indonesian Natural Stone Wall (Batu Alam Pilar)
  const stone = makeCanvas(512, 512);
  stone.ctx.fillStyle = '#4e4b45';
  stone.ctx.fillRect(0, 0, 512, 512);
  const sRows = 10;
  const sh = 512 / sRows;
  for (let r = 0; r < sRows; r++) {
    let x = r % 2 === 0 ? 0 : -45;
    while (x < 512) {
      const sw = 72 + Math.floor(Math.random() * 58);
      const tone = 102 + Math.floor(Math.random() * 38);
      stone.ctx.fillStyle = `rgb(${tone + 4}, ${tone + 1}, ${tone - 5})`;
      stone.ctx.fillRect(x + 3, r * sh + 3, sw - 6, sh - 6);
      stone.ctx.fillStyle = 'rgba(255,255,255,0.09)';
      stone.ctx.fillRect(x + 3, r * sh + 3, sw - 6, 4);
      x += sw;
    }
  }
  addNoiseGrain(stone.ctx, 512, 512, 0.06, 2);
  const stoneWall = reg(finalizeTexture(stone.canvas, aniso, true, 2, 2));

  // 8. Paving Block (Halaman & Parkiran Indonesia)
  const paving = makeCanvas(512, 512);
  paving.ctx.fillStyle = '#635e57';
  paving.ctx.fillRect(0, 0, 512, 512);
  const pw = 64;
  const ph = 32;
  for (let r = 0; r < 512 / ph; r++) {
    const off = r % 2 === 0 ? 0 : -pw / 2;
    for (let c = 0; c < 512 / pw + 1; c++) {
      const shade = 148 + Math.floor((Math.random() - 0.5) * 28);
      paving.ctx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 9})`;
      paving.ctx.fillRect(c * pw + off + 2, r * ph + 2, pw - 4, ph - 4);
      paving.ctx.fillStyle = 'rgba(255,255,255,0.12)';
      paving.ctx.fillRect(c * pw + off + 2, r * ph + 2, pw - 4, 3);
    }
  }
  addNoiseGrain(paving.ctx, 512, 512, 0.05, 2);
  const pavingBlock = reg(finalizeTexture(paving.canvas, aniso, true, 6, 6));

  // 9. Asphalt Road (Jalan Komplek Indonesia)
  const asphalt = makeCanvas(512, 512);
  asphalt.ctx.fillStyle = '#3b3e42';
  asphalt.ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const c = 45 + Math.floor(Math.random() * 48);
    asphalt.ctx.fillStyle = `rgb(${c},${c + 2},${c + 4})`;
    asphalt.ctx.fillRect(x, y, 2, 2);
  }
  // White dashed center mark
  asphalt.ctx.fillStyle = 'rgba(235, 235, 228, 0.8)';
  asphalt.ctx.fillRect(246, 20, 20, 140);
  asphalt.ctx.fillRect(246, 280, 20, 140);
  const asphaltRoad = reg(finalizeTexture(asphalt.canvas, aniso, true, 1, 6));

  // 10. Tropical Grass Field
  const grass = makeCanvas(512, 512);
  grass.ctx.fillStyle = '#4e7c3d';
  grass.ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 550; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 10 + Math.random() * 28;
    grass.ctx.fillStyle = Math.random() > 0.5 ? 'rgba(104, 152, 68, 0.16)' : 'rgba(54, 92, 42, 0.16)';
    grass.ctx.beginPath();
    grass.ctx.arc(x, y, r, 0, Math.PI * 2);
    grass.ctx.fill();
  }
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const h = 4 + Math.random() * 8;
    grass.ctx.strokeStyle = Math.random() > 0.4 ? 'rgba(128,176,78,0.45)' : 'rgba(48,82,36,0.45)';
    grass.ctx.lineWidth = 1.4;
    grass.ctx.beginPath();
    grass.ctx.moveTo(x, y);
    grass.ctx.lineTo(x + (Math.random() - 0.5) * 4, y - h);
    grass.ctx.stroke();
  }
  const grassField = reg(finalizeTexture(grass.canvas, aniso, true, 10, 10));

  // 11. Indonesian School Basketball Court
  const court = makeCanvas(1024, 512);
  court.ctx.fillStyle = '#2d6a56';
  court.ctx.fillRect(0, 0, 1024, 512);
  // Inner court terracotta
  court.ctx.fillStyle = '#b95a3d';
  court.ctx.fillRect(48, 40, 928, 432);
  addNoiseGrain(court.ctx, 1024, 512, 0.045, 4);
  // Crisp white lines
  court.ctx.strokeStyle = '#f2f0e8';
  court.ctx.lineWidth = 8;
  court.ctx.strokeRect(48, 40, 928, 432);
  // Center line & circle
  court.ctx.beginPath();
  court.ctx.moveTo(512, 40);
  court.ctx.lineTo(512, 472);
  court.ctx.stroke();
  court.ctx.fillStyle = '#2d6a56';
  court.ctx.beginPath();
  court.ctx.arc(512, 256, 62, 0, Math.PI * 2);
  court.ctx.fill();
  court.ctx.stroke();
  // Paint areas
  court.ctx.fillStyle = '#2d6a56';
  court.ctx.fillRect(48, 176, 170, 160);
  court.ctx.strokeRect(48, 176, 170, 160);
  court.ctx.beginPath();
  court.ctx.arc(218, 256, 60, -Math.PI / 2, Math.PI / 2);
  court.ctx.stroke();
  court.ctx.fillRect(806, 176, 170, 160);
  court.ctx.strokeRect(806, 176, 170, 160);
  court.ctx.beginPath();
  court.ctx.arc(806, 256, 60, Math.PI / 2, -Math.PI / 2);
  court.ctx.stroke();
  // 3pt arcs
  court.ctx.beginPath();
  court.ctx.arc(108, 256, 175, -Math.PI * 0.42, Math.PI * 0.42);
  court.ctx.stroke();
  court.ctx.beginPath();
  court.ctx.arc(916, 256, 175, Math.PI * 0.58, -Math.PI * 0.58);
  court.ctx.stroke();
  const basketballCourt = reg(finalizeTexture(court.canvas, aniso, true, 1, 1));
  basketballCourt.wrapS = THREE.ClampToEdgeWrapping;
  basketballCourt.wrapT = THREE.ClampToEdgeWrapping;

  // 12. Classroom Chalkboard (Papan Tulis Hijau Indonesia)
  const board = makeCanvas(1024, 512);
  board.ctx.fillStyle = '#1f4432';
  board.ctx.fillRect(0, 0, 1024, 512);
  // Chalk dust smudges
  for (let i = 0; i < 180; i++) {
    board.ctx.fillStyle = 'rgba(240,248,240,0.03)';
    board.ctx.beginPath();
    board.ctx.arc(Math.random() * 1024, Math.random() * 512, 18 + Math.random() * 50, 0, Math.PI * 2);
    board.ctx.fill();
  }
  board.ctx.fillStyle = 'rgba(244, 248, 242, 0.92)';
  board.ctx.font = 'bold 42px "Plus Jakarta Sans", sans-serif';
  board.ctx.fillText('MATEMATIKA - XI IPA 1', 48, 86);
  board.ctx.strokeStyle = 'rgba(244, 248, 242, 0.55)';
  board.ctx.lineWidth = 3;
  board.ctx.beginPath();
  board.ctx.moveTo(48, 106);
  board.ctx.lineTo(540, 106);
  board.ctx.stroke();
  board.ctx.font = '32px "JetBrains Mono", monospace';
  board.ctx.fillText('1. f(x) = 2x² - 4x + 6', 64, 178);
  board.ctx.fillText('2. f\'(x) = 4x - 4 = 0  →  x = 1', 64, 242);
  board.ctx.fillText('3. Nilai minimum = f(1) = 4', 64, 306);
  board.ctx.fillStyle = 'rgba(255, 224, 120, 0.9)';
  board.ctx.font = 'italic 30px "Plus Jakarta Sans", sans-serif';
  board.ctx.fillText('PR: Kerjakan LKS Hal. 42 No. 1-5!', 64, 412);
  board.ctx.fillStyle = 'rgba(244, 248, 242, 0.78)';
  board.ctx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
  board.ctx.fillText('Kamis, 30 Des', 780, 74);
  board.ctx.fillText('Piket: Hanif, Budi', 725, 456);
  const chalkboard = reg(finalizeTexture(board.canvas, aniso, true, 1, 1));
  chalkboard.wrapS = THREE.ClampToEdgeWrapping;
  chalkboard.wrapT = THREE.ClampToEdgeWrapping;

  // 13. School Sign ("SMA IT IZZUDDIN")
  const sign = makeCanvas(1024, 256);
  sign.ctx.fillStyle = '#1b4938';
  sign.ctx.fillRect(0, 0, 1024, 256);
  sign.ctx.strokeStyle = '#f2c14e';
  sign.ctx.lineWidth = 10;
  sign.ctx.strokeRect(12, 12, 1000, 232);
  sign.ctx.fillStyle = '#f2c14e';
  sign.ctx.font = 'bold 28px "Plus Jakarta Sans", sans-serif';
  sign.ctx.textAlign = 'center';
  sign.ctx.fillText('YAYASAN PENDIDIKAN ISLAM', 512, 68);
  sign.ctx.fillStyle = '#ffffff';
  sign.ctx.font = '800 72px "Barlow Condensed", sans-serif';
  sign.ctx.fillText('SMA IT IZZUDDIN', 512, 150);
  sign.ctx.fillStyle = '#d7e3da';
  sign.ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
  sign.ctx.fillText('Gandus, Palembang · Unggul, Islami & Berprestasi', 512, 206);
  const schoolSign = reg(finalizeTexture(sign.canvas, aniso, true, 1, 1));
  schoolSign.wrapS = THREE.ClampToEdgeWrapping;
  schoolSign.wrapT = THREE.ClampToEdgeWrapping;

  // 14. Canteen Banner ("KANTIN SEHAT")
  const canteen = makeCanvas(1024, 256);
  canteen.ctx.fillStyle = '#c84b31';
  canteen.ctx.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 16; i++) {
    canteen.ctx.fillStyle = i % 2 === 0 ? '#f4ede2' : '#c84b31';
    canteen.ctx.fillRect(i * 64, 0, 64, 54);
  }
  canteen.ctx.fillStyle = '#1d2d2a';
  canteen.ctx.fillRect(0, 54, 1024, 202);
  canteen.ctx.fillStyle = '#f6c94e';
  canteen.ctx.textAlign = 'center';
  canteen.ctx.font = '800 72px "Barlow Condensed", sans-serif';
  canteen.ctx.fillText('KANTIN SEHAT & JUJUR', 512, 142);
  canteen.ctx.fillStyle = '#ffffff';
  canteen.ctx.font = '600 30px "Plus Jakarta Sans", sans-serif';
  canteen.ctx.fillText('Bakso · Mie Ayam · Gorengan · Es Jeruk Segar', 512, 204);
  const canteenBanner = reg(finalizeTexture(canteen.canvas, aniso, true, 1, 1));
  canteenBanner.wrapS = THREE.ClampToEdgeWrapping;
  canteenBanner.wrapT = THREE.ClampToEdgeWrapping;

  // 15. Mading Board (School Bulletin Board)
  const mading = makeCanvas(512, 384);
  mading.ctx.fillStyle = '#a07246';
  mading.ctx.fillRect(0, 0, 512, 384);
  mading.ctx.fillStyle = '#c39766';
  mading.ctx.fillRect(16, 16, 480, 352);
  // Pinned posters
  const posters = [
    { x: 34, y: 34, w: 138, h: 170, bg: '#f6f1e4', title: 'JADWAL', body: 'Senin: Upacara\nSelasa: MTK\nRabu: Fisika' },
    { x: 192, y: 40, w: 150, h: 140, bg: '#ffe082', title: 'INFO OSIS', body: 'Classmeeting\nBasket Jumat!' },
    { x: 360, y: 36, w: 120, h: 165, bg: '#c8e6c9', title: 'PIKET', body: 'Hanif\nRaka\nDina\nSiti' },
    { x: 64, y: 224, w: 210, h: 120, bg: '#e3f2fd', title: 'PENGUMUMAN', body: 'Jaga kebersihan\nkelas bersama.' },
    { x: 300, y: 218, w: 170, h: 130, bg: '#fce4ec', title: 'KARYA', body: 'Puisi Senja di\nHalaman Sekolah' },
  ];
  posters.forEach((p) => {
    mading.ctx.fillStyle = p.bg;
    mading.ctx.fillRect(p.x, p.y, p.w, p.h);
    mading.ctx.fillStyle = '#c62828';
    mading.ctx.beginPath();
    mading.ctx.arc(p.x + p.w / 2, p.y + 8, 5, 0, Math.PI * 2);
    mading.ctx.fill();
    mading.ctx.fillStyle = '#222';
    mading.ctx.font = 'bold 16px "Plus Jakarta Sans", sans-serif';
    mading.ctx.fillText(p.title, p.x + 12, p.y + 34);
    mading.ctx.font = '13px "Plus Jakarta Sans", sans-serif';
    p.body.split('\n').forEach((line, i) => {
      mading.ctx.fillText(line, p.x + 12, p.y + 58 + i * 20);
    });
  });
  const madingBoard = reg(finalizeTexture(mading.canvas, aniso, true, 1, 1));
  madingBoard.wrapS = THREE.ClampToEdgeWrapping;
  madingBoard.wrapT = THREE.ClampToEdgeWrapping;

  // 16. Merah Putih Flag
  const flag = makeCanvas(512, 340);
  flag.ctx.fillStyle = '#ce1126';
  flag.ctx.fillRect(0, 0, 512, 170);
  flag.ctx.fillStyle = '#f8f8f5';
  flag.ctx.fillRect(0, 170, 512, 170);
  addNoiseGrain(flag.ctx, 512, 340, 0.03, 2);
  const merahPutih = reg(finalizeTexture(flag.canvas, aniso, true, 1, 1));
  merahPutih.wrapS = THREE.ClampToEdgeWrapping;
  merahPutih.wrapT = THREE.ClampToEdgeWrapping;

  // 17. Garuda Wall Emblem
  const garuda = makeCanvas(256, 256);
  garuda.ctx.fillStyle = '#f4efe2';
  garuda.ctx.fillRect(0, 0, 256, 256);
  garuda.ctx.strokeStyle = '#5c3c22';
  garuda.ctx.lineWidth = 14;
  garuda.ctx.strokeRect(8, 8, 240, 240);
  garuda.ctx.fillStyle = '#c89b3c';
  garuda.ctx.beginPath();
  garuda.ctx.moveTo(128, 42);
  garuda.ctx.lineTo(204, 128);
  garuda.ctx.lineTo(128, 210);
  garuda.ctx.lineTo(52, 128);
  garuda.ctx.closePath();
  garuda.ctx.fill();
  garuda.ctx.fillStyle = '#8b2626';
  garuda.ctx.fillRect(102, 98, 52, 58);
  garuda.ctx.fillStyle = '#f4d35e';
  garuda.ctx.beginPath();
  garuda.ctx.arc(128, 126, 12, 0, Math.PI * 2);
  garuda.ctx.fill();
  const garudaWall = reg(finalizeTexture(garuda.canvas, aniso, true, 1, 1));
  garudaWall.wrapS = THREE.ClampToEdgeWrapping;
  garudaWall.wrapT = THREE.ClampToEdgeWrapping;

  // 18. Living Room TV Screen
  const tv = makeCanvas(512, 288);
  const tvGrad = tv.ctx.createLinearGradient(0, 0, 512, 288);
  tvGrad.addColorStop(0, '#0f2b3a');
  tvGrad.addColorStop(0.55, '#1d657c');
  tvGrad.addColorStop(1, '#e89d41');
  tv.ctx.fillStyle = tvGrad;
  tv.ctx.fillRect(0, 0, 512, 288);
  tv.ctx.fillStyle = '#f4b942';
  tv.ctx.beginPath();
  tv.ctx.arc(380, 110, 44, 0, Math.PI * 2);
  tv.ctx.fill();
  tv.ctx.fillStyle = '#14332a';
  tv.ctx.beginPath();
  tv.ctx.moveTo(0, 210);
  tv.ctx.lineTo(130, 145);
  tv.ctx.lineTo(260, 200);
  tv.ctx.lineTo(400, 155);
  tv.ctx.lineTo(512, 215);
  tv.ctx.lineTo(512, 288);
  tv.ctx.lineTo(0, 288);
  tv.ctx.closePath();
  tv.ctx.fill();
  tv.ctx.fillStyle = 'rgba(0,0,0,0.65)';
  tv.ctx.fillRect(0, 240, 512, 48);
  tv.ctx.fillStyle = '#ffffff';
  tv.ctx.font = 'bold 20px "Barlow Condensed", sans-serif';
  tv.ctx.fillText('BERITA PAGI  ·  CUACA CERAH BERAWAN DI SELURUH NUSANTARA', 22, 270);
  const tvScreen = reg(finalizeTexture(tv.canvas, aniso, true, 1, 1));
  tvScreen.wrapS = THREE.ClampToEdgeWrapping;
  tvScreen.wrapT = THREE.ClampToEdgeWrapping;

  // 19. Batik Accent (Carpet & Cushion)
  const batik = makeCanvas(512, 512);
  batik.ctx.fillStyle = '#4e2e20';
  batik.ctx.fillRect(0, 0, 512, 512);
  batik.ctx.strokeStyle = '#d4a359';
  batik.ctx.lineWidth = 5;
  for (let y = 0; y <= 512; y += 64) {
    for (let x = 0; x <= 512; x += 64) {
      batik.ctx.beginPath();
      batik.ctx.arc(x, y, 28, 0, Math.PI * 2);
      batik.ctx.stroke();
      batik.ctx.fillStyle = '#c08742';
      batik.ctx.beginPath();
      batik.ctx.arc(x + 32, y + 32, 9, 0, Math.PI * 2);
      batik.ctx.fill();
    }
  }
  const batikAccent = reg(finalizeTexture(batik.canvas, aniso, true, 2, 2));

  // 20. House Number Plaque
  const houseNo = makeCanvas(256, 128);
  houseNo.ctx.fillStyle = '#1b262c';
  houseNo.ctx.fillRect(0, 0, 256, 128);
  houseNo.ctx.strokeStyle = '#d9b25f';
  houseNo.ctx.lineWidth = 6;
  houseNo.ctx.strokeRect(6, 6, 244, 116);
  houseNo.ctx.fillStyle = '#f6e7c1';
  houseNo.ctx.textAlign = 'center';
  houseNo.ctx.font = 'bold 48px "Barlow Condensed", sans-serif';
  houseNo.ctx.fillText('NO. 17', 128, 64);
  houseNo.ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
  houseNo.ctx.fillText('GRIYA TANJUNG WAHID', 128, 98);
  const houseNumber = reg(finalizeTexture(houseNo.canvas, aniso, true, 1, 1));
  houseNumber.wrapS = THREE.ClampToEdgeWrapping;
  houseNumber.wrapT = THREE.ClampToEdgeWrapping;

  // 20b. Perumahan Gate Signboard ("GRIYA TANJUNG WAHID GANDUS")
  const hs = makeCanvas(1024, 220);
  hs.ctx.fillStyle = '#14332a';
  hs.ctx.fillRect(0, 0, 1024, 220);
  hs.ctx.strokeStyle = '#d9b25f';
  hs.ctx.lineWidth = 10;
  hs.ctx.strokeRect(10, 10, 1004, 200);
  hs.ctx.fillStyle = '#f2c14e';
  hs.ctx.textAlign = 'center';
  hs.ctx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
  hs.ctx.fillText('PERUMAHAN', 512, 62);
  hs.ctx.fillStyle = '#ffffff';
  hs.ctx.font = '800 58px "Barlow Condensed", sans-serif';
  hs.ctx.fillText('GRIYA TANJUNG WAHID GANDUS', 512, 134);
  hs.ctx.fillStyle = '#cfe5d8';
  hs.ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
  hs.ctx.fillText('Palembang · Lingkungan Nyaman, Asri & Aman', 512, 184);
  const housingSign = reg(finalizeTexture(hs.canvas, aniso, true, 1, 1));
  housingSign.wrapS = THREE.ClampToEdgeWrapping;
  housingSign.wrapT = THREE.ClampToEdgeWrapping;

  // 20c. Laptop Desktop Screen Texture
  const ld = makeCanvas(256, 160);
  const ldg = ld.ctx.createLinearGradient(0, 0, 256, 160);
  ldg.addColorStop(0, '#0f172a');
  ldg.addColorStop(0.5, '#1d4ed8');
  ldg.addColorStop(1, '#0d9488');
  ld.ctx.fillStyle = ldg;
  ld.ctx.fillRect(0, 0, 256, 160);
  // Desktop app icons
  const dIcons = ['#38bdf8', '#f59e0b', '#22c55e', '#ef4444'];
  dIcons.forEach((col, i) => {
    ld.ctx.fillStyle = col;
    ld.ctx.fillRect(14, 14 + i * 28, 18, 18);
    ld.ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ld.ctx.fillRect(38, 20 + i * 28, 34, 5);
  });
  // Mini VM window
  ld.ctx.fillStyle = 'rgba(15,23,42,0.88)';
  ld.ctx.fillRect(90, 24, 142, 92);
  ld.ctx.fillStyle = '#334155';
  ld.ctx.fillRect(90, 24, 142, 14);
  ld.ctx.fillStyle = '#4ade80';
  ld.ctx.font = 'bold 10px monospace';
  ld.ctx.fillText('VMware · Test OS', 98, 56);
  ld.ctx.fillStyle = '#e2e8f0';
  ld.ctx.fillText('Sandbox: AMAN', 98, 74);
  // Taskbar
  ld.ctx.fillStyle = 'rgba(9,13,18,0.92)';
  ld.ctx.fillRect(0, 140, 256, 20);
  const laptopDesktop = reg(finalizeTexture(ld.canvas, aniso, true, 1, 1));
  laptopDesktop.wrapS = THREE.ClampToEdgeWrapping;
  laptopDesktop.wrapT = THREE.ClampToEdgeWrapping;

  // 21. Window glass
  const win = makeCanvas(256, 256);
  const wg = win.ctx.createLinearGradient(0, 0, 256, 256);
  wg.addColorStop(0, '#8cc8db');
  wg.addColorStop(0.5, '#c2e4ee');
  wg.addColorStop(1, '#588fa3');
  win.ctx.fillStyle = wg;
  win.ctx.fillRect(0, 0, 256, 256);
  win.ctx.fillStyle = 'rgba(255,255,255,0.28)';
  win.ctx.beginPath();
  win.ctx.moveTo(0, 80);
  win.ctx.lineTo(140, 0);
  win.ctx.lineTo(190, 0);
  win.ctx.lineTo(0, 140);
  win.ctx.closePath();
  win.ctx.fill();
  win.ctx.strokeStyle = '#5c3c22';
  win.ctx.lineWidth = 14;
  win.ctx.strokeRect(0, 0, 256, 256);
  win.ctx.beginPath();
  win.ctx.moveTo(128, 0);
  win.ctx.lineTo(128, 256);
  win.ctx.moveTo(0, 128);
  win.ctx.lineTo(256, 128);
  win.ctx.stroke();
  const windowGlass = reg(finalizeTexture(win.canvas, aniso, true, 1, 1));
  windowGlass.wrapS = THREE.ClampToEdgeWrapping;
  windowGlass.wrapT = THREE.ClampToEdgeWrapping;

  // 22. Soft Contact Shadow
  const cs = makeCanvas(128, 128);
  const csg = cs.ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  csg.addColorStop(0, 'rgba(0,0,0,0.48)');
  csg.addColorStop(0.55, 'rgba(0,0,0,0.2)');
  csg.addColorStop(1, 'rgba(0,0,0,0)');
  cs.ctx.fillStyle = csg;
  cs.ctx.fillRect(0, 0, 128, 128);
  const contactShadow = reg(finalizeTexture(cs.canvas, 1, true, 1, 1));
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  return {
    ceramicTile,
    terraceTile,
    classroomTile,
    woodTeak,
    clayRoof,
    clayRoofBump,
    plasterCream,
    plasterSage,
    plasterWarm,
    stoneWall,
    pavingBlock,
    asphaltRoad,
    grassField,
    basketballCourt,
    chalkboard,
    schoolSign,
    canteenBanner,
    madingBoard,
    merahPutih,
    garudaWall,
    tvScreen,
    batikAccent,
    houseNumber,
    housingSign,
    laptopDesktop,
    windowGlass,
    contactShadow,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
