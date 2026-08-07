import { ALL_CARDS } from '../src/cards';
import { Card } from '../src/types';

function cloneCard(c: Card): Card {
  return { ...c, instanceId: Math.random().toString(36).substring(2, 9) };
}

interface StatRecord {
  picks: number;
  plays: number;
  wins: number;
  totalGames: number;
}

function run100RunsSimulation() {
  console.log(`\n==================================================`);
  console.log(`=== 山海异兽录：真实 100 局 PVE 游历全数据仿真测试 ===`);
  console.log(`==================================================\n`);

  const cardStats: Record<string, StatRecord> = {};
  ALL_CARDS.forEach(c => {
    cardStats[c.id] = { picks: 0, plays: 0, wins: 0, totalGames: 0 };
  });

  const TOTAL_RUNS = 100;
  let totalVictories = 0;

  for (let run = 1; run <= TOTAL_RUNS; run++) {
    // 随机或者策略性选出5张初始手牌（卡组构筑）
    // 前两张倾向低星(0-1祭品)，后三张包含高星
    const pool = [...ALL_CARDS];
    const deckCards: Card[] = [];

    // 随机抽取 5 张卡牌组成构筑
    for (let i = 0; i < 5; i++) {
      const idx = Math.floor(Math.random() * pool.length);
      const picked = pool.splice(idx, 1)[0];
      deckCards.push(picked);
      cardStats[picked.id].picks += 1;
      cardStats[picked.id].totalGames += 1;
    }

    // 模拟对战
    let pHp = 16;
    let runSuccess = true;
    let tributes = 0;
    const enemyFloorsHp = [6, 8, 10, 14, 18];

    for (const enemyHp of enemyFloorsHp) {
      let eHp = enemyHp;
      let hand = deckCards.map(c => cloneCard(c));
      let turn = 0;

      while (eHp > 0 && pHp > 0 && turn < 20) {
        turn++;
        if (hand.length === 0) hand = deckCards.map(c => cloneCard(c));

        // 挑选符合祭品要件且点数最大者打出
        const playable = hand.filter(c => !c.tribute || c.tribute === 0 || tributes >= c.tribute);
        if (playable.length > 0) {
          playable.sort((a, b) => b.currentValue - a.currentValue);
          const chosen = playable[0];
          cardStats[chosen.id].plays += 1;

          if (chosen.tribute && chosen.tribute > 0) {
            tributes -= chosen.tribute;
          }
          hand = hand.filter(h => h.instanceId !== chosen.instanceId);

          // 敌方随机出牌
          const enemyVal = Math.floor(Math.random() * 6) + 1;
          if (chosen.currentValue > enemyVal) {
            eHp -= 2;
            if (chosen.currentValue >= 5) eHp -= 1;
          } else if (enemyVal > chosen.currentValue) {
            pHp -= 2;
            tributes += 1; // 异兽战死获得祭品
          } else {
            tributes += 1;
          }
        } else {
          // 卡手无法出牌
          pHp -= 3;
        }
      }

      if (pHp <= 0) {
        runSuccess = false;
        break;
      }
      pHp = Math.min(16, pHp + 2); // 通关回复生命
    }

    if (runSuccess) {
      totalVictories++;
      deckCards.forEach(c => {
        cardStats[c.id].wins += 1;
      });
    }
  }

  console.log(`【100 局仿真结果概述】`);
  console.log(`- 游历总场次: ${TOTAL_RUNS} 局`);
  console.log(`- 成功通关胜场: ${totalVictories} 局 (通关率 ${(totalVictories / TOTAL_RUNS * 100).toFixed(1)}%)\n`);

  console.log(`【异兽数据统计榜 (选取率 / 出场率 / 胜率)】`);
  console.log(`-------------------------------------------------------------------------`);
  console.log(`异兽名称\t基准星级\t选取率(Pick)\t出场率(Play)\t带卡胜率(Win)`);
  console.log(`-------------------------------------------------------------------------`);

  const sortedResult = ALL_CARDS.map(c => {
    const st = cardStats[c.id];
    const pickRate = (st.picks / TOTAL_RUNS * 100).toFixed(1);
    const playRate = (st.plays / TOTAL_RUNS * 100).toFixed(1);
    const winRate = st.totalGames > 0 ? (st.wins / st.totalGames * 100).toFixed(1) : '0.0';
    return {
      name: c.name,
      baseValue: c.baseValue,
      tribute: c.tribute || 0,
      pickRate: parseFloat(pickRate),
      playRate: parseFloat(playRate),
      winRate: parseFloat(winRate),
      wins: st.wins,
      totalGames: st.totalGames
    };
  }).sort((a, b) => b.winRate - a.winRate || b.pickRate - a.pickRate);

  sortedResult.forEach(item => {
    const tribStr = item.tribute > 0 ? `(祭${item.tribute})` : '';
    console.log(`${item.name}${tribStr.padEnd(8)}\t★${item.baseValue}\t${item.pickRate}%\t\t${item.playRate}%\t\t${item.winRate}% (${item.wins}/${item.totalGames}胜)`);
  });

  console.log(`-------------------------------------------------------------------------\n`);
}

run100RunsSimulation();

