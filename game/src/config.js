// ASTRAL CHARTER — configuration: names, tuning and the 10-goal charter.
// Every number the game balances on lives here, so tuning never touches logic.
'use strict';

const CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 720,
  seed: 20261204,
  // Ship tuning
  thrustAccel: 90,        // px per second squared
  maxSpeed: 260,
  drag: 0.4,              // velocity damping per second
  thrustFuelPerSec: 2.2,
  jumpFuelPerUnit: 0.16,  // fuel per galaxy-map unit of jump distance
  scanFuel: 2,
  landFuel: 5,
  scanRange: 90,
  scanTimeSec: 2.0,
  // Starting state
  startFuel: 100,
  startHull: 100,
  startCredits: 60,
  // Economy
  oreCreditValue: 2,
  dataCreditValue: 5,
  // Hazards
  asteroidDamage: 8,
  flareFuelDrain: 12,
};

const SYSTEM_NAMES = [
  'Solace', 'Vireo', 'Kestrel', 'Halcyon', 'Emberline', 'Nadir',
  'Quill', 'Tarsus', 'Mire', 'Ostra', 'Vela', 'Terminus',
];

// Galaxy-map positions (0..1000 x 0..560) for the 12 systems.
const SYSTEM_POSITIONS = [
  [120, 300], [250, 180], [330, 380], [430, 140], [470, 300], [560, 430],
  [620, 200], [700, 330], [780, 160], [850, 400], [920, 260], [1050, 330],
];

const PLANET_TYPES = {
  rocky:   { color: '#b08968', ring: false, ore: [18, 34], data: [2, 6],  label: 'Rocky world' },
  ocean:   { color: '#3d8fd1', ring: false, ore: [6, 14],  data: [6, 12], label: 'Ocean world' },
  desert:  { color: '#d9a441', ring: false, ore: [12, 26], data: [3, 8],  label: 'Desert world' },
  ice:     { color: '#a8d8e8', ring: false, ore: [8, 18],  data: [5, 10], label: 'Ice world' },
  gas:     { color: '#c98a5a', ring: true,  ore: [4, 10],  data: [8, 14], label: 'Gas giant' },
  volcanic:{ color: '#e05a3a', ring: false, ore: [24, 44], data: [4, 9],  label: 'Volcanic world' },
};

const PLANET_NAMES = [
  'Aurel', 'Bastion', 'Cinder', 'Dunmore', 'Eos', 'Fenris', 'Gallow', 'Hesper',
  'Ivo', 'Juno', 'Kara', 'Lyra', 'Morrow', 'Nessa', 'Orin', 'Pell', 'Quorra',
  'Rhea', 'Sable', 'Tamsin', 'Ursa', 'Voss', 'Wren', 'Xanthe', 'Yara', 'Zephyr',
];

// The 10-goal charter. Each goal has an id, a label and a check(state) predicate.
const CHARTER_GOALS = [
  { id: 'survey3',   label: 'Survey 3 planets',        check: (s) => s.surveyedCount >= 3 },
  { id: 'survey6',   label: 'Survey 6 planets',        check: (s) => s.surveyedCount >= 6 },
  { id: 'ore50',     label: 'Collect 50 ore',          check: (s) => s.totalOre >= 50 },
  { id: 'ore100',    label: 'Collect 100 ore',         check: (s) => s.totalOre >= 100 },
  { id: 'relic1',    label: 'Recover 1 relic',         check: (s) => s.relics >= 1 },
  { id: 'relic3',    label: 'Recover 3 relics',        check: (s) => s.relics >= 3 },
  { id: 'visit6',    label: 'Visit 6 star systems',    check: (s) => s.visitedCount >= 6 },
  { id: 'visit12',   label: 'Visit all 12 systems',    check: (s) => s.visitedCount >= 12 },
  { id: 'credits500',label: 'Hold 500 credits',        check: (s) => s.credits >= 500 },
  { id: 'terminus',  label: 'Reach Terminus, the far rim', check: (s) => s.visited.has('Terminus') },
];

// Upgrade shop, sold at stations only.
const UPGRADES = [
  { id: 'engine',  name: 'Engine Mk II',  price: 120, desc: '+50% thrust, faster crossings' },
  { id: 'tank',    name: 'Tank Mk II',    price: 100, desc: '+50 max fuel, longer legs' },
  { id: 'scanner', name: 'Scanner Mk II', price: 90,  desc: '+100% scan range' },
  { id: 'shield',  name: 'Shield Weave', price: 150, desc: 'Hull slowly regenerates' },
];

const DISCOVERY_TEXTS = [
  'Derelict freighter adrift — salvageable cargo',
  'Ancient monolith humming in the dark',
  'Frozen ocean under a cracked crust',
  'Bioluminescent reefs in a shallow sea',
  'Precursor relay, still answering pings',
  'Crystalline caverns rich in ore veins',
  'A comet with a metal heart',
  'Ruined observatory, star charts intact',
];
