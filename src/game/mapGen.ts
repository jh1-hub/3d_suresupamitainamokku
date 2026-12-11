import { MapNode, MapNodeType, MysteryEvent } from './types';

export const TOTAL_FLOORS = 11; // 0..9 climb + 10 = Boss

const LANES_PER_FLOOR = 5;
const PATH_COUNT = 5;

export function generateSpireMap(): MapNode[] {
  // 1. Build empty grid [floor][lane] for climb floors (0 .. TOTAL_FLOORS - 2)
  const climbFloors = TOTAL_FLOORS - 1; // 10 floors: 0..9
  const activeGrid: boolean[][] = Array.from({ length: climbFloors }, () =>
    Array(LANES_PER_FLOOR).fill(false),
  );
  // edges[floor][fromLane] = Set of toLanes on floor + 1
  const edges: Set<number>[][] = Array.from({ length: climbFloors - 1 }, () =>
    Array.from({ length: LANES_PER_FLOOR }, () => new Set<number>()),
  );

  // 2. Trace non-crossing paths bottom-to-top (like Slay the Spire)
  let firstStartLane = -1;
  for (let p = 0; p < PATH_COUNT; p += 1) {
    let lane = Math.floor(Math.random() * LANES_PER_FLOOR);
    // Guarantee at least 2 distinct starting points on Floor 0
    if (p === 0) {
      firstStartLane = lane;
    } else if (p === 1 && lane === firstStartLane) {
      lane = (lane + 1 + Math.floor(Math.random() * (LANES_PER_FLOOR - 1))) % LANES_PER_FLOOR;
    }

    activeGrid[0][lane] = true;

    for (let floor = 0; floor < climbFloors - 1; floor += 1) {
      // Enforce non-crossing bounds from existing edges on this floor
      let minAllowed = Math.max(0, lane - 1);
      let maxAllowed = Math.min(LANES_PER_FLOOR - 1, lane + 1);

      for (let other = 0; other < lane; other += 1) {
        edges[floor][other].forEach((targetLane) => {
          if (targetLane > minAllowed) minAllowed = targetLane;
        });
      }
      for (let other = lane + 1; other < LANES_PER_FLOOR; other += 1) {
        edges[floor][other].forEach((targetLane) => {
          if (targetLane < maxAllowed) maxAllowed = targetLane;
        });
      }

      const candidates: number[] = [];
      for (let nl = minAllowed; nl <= maxAllowed; nl += 1) {
        candidates.push(nl);
      }
      const nextLane =
        candidates.length > 0
          ? candidates[Math.floor(Math.random() * candidates.length)]
          : Math.max(0, Math.min(LANES_PER_FLOOR - 1, lane));

      edges[floor][lane].add(nextLane);
      activeGrid[floor + 1][nextLane] = true;
      lane = nextLane;
    }
  }

  // 3. Instantiate MapNode objects for active cells & build parent lookup
  const nodeGrid: (MapNode | null)[][] = Array.from({ length: climbFloors }, () =>
    Array(LANES_PER_FLOOR).fill(null),
  );
  const parentsMap = new Map<string, MapNode[]>();
  const nodes: MapNode[] = [];

  for (let floor = 0; floor < climbFloors; floor += 1) {
    for (let lane = 0; lane < LANES_PER_FLOOR; lane += 1) {
      if (!activeGrid[floor][lane]) continue;
      const node: MapNode = {
        id: `f${floor}_l${lane}`,
        floor,
        lane,
        xJitter: (Math.random() - 0.5) * 0.42,
        yJitter: (Math.random() - 0.5) * 0.26,
        type: 'combat',
        nextIds: [],
        visited: false,
      };
      nodeGrid[floor][lane] = node;
      parentsMap.set(node.id, []);
      nodes.push(node);
    }
  }

  for (let floor = 0; floor < climbFloors - 1; floor += 1) {
    for (let lane = 0; lane < LANES_PER_FLOOR; lane += 1) {
      const parent = nodeGrid[floor][lane];
      if (!parent) continue;
      const sortedTargets = Array.from(edges[floor][lane]).sort((a, b) => a - b);
      for (const targetLane of sortedTargets) {
        const child = nodeGrid[floor + 1][targetLane];
        if (child) {
          parent.nextIds.push(child.id);
          parentsMap.get(child.id)?.push(parent);
        }
      }
    }
  }

  // Boss node at summit
  const bossNode: MapNode = {
    id: `f${TOTAL_FLOORS - 1}_boss`,
    floor: TOTAL_FLOORS - 1,
    lane: 2,
    xJitter: 0,
    yJitter: 0,
    type: 'boss',
    nextIds: [],
    visited: false,
  };
  nodes.push(bossNode);

  for (let lane = 0; lane < LANES_PER_FLOOR; lane += 1) {
    const preBoss = nodeGrid[climbFloors - 1][lane];
    if (preBoss) {
      preBoss.nextIds = [bossNode.id];
    }
  }

  // 4. Fixed StS Landmark Floors
  const assignableNodes: MapNode[] = [];
  for (const node of nodes) {
    if (node.type === 'boss') continue;
    if (node.floor === 0) {
      node.type = 'combat';
    } else if (node.floor === 5) {
      node.type = 'treasure';
    } else if (node.floor === climbFloors - 1) {
      node.type = 'rest';
    } else {
      assignableNodes.push(node);
    }
  }

  // 5. Build balanced StS room bag for remaining assignable nodes
  const totalAssignable = assignableNodes.length;
  const shopCount = Math.max(2, Math.round(totalAssignable * 0.1));
  const restCount = Math.max(2, Math.round(totalAssignable * 0.14));
  const eliteCount = Math.max(2, Math.round(totalAssignable * 0.14));
  const eventCount = Math.max(3, Math.round(totalAssignable * 0.24));

  const bag: MapNodeType[] = [];
  for (let i = 0; i < shopCount; i += 1) bag.push('merchant');
  for (let i = 0; i < restCount; i += 1) bag.push('rest');
  for (let i = 0; i < eliteCount; i += 1) bag.push('elite');
  for (let i = 0; i < eventCount; i += 1) bag.push('event');
  while (bag.length < totalAssignable) {
    bag.push('combat');
  }
  // Fisher-Yates shuffle
  for (let i = bag.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = bag[i];
    bag[i] = bag[j];
    bag[j] = tmp;
  }

  const nodeById = new Map<string, MapNode>();
  for (const n of nodes) nodeById.set(n.id, n);

  const canAssignType = (node: MapNode, candidate: MapNodeType): boolean => {
    // Early-floor restrictions (no elites/rest on 2F, no rest right before 10F guaranteed rest)
    if (node.floor <= 1 && (candidate === 'elite' || candidate === 'rest')) {
      return false;
    }
    if (node.floor === climbFloors - 2 && candidate === 'rest') {
      return false;
    }

    const noConsecutive =
      candidate === 'rest' || candidate === 'merchant' || candidate === 'elite';

    // Rule A: Never match any incoming parent's type for rest / merchant / elite
    const parents = parentsMap.get(node.id) || [];
    if (noConsecutive) {
      for (const p of parents) {
        if (p.type === candidate) return false;
      }
    }

    // Rule B: Never match an already-assigned child's type for rest / merchant / elite
    if (noConsecutive) {
      for (const cid of node.nextIds) {
        const child = nodeById.get(cid);
        if (child && child.type === candidate) return false;
      }
    }

    // Rule C: Distinct siblings sharing the same parent (no duplicate rest/merchant/elite/event branches)
    if (candidate !== 'combat') {
      for (const p of parents) {
        for (const sibId of p.nextIds) {
          if (sibId === node.id) continue;
          const sib = nodeById.get(sibId);
          if (sib && sib.type === candidate) return false;
        }
      }
    }

    return true;
  };

  // Assign rooms floor-by-floor (bottom to top) drawing first valid match from bag
  for (const node of assignableNodes) {
    let pickedIdx = -1;
    for (let i = 0; i < bag.length; i += 1) {
      if (canAssignType(node, bag[i])) {
        pickedIdx = i;
        break;
      }
    }
    if (pickedIdx >= 0) {
      node.type = bag[pickedIdx];
      bag.splice(pickedIdx, 1);
    } else {
      node.type = 'combat';
    }
  }

  // 6. Final strict invariant pass (guarantee zero consecutive rest / merchant / elite)
  for (const node of nodes) {
    for (const nextId of node.nextIds) {
      const child = nodeById.get(nextId);
      if (!child) continue;
      if (
        (node.type === 'rest' && child.type === 'rest') ||
        (node.type === 'merchant' && child.type === 'merchant') ||
        (node.type === 'elite' && child.type === 'elite')
      ) {
        if (child.floor !== climbFloors - 1) {
          child.type = 'combat';
        } else if (node.floor > 0 && node.floor !== 5) {
          node.type = 'combat';
        }
      }
    }
  }

  return nodes;
}

export const MYSTERY_EVENTS: MysteryEvent[] = [
  {
    id: 'obsidian_altar',
    title: '黒曜の血祭壇',
    description:
      '静寂の回廊に、赤く脈動する黒曜石の祭壇が佇んでいる。古の碑文には「血の代償により力は研ぎ澄まされる」と刻まれている。',
    choices: [
      {
        id: 'sacrifice_upgrade',
        label: '血を捧げてカードを鍛える',
        subLabel: 'HPを8失い、デッキのカード1枚を強化する',
      },
      {
        id: 'pray_heal',
        label: '静かに祈りを捧げる',
        subLabel: 'HPを14回復する',
      },
      {
        id: 'leave',
        label: '何もせず立ち去る',
        subLabel: '35ゴールドを拾って先へ進む',
      },
    ],
  },
  {
    id: 'golden_idol',
    title: '忘却の黄金像',
    description:
      '崩れかけた台座の上で、黄金の偶像が鈍い光を放っている。周囲の石畳には仕掛け罠の気配がある。',
    choices: [
      {
        id: 'take_gold',
        label: '黄金像を奪取する',
        subLabel: '110ゴールドを得るが、罠でHPを10失う',
      },
      {
        id: 'smash_idol',
        label: '台座ごと破壊して魔力を吸う',
        subLabel: '最大HPが6増加する',
      },
      {
        id: 'leave',
        label: '罠を警戒して通り過ぎる',
        subLabel: '被害を受けずに立ち去る',
      },
    ],
  },
  {
    id: 'wandering_smith',
    title: '彷徨える鍛冶師の霊',
    description:
      '青い炎を纏った鍛冶師の幻影が、あなたの剣とカードを見つめている。「我が鎚は未熟な刃を打ち直す」',
    choices: [
      {
        id: 'forge_card',
        label: '鍛冶を依頼する（50 G）',
        subLabel: '50Gを支払い、カード1枚を強化する',
      },
      {
        id: 'remove_card',
        label: '不要な呪縛を断ち切る',
        subLabel: 'デッキからカードを1枚削除する',
      },
      {
        id: 'leave',
        label: '礼を述べて立ち去る',
        subLabel: 'HPを8回復する',
      },
    ],
  },
];
