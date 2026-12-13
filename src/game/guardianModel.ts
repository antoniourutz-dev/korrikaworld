import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GUARDIANS, type GuardianId } from './guardians';
import type { AccessoryId } from './rules';
import { makeGuardianPowers } from './guardianPowers';

type Point = [number, number, number];
type Part = THREE.Group;
const ink = 0x101833, snow = 0xfff9ed, sunny = 0xffb429;
const suits = {
  ku:    { main: 0x454ae5, trim: 0x20228b, edge: 0x738bff, scarf: 0x12e5ff, pack: 0x2a34b8 },
  kimu:  { main: 0x62b42c, trim: 0x14613b, edge: 0xa2e142, scarf: 0xffbe24, pack: 0x168355 },
  doinu: { main: 0xff8a15, trim: 0xbb351b, edge: 0xffcf38, scarf: 0xff4056, pack: 0xb7294a },
  bira:  { main: 0x00b8b2, trim: 0x00608c, edge: 0x42ebdb, scarf: 0xff7361, pack: 0x007fa1 },
};

function joint(parent: Part, x = 0, y = 0, z = 0) {
  const part = new THREE.Group();
  part.position.set(x, y, z);
  parent.add(part);
  return part;
}

// Combine the rigid pieces of each joint by finish, keeping the draw count
// independent of the number of stripes, appliqués and small costume details.
function sculptor() {
  const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .63 });
  const enamel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .28, metalness: .14 });
  const light = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const batches = new Map<Part, Map<THREE.Material, THREE.BufferGeometry[]>>();
  const ball = new THREE.SphereGeometry(1, 28, 18);
  const bead = new THREE.SphereGeometry(1, 12, 8);
  const transform = new THREE.Matrix4();

  function place(parent: Part, shape: THREE.BufferGeometry, color: number, pos: Point,
    size: Point, rot: Point, finish: THREE.Material) {
    // All parts use indexed position, normal, uv and colour attributes.
    const geo = shape;
    if (!geo.index) geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, i) => i));
    const tint = new THREE.Color(color);
    const normals = geo.attributes.normal;
    const rgb = new Float32Array(normals.count * 3);
    for (let i = 0; i < normals.count; i++) {
      const ao = finish === light ? 1 : .86 + .16 * normals.getY(i);
      rgb[3*i] = tint.r * ao;
      rgb[3*i + 1] = tint.g * ao;
      rgb[3*i + 2] = tint.b * (ao + (finish === light ? 0 : .055));
    }
    geo.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    transform.compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...size));
    geo.applyMatrix4(transform);
    if (!batches.has(parent)) batches.set(parent, new Map());
    const batch = batches.get(parent)!;
    if (!batch.has(finish)) batch.set(finish, []);
    batch.get(finish)!.push(geo);
  }

  function oval(parent: Part, color: number, pos: Point, size: Point, rot: Point = [0,0,0], finish: THREE.Material = cloth) {
    const sphere = Math.max(...size) < .17 ? bead : ball;
    place(parent, sphere.clone(), color, pos, size, rot, finish);
  }

  function box(parent: Part, color: number, pos: Point, size: Point, radius: number, rot: Point = [0,0,0], finish: THREE.Material = cloth) {
    place(parent, new RoundedBoxGeometry(...size, 2, radius), color, pos, [1,1,1], rot, finish);
  }

  function line(parent: Part, color: number, path: Point[], width: number, finish: THREE.Material = cloth) {
    const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p)));
    place(parent, new THREE.TubeGeometry(curve, path.length * 3, width, 7), color, [0,0,0], [1,1,1], [0,0,0], finish);
  }

  // Closed, tapered forms for ears, feathers, crests and curved horns.
  function tuft(parent: Part, color: number, base: Point, mid: Point, tip: Point, width: number, depth: number) {
    const path = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...base), new THREE.Vector3(...mid), new THREE.Vector3(...tip));
    const geo = new THREE.SphereGeometry(1, 16, 14);
    const positions = geo.attributes.position;
    for (let i=0; i<positions.count; i++) {
      const t = (positions.getY(i) + 1) / 2;
      const center = path.getPoint(t);
      const dir = path.getTangent(t);
      const taper = 1.42 - t * 1.17;
      const x = positions.getX(i) * width * taper;
      center.x += dir.y * x;
      center.y -= dir.x * x;
      center.z += positions.getZ(i) * depth * taper;
      positions.setXYZ(i, center.x, center.y, center.z);
    }
    geo.computeVertexNormals();
    place(parent, geo, color, [0,0,0], [1,1,1], [0,0,0], cloth);
  }

  function finish() {
    for (const [part, batchesByFinish] of batches) {
      for (const [material, pieces] of batchesByFinish) {
        const mesh = new THREE.Mesh(mergeGeometries(pieces)!, material);
        mesh.castShadow = material !== light;
        part.add(mesh);
        pieces.forEach(geo => geo.dispose());
      }
    }
    ball.dispose();
    bead.dispose();
    batches.clear();
  }
  return { place, cloth, oval, box, line, tuft, enamel, light, finish };
}

export const THIGH = .31, SHIN = .30, ANKLE = .125;
export type GuardianRig = ReturnType<typeof createGuardianModel>;

/** Local forward is -Z. The hip pivot moves independently of the collision root. */
export function createGuardianModel(id: GuardianId, outfit: AccessoryId = 'none') {
  const root = new THREE.Group();
  const bodyGroup = joint(root);
  const hips = joint(bodyGroup, 0, .70);
  const torso = joint(hips);
  const head = joint(torso, 0, 1.01, -.025);
  const crest = joint(head, 0, .32);
  const eyes = joint(head, 0, .005, -.515);
  const smile = joint(head, 0, -.081, -.566);
  const pack = joint(torso, 0, .32, .275);
  const { main, trim, edge, scarf, pack: shell } = suits[id];
  const { place, cloth, oval, box, line, tuft, enamel, light, finish } = sculptor();
  const sides = [-1,1] as const;
  const diamond = (part: Part, color: number, pos: Point, size: number, glow = false) =>
    box(part, color, pos, [size, size, size*.34], .025, [0,0,Math.PI/4], glow ? light : enamel);

  // A soft hood with a recessed contrast edge and a continuous ivory face.
  oval(head, main, [0,.03,.025], [.603,.526,.537]);
  // Concentric sections avoid jagged intersections around the hood opening.
  // The trim and face share the same boundary, including in profile.
  const rings = [
    [.547,.43,-.17], [.553,.426,-.275], [.532,.41,-.347],
    [.502,.381,-.39], [.459,.35,-.428], [.383,.304,-.476],
    [.30,.235,-.515], [.217,.16,-.54], [.117,.088,-.556], [0,0,-.563],
  ];
  for (const [first,last,color] of [[0,2,trim], [2,3,edge], [3,rings.length-1,0xfff1d8]]) {
    const surface = new THREE.PlaneGeometry(1,1,48,last-first);
    for(let i=first;i<=last;i++) {
      const [rx,ry,z] = rings[i];
      for(let j=0;j<=48;j++){
        const a = j*Math.PI/24;
        surface.attributes.position.setXYZ((i-first)*49+j,rx*Math.cos(a),ry*Math.sin(a)-.027,z);
      }
    }
    surface.computeVertexNormals();
    place(head,surface,color,[0,0,0],[1,1,1],[0,0,0],cloth);
  }
  for (const s of sides) {
    // Gloss and catchlights are part of the eyelid assembly, so they blink together.
    oval(eyes, 0x141328, [s*.191,0,-.006], [.09,.128,.052], [0,-s*.2,0], enamel);
    oval(eyes, 0x44326c, [s*.19,-.048,-.046], [.069,.068,.018]);
    oval(eyes, 0x15152e, [s*.19,.007,-.048], [.066,.084,.023]);
    oval(eyes, 0xffffff, [s*.19+.027,.045,-.07], [.031,.035,.012], [0,0,0], light);
    oval(eyes, 0xadefff, [s*.19-.032,-.046,-.066], [.014,.014,.009], [0,0,0], light);
    oval(head, 0xff8192, [s*.318,-.111,-.495], [.083,.039,.021], [.10,-s*.43,0]);
    oval(head, trim, [s*.199,.174,-.497], [.076,.022,.021], [0,-s*.28,-s*.14]);
    // Padded, colour-blocked side panels and piping on the rear seam.
    line(head, trim, [[s*.425,.33,.23],[s*.474,.14,.338],[s*.45,-.08,.352],[s*.355,-.282,.27]], .019);
    line(head, edge, [[s*.426,.304,.26],[s*.452,.094,.375],[s*.418,-.12,.373]], .014);
    oval(head, trim, [s*.565,-.045,.011], [.084,.167,.162], [0,0,0], enamel);
    oval(head, edge, [s*.608,-.045,.011], [.056,.124,.12], [0,0,0], enamel);
    oval(head, scarf, [s*.649,-.045,.011], [.02,.073,.075], [0,0,0], light);
  }
  line(smile, 0x361a36, [[-.078,.007,.008],[-.046,-.035,.004],[0,-.049,0],[.046,-.035,.004],[.078,.007,.008]], .015);
  // A raised centre stripe follows the back of the helmet.
  for (const s of sides) {
    line(head, trim, [[s*.073,.55,.01],[s*.073,.49,.28],[s*.073,.30,.474],[s*.073,.045,.555],[s*.073,-.16,.52]], .015);
  }
  diamond(head, trim, [0,.038,.554], .198);
  diamond(head, edge, [0,.038,.586], .126, true);
  diamond(head, snow, [0,.038,.609], .056, true);

  if (id === 'ku') {
    for (const s of sides) {
      tuft(crest, trim, [s*.3,-.17,.012],[s*.52,.056,.053],[s*.535,.441,.112], .202,.169);
      tuft(crest, edge, [s*.335,-.142,-.064],[s*.51,.094,-.054],[s*.523,.385,.066], .153,.113);
      tuft(crest, 0x20ecff, [s*.377,-.084,-.127],[s*.486,.11,-.115],[s*.505,.283,-.044], .093,.065);
      line(head, 0x48f8ff, [[s*.338,.315,-.36],[s*.432,.256,-.315],[s*.507,.16,-.238]], .021,light);
    }
    diamond(head, trim, [0,.357,-.405], .199);
    diamond(head, 0x12ecff, [0,.357,-.442], .139,true);
    diamond(head, snow, [0,.357,-.47], .061,true);
  } else if (id === 'doinu') {
    for (const s of sides) {
      line(crest, sunny, [[s*.225,.04,.05],[s*.459,.142,.03],[s*.512,.346,0],[s*.412,.418,-.038]], .084,enamel);
      oval(crest, edge, [s*.41,.418,-.038], [.088,.088,.088], [0,0,0], enamel);
      oval(head, trim, [s*.586,-.022,0], [.132,.229,.226]);
      oval(head, ink, [s*.67,-.022,0], [.085,.194,.193]);
      oval(head, sunny, [s*.726,-.022,0], [.045,.143,.143], [0,0,0], enamel);
      for(let j=-1;j<2;j++) oval(head,snow,[s*.77,-.022,j*.054],[.009,j===0?.077:.042,.013],[0,0,0],light);
    }
    line(head, trim, [[-.562,.071,.01],[-.38,.464,.01],[0,.563,.01],[.38,.464,.01],[.562,.071,.01]], .039);
    oval(head, trim, [-.045,.318,-.44],[.079,.054,.03],[0,0,.39]);
    line(head, trim, [[.007,.313,-.448],[.007,.47,-.33],[.112,.41,-.362]],.023);
  } else if (id === 'kimu') {
    line(crest, trim, [[0,.09,0],[0,.272,0],[-.026,.344,0]], .042);
    for (const s of sides) {
      const high = s===1 ? .524 : .436;
      oval(crest, s===1 ? 0x95e326 : 0x19b654, [s*.197,.323,.012],[.269,.127,.146],[0,0,s*.49]);
      line(crest,0xe1ff7f,[[0,.248,-.067],[s*.174,.298,-.132],[s*.382,high-.077,-.063]],.015);
      oval(head, trim,[s*.456,.328,.04],[.161,.173,.124]);
      oval(head,edge,[s*.463,.335,-.029],[.114,.122,.081]);
      for(let j=0;j<3;j++) oval(head,0xeaffab,[s*(.116+j*.075),.388-j*.036,-.372-j*.009],[.025,.027,.026]);
    }
  } else {
    for (const s of sides) {
      for (let j=0;j<2;j++) {
        tuft(crest, j===0?trim:edge,[s*.463,-.363,0],[s*.69,-.314+j*.12,.028],[s*(.81-j*.04),-.064+j*.212,.06],.113,.09);
      }
    }
    tuft(crest,trim,[-.135,.018,.02],[-.3,.515,.06],[.314,.414,.08],.235,.208);
    tuft(crest,edge,[-.135,.066,-.078],[-.23,.465,-.072],[.302,.404,.013],.149,.159);
    oval(crest,snow,[.27,.407,.031],[.082,.081,.086]);
    line(head,snow,[[-.236,.34,-.351],[-.036,.394,-.376],[.141,.316,-.411],[.294,.317,-.344]],.031);
  }

  if (outfit === 'goggles') {
    for (const s of sides) {
      line(head, ink, [[s*.345,.246,-.422],[s*.54,.195,-.16],[s*.564,.16,.13],[s*.377,.167,.405],[0,.17,.537]],.052);
      box(head, sunny, [s*.172,.288,-.445],[.337,.203,.119],.056,[-.39,-s*.25,0],enamel);
      box(head, ink, [s*.172,.281,-.479],[.311,.181,.104],.048,[-.39,-s*.25,0]);
      box(head, 0x00bffe, [s*.172,.277,-.507],[.27,.138,.086],.04,[-.39,-s*.25,0],enamel);
      line(head,snow,[[s*.19+.036,.308,-.55],[s*.19-.026,.258,-.556]],.011,light);
    }
  } else if (outfit === 'crown') {
    const crown = joint(head,0,.485,-.18);
    crown.rotation.x = -.21;
    for(let i=0;i<8;i++){
      const prong = joint(crown);
      prong.rotation.y = Math.PI*i/4;
      box(prong, sunny, [0,.03,-.235],[.209,.127,.059],.019,[0,0,0],enamel);
      diamond(prong,0xffd642,[0,.12,-.237],.148);
      oval(prong,0xffdd52,[0,.222,-.237],[.035,.035,.035],[0,0,0],enamel);
      if (i%2===0) diamond(prong,scarf,[0,.081,-.274],.075,true);
    }
  }

  // Short padded flight jacket, raised cuffs, neck wrap and running shorts.
  oval(hips, ink, [0,.013,0],[.34,.182,.264]);
  oval(torso, main, [0,.283,0],[.344,.346,.302]);
  oval(torso, trim, [0,.119,0],[.36,.129,.309]);
  oval(torso, main, [0,.168,0],[.365,.143,.314]);
  line(torso, ink, [[0,.087,-.27],[0,.185,-.315],[0,.307,-.3],[0,.489,-.255]],.017);
  for (const s of sides) {
    line(torso, trim, [[s*.212,.155,-.257],[s*.254,.269,-.197],[s*.224,.459,-.187],[s*.217,.467,.207]], .039);
    line(torso, edge, [[s*.243,.197,-.232],[s*.269,.26,-.202],[s*.246,.383,-.191]],.012);
  }
  diamond(torso, ink,[0,.334,-.296],.168);
  diamond(torso, scarf,[0,.334,-.324],.121,true);
  diamond(torso, snow,[0,.334,-.351],.055,true);
  oval(torso,trim,[0,.51,0],[.41,.138,.385]);
  oval(torso,scarf,[0,.544,0],[.433,.13,.397],[0,0,-.076]);
  oval(torso,scarf,[-.332,.51,.223],[.16,.121,.133]);

  // Bold emblems are legible from the chase camera.
  box(pack,ink,[0,-.022,.026],[.536,.496,.238],.089);
  box(pack,shell,[0,-.018,.088],[.5,.457,.212],.084);
  box(pack,edge,[0,-.013,.129],[.435,.396,.158],.067);
  box(pack,trim,[0,-.013,.15],[.395,.35,.144],.056);
  if (id === 'ku') {
    for (const r of [-1,1]) {
      line(pack,scarf,[[-.128,r*.058,.23],[.128,r*.058,.23]],.012,light);
      for (let b=-1;b<=1;b++) oval(pack, b===r ? sunny : snow,[b*.087,r*.058,.234],[.033,.048,.03],[0,0,0],light);
    }
  } else if (id === 'kimu') {
    for(const s of sides) oval(pack,0xccfc47,[s*.066,.017,.23],[.089,.046,.023],[0,0,s*.63],light);
    line(pack,snow,[[0,-.117,.23],[0,.023,.23]],.017,light);
  } else if (id === 'doinu') {
    for (const s of sides) oval(pack,0xffe536,[s*.077-.031,-.066+s*.016,.235],[.061,.042,.022],[0,0,.3],light);
    line(pack,0xffe536,[[-.07,-.09,.23],[-.07,.066,.23],[.077,.094,.23],[.077,-.048,.23]],.019,light);
  } else {
    for(const y of [-.067,.037]) line(pack,0x42ffef,[[-.146,y,.23],[-.065,y+.059,.23],[.068,y,.23],[.146,y+.059,.23]],.022,light);
  }
  for(const s of sides) box(pack,sunny,[s*.236,-.1,.1],[.074,.12,.116],.028,[0,0,0],enamel);

  function limb(s: -1 | 1) {
    const arm = joint(torso, s*.367,.401);
    const elbow = joint(arm,0,-.26);
    const hand = joint(elbow,0,-.241);
    oval(arm, trim,[0,-.105,0],[.144,.208,.15]);
    oval(arm, main,[0,-.055,0],[.151,.168,.157]);
    oval(arm, edge,[0,-.14,0],[.157,.054,.164]);
    oval(elbow, main,[0,-.08,0],[.12,.165,.119]);
    oval(elbow,ink,[0,-.171,0],[.131,.064,.136]);
    oval(elbow,scarf,[0,-.195,0],[.131,.041,.134],[0,0,0],light);
    oval(hand,snow,[0,-.07,0],[.129,.15,.146]);
    oval(hand,snow,[-s*.075,-.028,-.106],[.079,.092,.068]);
    oval(hand,trim,[s*.075,-.042,.006],[.07,.089,.111]);

    const thigh = joint(hips, s*.165,0);
    const knee = joint(thigh,0,-THIGH);
    const foot = joint(knee,0,-SHIN);
    oval(thigh, ink,[0,-.122,0],[.147,.221,.158]);
    oval(thigh,trim,[s*.09,-.116,0],[.069,.153,.104]);
    oval(knee,trim,[0,-.111,0],[.112,.209,.118]);
    oval(knee,ink,[0,-.128,0],[.116,.122,.128]);
    oval(knee,snow,[0,-.204,0],[.122,.046,.128]);

    // Three-piece running shoe with toe bumper, padded heel and coloured tread.
    box(foot,ink,[0,-.086,-.041],[.306,.078,.494],.037);
    box(foot,snow,[0,-.051,-.041],[.321,.084,.51],.04);
    box(foot,main,[0,.012,-.041],[.298,.162,.489],.075);
    oval(foot,trim,[0,.058,.044],[.155,.097,.166]);
    oval(foot,edge,[0,.011,-.18],[.15,.082,.135]);
    box(foot,scarf,[0,.025,.201],[.193,.059,.03],.013,[0,0,0],light);
    for(const z of [-.132,-.067]) box(foot,snow,[0,.092,z],[.175,.028,.034],.013);
    for(const z of [-.19,-.104,.061]) box(foot,scarf,[0,-.122,z],[.217,.011,.036],.005,[0,0,0],light);
    return { s, arm, elbow, hand, thigh, knee, foot };
  }
  const limbs = [limb(-1), limb(1)];
  finish();

  const tails = outfit === 'cape'
    ? [makeFabric(torso, [0,.513,.46], 1.01, .315, .58, 0x6327c5, sunny)]
    : [makeFabric(torso, [-.344,.531,.293], .85, .095, .082, scarf, snow),
       makeFabric(torso, [-.35,.512,.285], .63, .077, .061, scarf, trim)];

  return { id, root, bodyGroup, hips, torso, head, crest, eyes, smile, pack, limbs, tails,
    ...makeGuardianPowers(root, GUARDIANS[id].palette) };
}

// One double-sided strip per piece of fabric. Each row moves with a slight
// delay, retaining its arc length as the wind and the character change direction.
const ROWS = 15, COLS = 9;
function makeFabric(parent: Part, anchor: Point, length: number, startWidth: number, endWidth: number, color: number, trim: number) {
  const geo = new THREE.PlaneGeometry(1,1,COLS-1,ROWS-1);
  const position = geo.attributes.position as THREE.BufferAttribute;
  position.setUsage(THREE.DynamicDrawUsage);
  const colors = new Float32Array(ROWS*COLS*3);
  const dye = new THREE.Color(color), piping = new THREE.Color(trim);
  for(let i=0;i<ROWS;i++) for(let j=0;j<COLS;j++) {
    (i===ROWS-3 || (startWidth>.2 && (j===0 || j===COLS-1)) ? piping : dye).toArray(colors,(i*COLS+j)*3);
  }
  geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
  const fabric = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({side:THREE.DoubleSide, vertexColors:true}));
  fabric.position.set(...anchor);
  fabric.frustumCulled = false;
  parent.add(fabric);
  return (time: number, wind: number, yaw: number, lift: number) => {
    let x=0, y=0, z=0;
    for(let i=0;i<ROWS;i++) {
      const t=i/(ROWS-1), phase=time-t*5;
      const pitch=.21 + wind + lift*t + Math.sin(phase)*(.09+wind*.18);
      const side=yaw + .12*Math.cos(phase*.74);
      if(i) {
        const ds=length/(ROWS-1);
        y-=ds*Math.cos(pitch)*Math.cos(side);
        z+=ds*Math.sin(pitch)*Math.cos(side);
        x+=ds*Math.sin(side);
      }
      for(let j=0;j<COLS;j++) {
        const u=j/(COLS-1)*2-1;
        const w=u*THREE.MathUtils.lerp(startWidth,endWidth,t);
        const fold=Math.sin(u*6+phase*.6)*startWidth*.09;
        position.setXYZ(i*COLS+j,x+w*Math.cos(side),y+w*Math.sin(side)*Math.cos(pitch)+fold*Math.sin(pitch),z-w*Math.sin(side)*Math.sin(pitch)+fold*Math.cos(pitch));
      }
    }
    position.needsUpdate=true;
    geo.computeVertexNormals();
  };
}
