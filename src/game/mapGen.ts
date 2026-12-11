import { MapNode, MapNodeType, MysteryEvent } from './types';

export const TOTAL_FLOORS = 11; // 0..9 climb + 10 = Boss

export function generateSpireMap(): MapNode[] {
  const nodes: MapNode[] = [];
  const lanesPerFloor = 4;
  const grid: (MapNode | null)[][] = [];

  for (let floor = 0; floor < TOTAL_FLOORS - 1; floor += 1) {
    const row: (MapNode | null)[] = [null, null, null, null];

    // Pick 3 or 4 active lanes per floor (Floor 0 always has 3 entry points)
    const activeLanes =
      floor === 0
        ? [0, 1, 3]
        : floor === 5
          ? [0, 1, 2, 3] // Treasure chest floor
          : [0, 1, 2, 3].filter(() => Math.random() < 0.82);

    if (activeLanes.length < 2) {
      activeLanes.push(0, 2);
    }

    for (const lane of activeLanes) {
      let type: MapNodeType = 'combat';
      if (floor === 0) {
        type = 'combat';
      } else if (floor === 5) {
        type = 'treasure';
      } else if (floor === TOTAL_FLOORS - 2) {
        type = 'rest';
      } else if (floor === 3) {
        type = lane === 1 ? 'merchant' : Math.random() < 0.45 ? 'event' : 'combat';
      } else if (floor === 6) {
        type = lane === 2 ? 'elite' : Math.random() < 0.4 ? 'event' : 'combat';
      } else {
        const r = Math.random();
        if (r < 0.4) type = 'combat';
        else if (r < 0.6) type = 'event';
        else if (r < 0.76) type = 'rest';
        else if (r < 0.88) type = 'merchant';
        else type = 'elite';
      }

      const node: MapNode = {
        id: `f${floor}_l${lane}`,
        floor,
        lane,
        xJitter: (Math.random() - 0.5) * 0.45,
        yJitter: (Math.random() - 0.5) * 0.28,
        type,
        nextIds: [],
        visited: false,
      };
      row[lane] = node;
      nodes.push(node);
    }
    grid.push(row);
  }

  // Boss node at summit
  const bossNode: MapNode = {
    id: `f${TOTAL_FLOORS - 1}_boss`,
    floor: TOTAL_FLOORS - 1,
    lane: 1.5,
    xJitter: 0,
    yJitter: 0,
    type: 'boss',
    nextIds: [],
    visited: false,
  };
  nodes.push(bossNode);

  // Connect paths without chaotic crossing & ensure every node on floor+1 has at least 1 parent
  for (let floor = 0; floor < TOTAL_FLOORS - 2; floor += 1) {
    const currentRow = grid[floor];
    const nextRow = grid[floor + 1];
    const nextLanes = nextRow
      .map((n, idx) => (n ? idx : -1))
      .filter((idx) => idx >= 0);

    const hasIncoming = new Set<number>();

    for (let lane = 0; lane < lanesPerFloor; lane += 1) {
      const current = currentRow[lane];
      if (!current) continue;

      // Connect to nearest next lanes within distance <= 1 (or closest available)
      const near = nextLanes.filter((nl) => Math.abs(nl - lane) <= 1);
      const targets =
        near.length > 0
          ? near.filter((_, idx) => idx === 0 || Math.random() < 0.52)
          : [nextLanes.reduce((best, nl) => (Math.abs(nl - lane) < Math.abs(best - lane) ? nl : best), nextLanes[0])];

      targets.forEach((nl) => {
        const targetNode = nextRow[nl];
        if (targetNode && !current.nextIds.includes(targetNode.id)) {
          current.nextIds.push(targetNode.id);
          hasIncoming.add(nl);
        }
      });
    }

    // Guarantee no orphan node in nextRow
    nextLanes.forEach((nl) => {
      if (!hasIncoming.has(nl)) {
        const currLanes = currentRow
          .map((n, idx) => (n ? idx : -1))
          .filter((idx) => idx >= 0);
        const closest = currLanes.reduce(
          (best, cl) => (Math.abs(cl - nl) < Math.abs(best - nl) ? cl : best),
          currLanes[0],
        );
        const parent = currentRow[closest];
        const child = nextRow[nl];
        if (parent && child && !parent.nextIds.includes(child.id)) {
          parent.nextIds.push(child.id);
        }
      }
    });
  }

  // Last regular floor connects to Boss
  for (let lane = 0; lane < lanesPerFloor; lane += 1) {
    const node = grid[TOTAL_FLOORS - 2][lane];
    if (node) {
      node.nextIds = [bossNode.id];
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
