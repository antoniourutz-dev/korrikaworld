import { MathUtils } from 'three';
import { GRAVITY, JUMP_VELOCITY } from './rules';
import { ANKLE, SHIN, THIGH, type GuardianRig } from './guardianModel';

const { lerp, clamp, smoothstep } = MathUtils;
const tau = Math.PI * 2;

export interface GuardianPose {
  time: number;
  /** A full left-right cycle, measured in turns. */
  stride?: number;
  run?: number;
  pace?: number;
  lean?: number;
  jump?: number;
  verticalSpeed?: number;
  land?: number;
  slide?: number;
  board?: boolean;
  cheer?: number;
  stumble?: number;
  wave?: number;
}

// Ankle travel in local Z, clearance of the sole, then toe pitch. During
// support the shoe travels backwards at a constant speed and stays flat.
const footPath = [
  [-.211, 0, 0], [0, 0, 0], [.211, 0, 0],
  [.389,.052,-.56], [.442,.112,-1.08], [.343,.15,-1.16],
  [.146,.17,-.87], [-.086,.164,-.39], [-.265,.117,.012], [-.327,.043,.19],
];

function sampleFoot(phase: number, axis: number) {
  const count = footPath.length;
  const frame = phase * count;
  const i = Math.floor(frame);
  const a = footPath[(i + count - 1) % count][axis];
  const b = footPath[i][axis];
  const c = footPath[(i + 1) % count][axis];
  const d = footPath[(i + 2) % count][axis];
  const t = frame - i;
  if (i < 2) return lerp(b,c,t);
  return b + .5*t*(c-a + t*(2*a-5*b+4*c-d + t*(3*(b-c)+d-a)));
}

function plantFoot(limb: GuardianRig['limbs'][number], height: number, z: number, lift: number, pitch: number) {
  // Rotate about the toe at push-off and about the heel on approach.
  const ankleY = ANKLE * Math.cos(pitch) + lift + (pitch < 0 ? .29 : .205) * Math.abs(Math.sin(pitch));
  const down = height - ankleY;
  const cosine = (down*down + z*z - THIGH*THIGH - SHIN*SHIN) / (2*THIGH*SHIN);
  const bend = Math.acos(clamp(cosine,-.999,1));
  const thigh = Math.atan2(-z,down) + Math.atan2(SHIN*Math.sin(bend), THIGH + SHIN*Math.cos(bend));
  limb.thigh.rotation.x = thigh;
  limb.knee.rotation.x = -bend;
  limb.foot.rotation.x = pitch - thigh + bend;
}

const style = {
  ku:    { bounce: .092, drive: .84, nod: .04, spring: .12, reach: .42 },
  kimu:  { bounce: .127, drive: .78, nod: .08, spring: .34, reach: .86 },
  doinu: { bounce: .110, drive: .91, nod: .13, spring: .16, reach: .60 },
  bira:  { bounce: .080, drive: .95, nod: .05, spring: .25, reach: 1.1 },
};

/** Sample from the clock, never from the previous pose. The same rig can
 * transition between the dressing room, a new race and any power-up. */
export function poseGuardian(rig: GuardianRig, {
  time, stride = 0, run = 0, pace = 0, lean = 0, jump = 0, verticalSpeed = 0,
  land = 0, slide = 0, board = false, cheer = 0, stumble = 0, wave = 0,
}: GuardianPose) {
  const { hips, torso, head, crest, eyes, smile, pack, bodyGroup } = rig;
  const personality = style[rig.id];
  const cycle = tau * (stride - .10);
  const beat = Math.sin(cycle);
  const rise = .5 - .5*Math.cos(cycle*2);
  const breath = Math.sin(time*2.7);
  const sway = Math.sin(time*1.82);
  const idle = 1 - run;
  const air = board ? 0 : jump * (1-slide);
  const push = clamp(verticalSpeed/JUMP_VELOCITY, -1, 1);
  const tuck = 1 - Math.abs(push);
  const grounded = (1-air)*(1-slide);
  const step = board ? 0 : run * grounded * (1-land*.76);
  const balance = board ? 1-slide : 0;
  const impact = land * grounded;
  const pump = cheer * grounded * (1-stumble);
  const idleTilt = idle * (sway*.051 + wave*.105);
  const twist = beat * step;
  const boardLift = board ? .045 + Math.sin(time*7)*.034 : 0;
  rig.hoverboardGroup.position.y = boardLift;
  rig.hoverboardGroup.visible = board;
  bodyGroup.position.y = board ? .22 + boardLift : 0;

  const standing = .694 + .011*breath;
  const running = .615 + personality.bounce*rise;
  const high = board ? .602 + .026*breath : lerp(lerp(standing,running,run),.657,air);
  const height = lerp(high - .133*impact - .052*stumble, .395, slide);
  hips.position.set(.03*idle*sway + .023*twist, height, 0);
  torso.rotation.set(
    -.035 - step*(.144 + .065*pace) - .18*impact + air*(.16*push-.08)
      + .96*slide - .12*balance + .28*stumble + .105*pump,
    -.205*twist + .45*balance + .23*air - .12*pump - .14*wave,
    .055*twist + idleTilt*.45 + lean*.38 - .095*pump + .12*stumble,
  );
  head.rotation.set(
    -torso.rotation.x*.83 + .042*breath*idle + .06*push*air - .07*impact + .095*pump,
    -torso.rotation.y*.78 + .13*sway*idle + lean*.23,
    idleTilt + twist*personality.nod - .12*stumble - lean*.37,
  );
  crest.rotation.set(
    personality.spring*(.26*breath*idle + step*Math.sin(2*cycle-.64) - push*air - impact),
    0, -lean*.77 + personality.spring*(.32*sway - .56*twist),
  );
  pack.position.y = .32 + .023*step*Math.sin(2*cycle-1.1) + .09*slide;
  pack.rotation.x = -.04 + .077*step*Math.sin(2*cycle) - .1*impact;
  eyes.scale.y = .065 + .935*smoothstep(Math.abs((time+.11)%3.73 - 2.55), .008, .091);
  smile.scale.set(1+.15*wave, 1+.34*wave+.46*pump-.89*stumble, 1);

  for (const limb of rig.limbs) {
    const { s, arm, elbow, hand } = limb;
    const phase = (stride + (s === 1 ? .5 : 0)) % 1;
    const drive = -Math.cos(tau * (phase-.031));
    const spread = .24 + .035*breath + .20*step;
    const salute = s === 1 ? wave : 0;
    const fist = s === -1 ? pump : 0;
    const raise = salute + fist;
    const swing = drive * personality.drive - .48;
    arm.rotation.set(
      -.14 + .085*s*sway*idle + step*(swing+.17)*(1-fist) + .16*raise - .25*slide
        + air*(s*.76-.32) + balance*(s*.36-.16) + .44*stumble,
      -.09*s + .26*s*step + .31*s*raise,
      s*(spread + 1.50*salute + 1.56*fist + balance*.99 + air*(.22+personality.reach*tuck)
        + .43*stumble + .42*slide) - lean*.53,
    );
    elbow.rotation.set(
      .37 + step*(.79+.18*drive)*(1-fist) + air*(.64-.48*tuck) - .16*slide - .25*raise,
      0, s*(salute*(.64 + .25*Math.sin(time*13)) + .61*fist + .15*balance),
    );
    hand.rotation.set(.074*drive*step, s*.07, s*salute*.32*Math.sin(time*13+.4));

    let z = lerp(s*.035, sampleFoot(phase,0)*(1+.065*pace), step);
    let lift = Math.max(0, sampleFoot(phase,1))*step;
    let pitch = sampleFoot(phase,2)*step;
    if (board) z = s*.244;
    if (air) {
      z = lerp(z, s === 1 ? -.283 : .339, air);
      lift = lerp(lift, (s === 1 ? .165 : .073) + tuck*.138 + .062*push, air);
      pitch = lerp(pitch, s === 1 ? .12 : -.82, air);
    }
    plantFoot(limb, height, lerp(z, s===1 ? -.526 : -.226,slide), lift*(1-slide),
      lerp(pitch, s===1 ? .48 : .035,slide));
  }

  // Compensate for the tilt of the shoulders so the scarf trails behind
  // during a dive and the lower corners of the cape stay off the track.
  rig.tails.forEach((animate, i) => {
    const yaw = rig.tails.length === 1 ? 0 : -.31 - i*.28;
    animate(time*3.4 + stride*tau + i*2, .08 + run*.74 + .14*pace + 1.52*slide,
      yaw + lean*1.26 - .21*twist, .12 + .20*push*air);
  });
}

export function previewMotion(time: number): GuardianPose {
  const t = time % 5.5;
  const duration = 2*JUMP_VELOCITY/GRAVITY;
  const flight = (t-1.23)/duration;
  return {
    time, run: 1, stride: time*2.06, pace: .34,
    jump: smoothstep(Math.min(flight,1-flight),0,.14),
    verticalSpeed: (1 - 2*clamp(flight,0,1))*JUMP_VELOCITY,
    land: Math.sin(Math.PI*clamp((t-1.23-duration)/.22,0,1)),
    slide: smoothstep(Math.min(t-3.1,3.98-t),0,.15),
    cheer: Math.sin(Math.PI*clamp((t-4.56)/.56,0,1)),
  };
}
