/**
 * 战斗场景
 * 主游戏场景，实现完整回合流程
 */

import { Card } from '../objects/Card.js';
import { Patient } from '../objects/Patient.js';
import { Disease } from '../objects/Disease.js';
import { DeckSystem } from '../systems/DeckSystem.js';
import { ComboSystem } from '../systems/ComboSystem.js';
import { BattleSystem, BattleState } from '../systems/BattleSystem.js';
import { SeededRandom, saveGame, clearSavedGame } from '../utils/helpers.js';

export class BattleScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BattleScene' });
  }

  init(data) {
    this.levelData = data.level;
    this.isNewGame = data.isNew !== false;
    this.savedState = data.savedState || null;
    this.battleSystem = null;
    this.deckSystem = null;
    this.comboSystem = null;
    this.rng = null;
    this.patient = null;
    this.disease = null;
    this.handCards = [];
    this.qiText = null;
    this.turnText = null;
    this.deckText = null;
    this.endTurnBtn = null;
    this.selectedCard = null;
    this.cardsData = null;
    this.combosData = null;
  }

  create() {
    // 获取游戏数据
    this.cardsData = this.registry.get('cardsData');
    this.combosData = this.registry.get('combosData');

    // 初始化RNG
    this.rng = new SeededRandom(Date.now());

    // 初始化系统
    this.battleSystem = new BattleSystem(this);
    this.deckSystem = new DeckSystem(this.levelData, this.rng);
    this.comboSystem = new ComboSystem(this.combosData, this.cardsData);

    // 创建UI
    this.createBackground();
    this.createPatient();
    this.createDisease();
    this.createPlayerInfo();
    this.createDeckInfo();
    this.createEndTurnButton();

    // 事件监听
    this.events.on('battle:victory', (data) => this.onVictory(data));
    this.events.on('battle:defeat', (data) => this.onDefeat(data));

    // 键盘控制
    this.setupKeyboardControls();

    // 开始第一回合
    this.time.delayedCall(500, () => {
      this.startNewTurn();
    });
  }

  createBackground() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    this.add.rectangle(width / 2, height / 2, width, height, 0xf5f1e8);
  }

  createPatient() {
    this.patient = new Patient(this, {
      name: this.levelData.patientName,
      health: this.levelData.patientHealth,
      targetHealth: this.levelData.targetHealth
    });
  }

  createDisease() {
    const diseasesData = this.registry.get('diseasesData');
    const diseaseData = diseasesData.diseases.find(d => d.id === this.levelData.diseaseId);
    this.disease = new Disease(this, diseaseData, this.rng);
  }

  createPlayerInfo() {
    const container = this.add.container(100, 100);

    const title = this.add.text(0, 0, '神医信息', {
      fontSize: '14px',
      color: '#666666'
    });
    container.add(title);

    this.qiText = this.add.text(0, 30, '真气: 3/3', {
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#1a1a1a'
    });
    container.add(this.qiText);

    this.turnText = this.add.text(0, 60, '回合: 1', {
      fontSize: '14px',
      color: '#4a4a4a'
    });
    container.add(this.turnText);
  }

  createDeckInfo() {
    const container = this.add.container(860, 100);

    const title = this.add.text(0, 0, '牌库', {
      fontSize: '14px',
      color: '#666666'
    });
    container.add(title);

    const status = this.deckSystem.getStatus();
    this.deckText = this.add.text(0, 30, `抽牌堆: ${status.drawPile}`, {
      fontSize: '14px',
      color: '#4a4a4a'
    });
    container.add(this.deckText);

    this.discardText = this.add.text(0, 55, `弃牌堆: ${status.discardPile}`, {
      fontSize: '14px',
      color: '#4a4a4a'
    });
    container.add(this.discardText);
  }

  createEndTurnButton() {
    this.endTurnBtn = this.add.container(480, 580);

    const bg = this.add.rectangle(0, 0, 120, 40, 0xffffff);
    bg.setStrokeStyle(2, 0x1a1a1a);
    this.endTurnBtn.add(bg);

    const label = this.add.text(0, 0, '结束回合', {
      fontSize: '16px',
      color: '#1a1a1a'
    });
    label.setOrigin(0.5);
    this.endTurnBtn.add(label);

    bg.setInteractive({ useHandCursor: true });

    bg.on('pointerover', () => bg.setFillStyle(0xf0f0f0));
    bg.on('pointerout', () => bg.setFillStyle(0xffffff));
    bg.on('pointerdown', () => this.onEndTurnClick());

    this.endTurnBtn.setDepth(10);
  }

  setupKeyboardControls() {
    // 数字键选中卡牌
    const keyMap = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'];
    for (let i = 0; i < 5; i++) {
      this.input.keyboard.on(`keydown-${keyMap[i]}`, () => {
        if (this.handCards[i]) {
          if (this.selectedCard === this.handCards[i]) {
            this.playSelectedCard();
          } else {
            this.selectCard(this.handCards[i]);
          }
        }
      });
    }

    this.input.keyboard.on('keydown-ENTER', () => this.playSelectedCard());
    this.input.keyboard.on('keydown-E', () => this.onEndTurnClick());
    this.input.keyboard.on('keydown-ESC', () => this.deselectCard());
  }

  startNewTurn() {
    const turnData = this.battleSystem.startTurn();
    this.turnText.setText(`回合: ${turnData.turn}`);
    this.updateQiDisplay();
    this.time.delayedCall(300, () => this.drawCards());
  }

  drawCards() {
    const cardIds = this.deckSystem.drawCards(5);

    for (const card of this.handCards) {
      card.destroy();
    }
    this.handCards = [];

    const startX = 200;
    const cardWidth = 130;
    const y = 520;

    for (let i = 0; i < cardIds.length; i++) {
      const cardData = this.cardsData.cards.find(c => c.id === cardIds[i]);
      if (cardData) {
        const card = new Card(this, cardData, i);
        card.setPosition(startX + i * cardWidth, y);
        this.handCards.push(card);
      }
    }

    this.battleSystem.enterPlayPhase();
    this.updateCardPlayability();
  }

  onCardClick(card) {
    if (this.battleSystem.getState() !== BattleState.PLAY) return;

    // 如果点击的是已选中的卡牌，打出它
    if (this.selectedCard === card) {
      this.playSelectedCard();
      return;
    }

    // 否则选中/切换选中
    if (this.selectedCard) {
      this.selectedCard.deselect();
    }

    this.selectCard(card);
  }

  selectCard(card) {
    card.select();
    this.selectedCard = card;
  }

  deselectCard() {
    if (this.selectedCard) {
      this.selectedCard.deselect();
      this.selectedCard = null;
    }
  }

  playSelectedCard() {
    if (!this.selectedCard) return;

    const card = this.selectedCard;
    const cardData = card.data;

    // 检查真气是否足够
    if (!this.battleSystem.canPlayCard(cardData)) {
      this.showMessage('真气不足！');
      this.deselectCard();  // 取消选中
      return;
    }

    // 打出卡牌
    this.battleSystem.playCard(cardData);

    // 记录到组合技系统
    this.comboSystem.recordPlay(cardData.id);

    // 从手牌移除
    const index = this.handCards.indexOf(card);
    if (index > -1) {
      this.handCards.splice(index, 1);
    }

    // 打出动画
    this.tweens.add({
      targets: card.container,
      y: 280,
      alpha: 0,
      duration: 300,
      onComplete: () => {
        card.destroy();
        this.rearrangeHand();
      }
    });

    // 应用卡牌效果
    this.applyCardEffect(cardData);

    // 更新UI
    this.updateQiDisplay();
    this.updateDeckDisplay();
    this.updateCardPlayability();

    this.selectedCard = null;
  }

  applyCardEffect(cardData) {
    let totalHeal = 0;

    for (const effect of cardData.effects) {
      if (effect.type === 'heal') {
        totalHeal += effect.value;
      }
    }

    const combos = this.comboSystem.checkCombos();
    for (const combo of combos) {
      totalHeal = this.comboSystem.applyComboEffect(combo, totalHeal);
      this.showComboNotification(combo);
    }

    if (totalHeal > 0) {
      const result = this.patient.modifyHealth(totalHeal);
      this.patient.showHealthChange(result.delta);

      if (result.isVictory || result.isDefeat) {
        this.battleSystem.checkBattleStatus(this.patient);
      }
    }
  }

  checkCombos() {
    const combos = this.comboSystem.checkCombos();
    for (const combo of combos) {
      this.showComboNotification(combo);
    }
  }

  showComboNotification(combo) {
    const notification = this.add.text(480, 200, `组合技：${combo.name}`, {
      fontSize: '24px',
      fontStyle: 'bold',
      color: '#c41e3a'
    });
    notification.setOrigin(0.5);

    this.tweens.add({
      targets: notification,
      y: 150,
      alpha: 0,
      duration: 1500,
      ease: 'easeOut',
      onComplete: () => notification.destroy()
    });
  }

  rearrangeHand() {
    const startX = 200;
    const cardWidth = 130;

    for (let i = 0; i < this.handCards.length; i++) {
      this.tweens.add({
        targets: this.handCards[i].container,
        x: startX + i * cardWidth,
        duration: 200
      });
    }
  }

  updateQiDisplay() {
    const qi = this.battleSystem.getQi();
    const maxQi = this.battleSystem.getMaxQi();
    this.qiText.setText(`真气: ${qi}/${maxQi}`);
  }

  updateDeckDisplay() {
    const status = this.deckSystem.getStatus();
    this.deckText.setText(`抽牌堆: ${status.drawPile}`);
    this.discardText.setText(`弃牌堆: ${status.discardPile}`);
  }

  updateCardPlayability() {
    const qi = this.battleSystem.getQi();
    for (const card of this.handCards) {
      card.setPlayable(card.data.qiCost <= qi);
    }
  }

  onEndTurnClick() {
    console.log('onEndTurnClick, state:', this.battleSystem.getState());
    if (this.battleSystem.getState() !== BattleState.PLAY) return;

    this.deselectCard();
    this.battleSystem.endPlayPhase();
    this.executeDiseaseTurn();
  }

  async executeDiseaseTurn() {
    const attack = this.battleSystem.diseaseAction(this.disease);

    await this.delay(500);

    if (attack.damage > 0) {
      const result = this.patient.modifyHealth(-attack.damage);
      this.patient.showHealthChange(-attack.damage);

      const status = this.battleSystem.checkBattleStatus(this.patient);
      if (status.isVictory || status.isDefeat) {
        return;
      }
    }

    this.battleSystem.endTurn(this.deckSystem, this.comboSystem);
    this.saveGameState();

    await this.delay(500);
    this.startNewTurn();
  }

  saveGameState() {
    saveGame({
      levelId: this.levelData.id,
      patient: { health: this.patient.health },
      turn: this.battleSystem.turn
    });
  }

  onVictory(data) {
    clearSavedGame();
    this.showResultScreen(true, data.turn);
  }

  onDefeat(data) {
    clearSavedGame();
    this.showResultScreen(false, data.turn);
  }

  showResultScreen(isVictory, turn) {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.7);

    const resultText = isVictory ? '治愈成功！' : '治疗失败...';
    const color = isVictory ? '#2d5a27' : '#c41e3a';

    const title = this.add.text(width / 2, height / 2 - 50, resultText, {
      fontSize: '48px',
      fontStyle: 'bold',
      color
    });
    title.setOrigin(0.5);

    const stats = this.add.text(width / 2, height / 2 + 20, `用时: ${turn} 回合`, {
      fontSize: '18px',
      color: '#ffffff'
    });
    stats.setOrigin(0.5);

    const btnY = height / 2 + 80;
    const btn = this.add.rectangle(width / 2, btnY, 120, 40, 0xffffff);
    btn.setStrokeStyle(2, 0x1a1a1a);
    btn.setInteractive({ useHandCursor: true });

    const btnLabel = this.add.text(width / 2, btnY, '返回菜单', {
      fontSize: '16px',
      color: '#1a1a1a'
    });
    btnLabel.setOrigin(0.5);

    btn.on('pointerdown', () => this.scene.start('MenuScene'));
  }

  showMessage(text) {
    const msg = this.add.text(480, 400, text, {
      fontSize: '18px',
      color: '#c41e3a'
    });
    msg.setOrigin(0.5);

    this.tweens.add({
      targets: msg,
      alpha: 0,
      y: 380,
      duration: 1000,
      onComplete: () => msg.destroy()
    });
  }

  delay(ms) {
    return new Promise(resolve => this.time.delayedCall(ms, resolve));
  }

  update(time, delta) {
    // 每帧更新
  }
}