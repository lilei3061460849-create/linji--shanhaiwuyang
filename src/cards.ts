import { Card } from './types';

export const ALL_CARDS: Card[] = [
  { id: 'basic1', instanceId: '', name: '魂兽一', baseValue: 1, currentValue: 1, description: '普通魂兽', isBasic: true },
  { id: 'basic2', instanceId: '', name: '魂兽二', baseValue: 2, currentValue: 2, description: '普通魂兽', isBasic: true },
  { id: 'basic3', instanceId: '', name: '魂兽三', baseValue: 3, currentValue: 3, description: '普通魂兽', isBasic: true },
  { id: 'basic4', instanceId: '', name: '魂兽四', baseValue: 4, currentValue: 4, description: '普通魂兽', isBasic: true },
  { id: 'changyou', instanceId: '', name: '长右', baseValue: 1, currentValue: 1, description: '星级等同于敌方异兽的当前星级' },
  { id: 'yu', instanceId: '', name: '蜮', baseValue: 1, currentValue: 1, description: '若敌方＞5星，则其死亡，蜮回手' },
  { id: 'zhen', instanceId: '', name: '鸩', baseValue: 1, currentValue: 1, description: '死亡时，对手弃一张最小星级异兽' },
  { id: 'jingwei', instanceId: '', name: '精卫', baseValue: 2, currentValue: 2, description: '死亡时，使一张已死亡的最大星级异兽回手' },
  { id: 'xiangliu', instanceId: '', name: '相柳', baseValue: 1, currentValue: 1, description: '本牌星级小于9时，死亡时回手，本牌星级+2' },
  { id: 'henggongyu', instanceId: '', name: '横公鱼', baseValue: 2, currentValue: 2, description: '死亡时，若敌方＞5星，则回手并偷取敌方1生命' },
  { id: 'chenghuang', instanceId: '', name: '乘黄', baseValue: 2, currentValue: 2, description: '死亡时，指定对方一只手牌异兽，下回合对方不能打出该异兽' },
  { id: 'bian', instanceId: '', name: '狴犴', baseValue: 2, currentValue: 2, description: '展示前，本牌的星级+1' },
  { id: 'bibi', instanceId: '', name: '獙獙', baseValue: 2, currentValue: 2, description: '打出时，选择一只已知异兽（手牌或打出的异兽），使其恢复为初始星级' },
  { id: 'zhujian', instanceId: '', name: '诸犍', baseValue: 3, currentValue: 3, description: '回手时，从敌方手牌中发现至多3只异兽，自选1只使其星级-2' },
  { id: 'boyi', instanceId: '', name: '猼訑', baseValue: 3, currentValue: 3, description: '死亡时，本回合拥有者不失去生命值' },
  { id: 'taotie', instanceId: '', name: '饕餮', baseValue: 3, currentValue: 3, description: '死亡时，将敌方异兽移出游戏' },
  { id: 'fenghuang', instanceId: '', name: '凤凰', baseValue: 3, currentValue: 3, description: '回手/死亡时，拥有者恢复2生命值' },
  { id: 'yongyan', instanceId: '', name: '永焰', baseValue: 3, currentValue: 3, description: '回手时，敌方每回合失去1生命' },
  { id: 'qilin', instanceId: '', name: '麒麟', baseValue: 4, currentValue: 4, tribute: 2, description: '【祭品2】打出时，敌方本回合不能触发任何效果' },
  { id: 'zhuyan', instanceId: '', name: '朱厌', baseValue: 4, currentValue: 4, tribute: 2, description: '【祭品2】打出时，所有人弃一张最大星级牌' },
  { id: 'dijiang', instanceId: '', name: '帝江', baseValue: 4, currentValue: 4, description: '展示前，本牌星级从1-9随机变化' },
  { id: 'fei', instanceId: '', name: '蜚', baseValue: 4, currentValue: 4, description: '死亡时，所有人失去2生命' },
  { id: 'baize', instanceId: '', name: '白泽', baseValue: 5, currentValue: 5, tribute: 3, description: '【祭品3】展示前，您可以猜测对方本回合星级是否高于5。若猜对，本回合+3星级；若猜错，本回合-1星级' },
  { id: 'bifang', instanceId: '', name: '毕方', baseValue: 5, currentValue: 5, tribute: 3, description: '【祭品3】死亡时，所有人手中所有异兽星级-1' },
  { id: 'chiyou', instanceId: '', name: '蚩尤', baseValue: 6, currentValue: 6, tribute: 1, description: '【祭品1】若胜利，直接死亡，敌人额外失去2生命' },
  { id: 'kuafu', instanceId: '', name: '夸父', baseValue: 7, currentValue: 7, tribute: 1, description: '【祭品1】打出后，拥有者失去1生命值' },
  { id: 'biyi', instanceId: '', name: '比翼', baseValue: 8, currentValue: 8, description: '缔结契约时，使你的卡组上限-1' },
  { id: 'jiuweihu', instanceId: '', name: '九尾狐', baseValue: 9, currentValue: 9, tribute: 4, description: '【祭品4】死亡时回手，回手后本牌星级-4' },
  // 阵前异兽 (战斗开始时触发)
  { id: 'dangkang', instanceId: '', name: '当康', baseValue: 1, currentValue: 1, description: '【瑞兽祈丰】战斗开始时及每回合开始，自动获得 1 份祭品供奉', isStartOfBattle: true },
  { id: 'danghu', instanceId: '', name: '当扈', baseValue: 1, currentValue: 1, description: '【战斗开始时】使你的生命上限+3并恢复3生命', isStartOfBattle: true },
  { id: 'lushu', instanceId: '', name: '鹿蜀', baseValue: 1, currentValue: 1, description: '【战斗开始时】使敌方本场所有异兽星级-1(最低1星)', isStartOfBattle: true },
  { id: 'ditai', instanceId: '', name: '帝台', baseValue: 2, currentValue: 2, description: '【战斗开始时】获得 30 灵石', isStartOfBattle: true },
  { id: 'zhuhuai', instanceId: '', name: '诸怀', baseValue: 2, currentValue: 2, description: '【战斗开始时】使你基础星级<=2的异兽战斗星级+1', isStartOfBattle: true },
  { id: 'tiangou', instanceId: '', name: '天狗', baseValue: 2, currentValue: 2, description: '【战斗开始时】封印敌方首回合技能', isStartOfBattle: true },
];

export const ALIEN_BEASTS = ALL_CARDS.filter(c => !c.isBasic);
export const BASIC_BEASTS = ALL_CARDS.filter(c => c.isBasic);
