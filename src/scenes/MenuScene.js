/**
 * 主菜单场景
 */

import { isFirstTime, markPlayed, getSavedGame, clearSavedGame } from '../utils/helpers.js';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // 背景
    this.add.rectangle(width / 2, height / 2, width, height, 0xf5f1e8);

    // 标题
    const title = this.add.text(width / 2, height / 3, '江湖神医', {
      fontSize: '48px',
      fontStyle: 'bold',
      color: '#1a1a1a'
    });
    title.setOrigin(0.5);

    // 副标题
    const subtitle = this.add.text(width / 2, height / 3 + 50, '中医卡牌游戏', {
      fontSize: '18px',
      color: '#4a4a4a'
    });
    subtitle.setOrigin(0.5);

    // 开始游戏按钮
    const startBtn = this.createButton(width / 2, height / 2 + 30, '开始游戏', () => {
      this.startGame();
    });

    // 检查是否有保存的游戏
    const savedGame = this.registry.get('savedGame');
    if (savedGame) {
      const continueBtn = this.createButton(width / 2, height / 2 + 90, '继续游戏', () => {
        this.continueGame(savedGame);
      });
    }

    // 帮助按钮
    this.createButton(width / 2, height / 2 + 150, '帮助', () => {
      this.showHelp();
    });

    // 检查是否首次游玩
    if (isFirstTime()) {
      this.showTutorialHint();
    }

    // 键盘快捷键
    this.input.keyboard.on('keydown-SPACE', () => {
      this.startGame();
    });
  }

  createButton(x, y, text, callback) {
    const button = this.add.container(x, y);

    const bg = this.add.rectangle(0, 0, 160, 40, 0xffffff);
    bg.setStrokeStyle(2, 0x1a1a1a);
    button.add(bg);

    const label = this.add.text(0, 0, text, {
      fontSize: '16px',
      color: '#1a1a1a'
    });
    label.setOrigin(0.5);
    button.add(label);

    bg.setInteractive({ useHandCursor: true });

    bg.on('pointerover', () => {
      bg.setFillStyle(0xf0f0f0);
    });

    bg.on('pointerout', () => {
      bg.setFillStyle(0xffffff);
    });

    bg.on('pointerdown', callback);

    return button;
  }

  startGame() {
    // 标记已游玩
    markPlayed();

    // 获取第一关配置
    const levelsData = this.registry.get('levelsData');
    const level = levelsData.levels[0];

    // 清除旧的保存
    clearSavedGame();

    // 开始游戏
    this.scene.start('BattleScene', { level, isNew: true });
  }

  continueGame(savedGame) {
    const levelsData = this.registry.get('levelsData');
    // 找到对应关卡
    const level = levelsData.levels.find(l => l.id === savedGame.levelId) || levelsData.levels[0];

    this.scene.start('BattleScene', {
      level,
      isNew: false,
      savedState: savedGame
    });
  }

  showHelp() {
    // 创建帮助弹窗
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.7);
    overlay.setInteractive();

    const helpBox = this.add.rectangle(width / 2, height / 2, 400, 350, 0xf5f1e8);
    helpBox.setStrokeStyle(2, 0x1a1a1a);

    const helpTitle = this.add.text(width / 2, height / 2 - 140, '游戏说明', {
      fontSize: '20px',
      fontStyle: 'bold',
      color: '#1a1a1a'
    });
    helpTitle.setOrigin(0.5);

    const helpText = this.add.text(width / 2, height / 2 - 20,
      '目标：将病人健康值提升到目标值\n\n' +
      '操作：\n' +
      '• 点击卡牌选中，再次点击病人打出\n' +
      '• 每张卡牌消耗真气，真气每回合恢复\n' +
      '• 点击"结束回合"让病症行动\n' +
      '• 某些卡牌组合会触发隐藏效果\n\n' +
      '快捷键：\n' +
      '• 1-5：选中对应手牌\n' +
      '• E：结束回合\n' +
      '• ESC：取消选中', {
      fontSize: '12px',
      color: '#4a4a4a',
      align: 'left'
    });
    helpText.setOrigin(0.5);

    const closeBtn = this.createButton(width / 2, height / 2 + 130, '关闭', () => {
      overlay.destroy();
      helpBox.destroy();
      helpTitle.destroy();
      helpText.destroy();
      closeBtn.destroy();
    });
  }

  showTutorialHint() {
    const width = this.cameras.main.width;

    const hint = this.add.text(width / 2, 550, '首次游玩将进入引导模式', {
      fontSize: '12px',
      color: '#4a4a4a'
    });
    hint.setOrigin(0.5);

    // 闪烁动画
    this.tweens.add({
      targets: hint,
      alpha: 0.5,
      duration: 1000,
      yoyo: true,
      repeat: -1
    });
  }
}