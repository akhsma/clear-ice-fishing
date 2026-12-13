// shots.js — deterministic screenshot states (?shot=cover|fight|log|shop).
// Each builds a rich mid-season moment so the dossier contact sheet reads at
// a glance: fish on the line, catch counted, orders, log and day ledger.
import { fishValue } from './data.js';

function richSeason(s) {
  s.day = 3; s.minute = 432; s.coins = 386;               // day 3, 07:12 dawn
  s.holeIdx = 3; s.drilled = [0, 1, 2, 3, 4];            // Rock Ledge
  s.lureDepth = 0.5; s.baitIdx = 5;                        // leech
  s.baits = { waxworm: 9, minnow: 7, spoon: 4, jig: 5, shrimp: 3, leech: 6, smelt: 2, roe: 1 };
  s.rodIdx = 1; s.lineIdx = 1;                             // glass rod, 4 kg mono
  s.totalCaught = 14; s.totalKept = 11; s.perfectStrikes = 6;
  s.creel = [
    { species: 'walleye', kg: 2.84, value: fishValue('walleye', 2.84) },
    { species: 'perch', kg: 0.62, value: fishValue('perch', 0.62) },
    { species: 'whitefish', kg: 1.9, value: fishValue('whitefish', 1.9) },
    { species: 'pike', kg: 3.4, value: fishValue('pike', 3.4) },
    { species: 'crappie', kg: 0.71, value: fishValue('crappie', 0.71) },
  ];
  s.log = {
    perch: { count: 4, best: 0.81 }, bluegill: { count: 2, best: 0.44 }, roach: { count: 1, best: 0.38 },
    pike: { count: 2, best: 4.9 }, walleye: { count: 2, best: 2.84 }, whitefish: { count: 1, best: 1.9 },
    crappie: { count: 1, best: 0.71 }, trout: { count: 1, best: 1.6 }, burbot: { count: 1, best: 3.2 },
  };
  s.tagged = [
    { name: 'Biscuit', species: 'pike', kg: 5.6, bait: 'minnow', dayTagged: 1, returns: 1 },
    { name: 'Mabel', species: 'carp', kg: 4.2, bait: 'roe', dayTagged: 2, returns: 0 },
    { name: 'Captain', species: 'walleye', kg: 3.1, bait: 'leech', dayTagged: 1, returns: 2 },
  ];
  s.ordersDone = ['o1', 'o3'];
  s.feats = ['first', 'ten', 'big5', 'tag1', 'return1', 'order1', 'night'];
  s.ledger = { sales: 214, bonuses: 55, costs: 38 };
  s.seasonLedger = { sales: 612, bonuses: 110, costs: 210 };
  s.frozen = true;
}

function fightFish(s, species, kg, dist, tension, surge, xOff, tagName = null) {
  s.mode = 'fight';
  s.fish = {
    species, kg, tagName, tagRef: null, phase: 'fight', t: 4, angle: 0, radius: 60, dir: 1,
    interest: 1, mouth: 0.85, turnT: 0, jigPulse: 0, x: xOff, y: 0, heading: 0,
    dist, tension, stamina: 0.72, surge, surgeT: 1.4, surgeDir: xOff < 0 ? -1 : 1, xOff, overT: 0, perfect: true,
  };
}

export function applyShot(s, name) {
  richSeason(s);
  if (name === 'cover') {
    fightFish(s, 'walleye', 2.84, 30, 56, 0, -10, 'Captain');
    s.message = 'PERFECT STRIKE! Captain the walleye is on the line — reel when it rests, feed line on the run!';
    return null;
  }
  if (name === 'fight') {
    s.minute = 1035; // 17:15 dusk
    fightFish(s, 'pike', 5.62, 52, 103, 1, 150, 'Biscuit');
    s.message = 'Biscuit runs for the trench — feed line or the 4 kg mono snaps!';
    return null;
  }
  if (name === 'log') {
    s.day = 4; s.minute = 780;
    s.message = 'The log remembers every fish — and every name you gave one.';
    return 'log';
  }
  if (name === 'shop') {
    s.message = 'Sell the creel, fill orders, gear up before the thaw.';
    return 'shop';
  }
  return null;
}
