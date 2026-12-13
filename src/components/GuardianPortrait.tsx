import type { GuardianId } from '../game/guardians';
import ku from '../assets/guardians/ku.webp?inline';
import kimu from '../assets/guardians/kimu.webp?inline';
import doinu from '../assets/guardians/doinu.webp?inline';
import bira from '../assets/guardians/bira.webp?inline';

const portraits = { ku, kimu, doinu, bira };

export function GuardianPortrait({id, className}: {id: GuardianId; className?: string}) {
  return <img src={portraits[id]} className={className} alt="" draggable={false} />;
}
