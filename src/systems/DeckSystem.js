/**
 * 牌库系统
 * 负责抽牌、洗牌、弃牌
 */

import { SeededRandom } from '../utils/helpers.js';

export class DeckSystem {
  constructor(config, seed = Date.now()) {
    this.rng = new SeededRandom(seed);
    this.drawPile = [];
    this.discardPile = [];
    this.hand = [];

    // 初始化牌库
    this.initializeDeck(config.startingDeck || []);
  }

  /**
   * 初始化牌库
   */
  initializeDeck(cardIds) {
    this.drawPile = this.rng.shuffle([...cardIds]);
    this.discardPile = [];
    this.hand = [];
  }

  /**
   * 抽牌
   * @param {number} count 抽牌数量
   * @returns {string[]} 抽到的卡牌ID数组
   */
  drawCards(count) {
    const drawn = [];

    for (let i = 0; i < count; i++) {
      // 牌库为空时，将弃牌堆洗入
      if (this.drawPile.length === 0) {
        if (this.discardPile.length === 0) {
          // 无牌可抽
          break;
        }
        this.shuffleDiscardIntoDraw();
      }

      drawn.push(this.drawPile.pop());
    }

    this.hand.push(...drawn);
    return drawn;
  }

  /**
   * 将弃牌堆洗入抽牌堆
   */
  shuffleDiscardIntoDraw() {
    this.drawPile = this.rng.shuffle([...this.discardPile]);
    this.discardPile = [];
  }

  /**
   * 打出卡牌
   * @param {string} cardId 卡牌ID
   * @returns {boolean} 是否成功打出
   */
  playCard(cardId) {
    const index = this.hand.indexOf(cardId);
    if (index === -1) {
      return false;
    }

    this.hand.splice(index, 1);
    this.discardPile.push(cardId);
    return true;
  }

  /**
   * 弃掉所有手牌
   */
  discardHand() {
    this.discardPile.push(...this.hand);
    this.hand = [];
  }

  /**
   * 获取牌库状态
   */
  getStatus() {
    return {
      drawPile: this.drawPile.length,
      discardPile: this.discardPile.length,
      hand: this.hand.length
    };
  }

  /**
   * 获取手牌中的卡牌ID
   */
  getHandCardIds() {
    return [...this.hand];
  }
}