/**
 * 战斗系统
 * 负责回合流程管理、胜负判定
 *
 * 状态机图：
 * ┌───────────────────────────────────────────────────────┐
 * │                                                       │
 * │  ┌─────────┐    ┌─────────┐    ┌─────────┐          │
 * │  │  IDLE   │───▶│  DRAW   │───▶│  PLAY   │          │
 * │  └─────────┘    └─────────┘    └────┬────┘          │
 * │                                      │               │
 * │                                      ▼               │
 * │  ┌─────────┐    ┌─────────┐    ┌─────────┐          │
 * │  │ VICTORY │◀───│  CHECK  │◀───│ DISEASE │          │
 * │  └─────────┘    │ /DEFEAT │    └─────────┘          │
 * │                 └─────────┘                          │
 * └───────────────────────────────────────────────────────┘
 *
 * 回合流程：
 * 1. DRAW: 真气恢复 → 抽5张牌
 * 2. PLAY: 玩家出牌阶段
 * 3. DISEASE: 病症攻击
 * 4. CHECK: 检查胜负 → 回合结束 → 循环或结束
 */

export const BattleState = {
  IDLE: 'idle',
  DRAW: 'draw',
  PLAY: 'play',
  DISEASE: 'disease',
  CHECK: 'check',
  VICTORY: 'victory',
  DEFEAT: 'defeat'
};

export class BattleSystem {
  constructor(scene) {
    this.scene = scene;
    this.state = BattleState.IDLE;
    this.turn = 0;
    this.maxQi = 3;
    this.currentQi = this.maxQi;

    // 玩家数据
    this.playerName = '无名郎中';
    this.reputation = '初出茅庐';
    this.curedCount = 0;
  }

  /**
   * 开始新回合
   */
  startTurn() {
    this.turn++;
    this.state = BattleState.DRAW;

    // 恢复真气
    this.currentQi = this.maxQi;

    // 发射事件
    this.scene.events.emit('battle:turnStart', {
      turn: this.turn,
      qi: this.currentQi
    });

    return {
      turn: this.turn,
      qi: this.currentQi
    };
  }

  /**
   * 进入出牌阶段
   */
  enterPlayPhase() {
    this.state = BattleState.PLAY;
    this.scene.events.emit('battle:playPhase', {});
  }

  /**
   * 尝试打出卡牌
   * @param {object} card 卡牌数据
   * @returns {boolean} 是否成功打出
   */
  playCard(card) {
    // 检查状态
    if (this.state !== BattleState.PLAY) {
      console.warn('Cannot play card: not in play phase');
      return false;
    }

    // 检查真气
    if (this.currentQi < card.qiCost) {
      console.warn('Cannot play card: not enough qi');
      return false;
    }

    // 消耗真气
    this.currentQi -= card.qiCost;

    // 发射事件
    this.scene.events.emit('battle:cardPlayed', {
      card,
      qi: this.currentQi
    });

    return true;
  }

  /**
   * 结束出牌阶段
   */
  endPlayPhase() {
    this.state = BattleState.DISEASE;
    this.scene.events.emit('battle:endPlayPhase', {});
  }

  /**
   * 病症行动
   */
  diseaseAction(disease) {
    const attack = disease.attack();
    this.scene.events.emit('battle:diseaseAttack', attack);
    return attack;
  }

  /**
   * 检查胜负
   */
  checkBattleStatus(patient) {
    if (patient.health >= patient.targetHealth) {
      this.state = BattleState.VICTORY;
      this.curedCount++;
      this.scene.events.emit('battle:victory', {
        turn: this.turn
      });
      return { isVictory: true, isDefeat: false };
    }

    if (patient.health <= 0) {
      this.state = BattleState.DEFEAT;
      this.scene.events.emit('battle:defeat', {
        turn: this.turn
      });
      return { isVictory: false, isDefeat: true };
    }

    // 继续下一回合，保持当前状态
    return { isVictory: false, isDefeat: false };
  }

  /**
   * 回合结束
   */
  endTurn(deckSystem, comboSystem) {
    // 弃掉所有手牌
    deckSystem.discardHand();

    // 重置组合技系统
    comboSystem.reset();

    this.scene.events.emit('battle:turnEnd', {
      turn: this.turn
    });
  }

  /**
   * 获取当前真气
   */
  getQi() {
    return this.currentQi;
  }

  /**
   * 获取最大真气
   */
  getMaxQi() {
    return this.maxQi;
  }

  /**
   * 检查卡牌是否可打出
   */
  canPlayCard(card) {
    return this.state === BattleState.PLAY && this.currentQi >= card.qiCost;
  }

  /**
   * 获取当前状态
   */
  getState() {
    return this.state;
  }

  /**
   * 获取玩家信息
   */
  getPlayerInfo() {
    return {
      name: this.playerName,
      reputation: this.reputation,
      qi: this.currentQi,
      maxQi: this.maxQi,
      curedCount: this.curedCount,
      turn: this.turn
    };
  }
}