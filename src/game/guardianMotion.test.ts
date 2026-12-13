import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { GUARDIAN_LIST } from './guardians';
import { ANKLE, createGuardianModel } from './guardianModel';
import { poseGuardian, previewMotion } from './guardianMotion';

const close = (actual: number, expected: number, tolerance = 1e-6) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≠ ${expected}`);

test('each running shoe stays level through support, then clears the floor', () => {
  for (const { id } of GUARDIAN_LIST) {
    const rig = createGuardianModel(id);
    for (const pace of [0,1]) {
      for (let frame=0; frame<100; frame++) {
        const stride = frame/100;
        poseGuardian(rig, {time: frame/60, stride, run: 1, pace});
        rig.root.updateMatrixWorld(true);
        for (const {s, foot, knee} of rig.limbs) {
          const phase = (frame + (s===1 ? 50 : 0))%100;
          const ankle = foot.getWorldPosition(new Vector3());
          if (phase <= 20) {
            close(ankle.y, ANKLE);
            close(ankle.z, (phase-10)*.0211*(1+.065*pace));
            close(foot.matrixWorld.elements[5], 1);
          }
          if (phase === 40) assert.ok(ankle.y > .34);
          assert.ok(knee.rotation.x <= 0 && knee.rotation.x > -Math.PI);
          const sole = new Box3().setFromObject(foot, true);
          assert.ok(sole.min.y >= -.003, `${id} ${phase} ${sole.min.y}`);
        }
      }
    }
  }
});

test('landing bends the knees, a slide lowers the head without distorting the model', () => {
  const rig = createGuardianModel('bira');
  const pose = { time: .4, stride: .1, run: 1 };
  poseGuardian(rig, pose);
  const standing = rig.head.getWorldPosition(new Vector3()).y;
  const knee = rig.limbs[0].knee.rotation.x;
  poseGuardian(rig,{...pose, land: 1});
  assert.ok(rig.limbs[0].knee.rotation.x < knee);
  poseGuardian(rig,{...pose, slide: 1});
  assert.ok(rig.head.getWorldPosition(new Vector3()).y < standing-.5);
  for (const joint of [rig.bodyGroup,rig.hips,rig.torso,rig.head]) {
    assert.deepEqual(joint.scale.toArray(),[1,1,1]);
  }
});

test('hoverboard supports both feet and resets when returning to the lobby', () => {
  const rig = createGuardianModel('doinu');
  poseGuardian(rig, {time: 1.4, run: 1, board: true, jump: 1, lean: .18});
  assert.ok(rig.hoverboardGroup.visible);
  for (const {foot} of rig.limbs) {
    close(foot.getWorldPosition(new Vector3()).y - ANKLE, .22 + rig.hoverboardGroup.position.y);
  }
  poseGuardian(rig,{time: 1.5});
  assert.equal(rig.hoverboardGroup.visible, false);
  close(rig.bodyGroup.position.y,0);
  close(rig.torso.rotation.y,0);
});

test('wardrobe, jump and celebration leave the collision root untouched', () => {
  for (const {id} of GUARDIAN_LIST) {
    for (const accessory of ['none','goggles','crown','cape'] as const) {
      const rig = createGuardianModel(id, accessory);
      assert.equal(rig.tails.length, accessory==='cape' ? 1 : 2);
      rig.root.position.set(-2,1.3,0);
      rig.root.rotation.y = .3;
      for (const time of [0,.5,1.6,2.1,3.55,4.84,5.5]) {
        poseGuardian(rig,previewMotion(time));
        rig.root.updateMatrixWorld(true);
        rig.root.traverse(node => assert.ok(node.matrixWorld.elements.every(Number.isFinite)));
        assert.deepEqual(rig.root.position.toArray(),[-2,1.3,0]);
        close(rig.root.rotation.y,.3);
      }
    }
  }
});
