/**
 * 卡牌对象
 */

// 卡牌类型颜色
const CARD_COLORS = {
  drug: 0x4888ff,   // 药物牌 - 蓝色
  skill: 0xaa44ff,  // 技能牌 - 紫色
  magic: 0xff8844   // 巫术牌 - 橙色
};

// 卡牌类型中文名
const CARD_TYPE_NAMES = {
  drug: '药物',
  skill: '技能',
  magic: '巫术'
};

export class Card {
  constructor(scene, data, index = 0) {
    this.scene = scene;
    this.data = data;
    this.index = index;
    this.selected = false;
    this.playable = true;

    this.container = null;
    this.bg = null;
    this.nameText = null;
    this.typeText = null;
    this.costText = null;
    this.descText = null;

    this.create();
  }

  create() {
    const { scene, data } = this;
    const width = 120;
    const height = 160;

    // 创建容器
    this.container = scene.add.container(0, 0);
    this.container.setSize(width, height);

    // 卡牌背景
    this.bg = scene.add.rectangle(0, 0, width, height, 0xffffff);
    this.bg.setStrokeStyle(2, CARD_COLORS[data.type] || 0x666666);
    this.container.add(this.bg);

    // 类型标签
    this.typeText = scene.add.text(-width/2 + 8, -height/2 + 8,
      CARD_TYPE_NAMES[data.type] || '未知', {
      fontSize: '10px',
      color: '#666666'
    });
    this.container.add(this.typeText);

    // 真气消耗（右上角）
    this.costText = scene.add.text(width/2 - 8, -height/2 + 12,
      `${data.qiCost}`, {
      fontSize: '16px',
      fontStyle: 'bold',
      color: '#c41e3a'
    });
    this.costText.setOrigin(1, 0);
    this.container.add(this.costText);

    // 卡牌名称
    this.nameText = scene.add.text(0, -20, data.name, {
      fontSize: '20px',
      fontStyle: 'bold',
      color: '#1a1a1a'
    });
    this.nameText.setOrigin(0.5, 0.5);
    this.container.add(this.nameText);

    // 效果描述
    this.descText = scene.add.text(0, 40, data.description, {
      fontSize: '11px',
      color: '#4a4a4a',
      wordWrap: { width: width - 16 },
      align: 'center'
    });
    this.descText.setOrigin(0.5, 0);
    this.container.add(this.descText);

    // 交互
    this.bg.setInteractive({ useHandCursor: true });

    this.bg.on('pointerover', () => this.onHover());
    this.bg.on('pointerout', () => this.onOut());
    this.bg.on('pointerdown', () => this.onClick());
  }

  onHover() {
    if (!this.playable) return;
    if (this.selected) return;
    this.bg.setStrokeStyle(3, CARD_COLORS[this.data.type] || 0x666666);
  }

  onOut() {
    if (this.selected) return;
    this.bg.setStrokeStyle(2, CARD_COLORS[this.data.type] || 0x666666);
  }

  onClick() {
    if (!this.playable) return;
    if (this.scene.onCardClick) {
      this.scene.onCardClick(this);
    }
  }

  select() {
    this.selected = true;
    this.bg.setStrokeStyle(3, 0xc41e3a);
    // 记住原始Y位置，然后上移
    if (this.originalY === undefined) {
      this.originalY = this.container.y;
    }
    this.scene.tweens.add({
      targets: this.container,
      y: this.originalY - 20,
      duration: 150,
      ease: 'easeOut'
    });
  }

  deselect() {
    this.selected = false;
    this.bg.setStrokeStyle(2, CARD_COLORS[this.data.type] || 0x666666);
    // 恢复原始位置
    if (this.originalY !== undefined) {
      this.scene.tweens.add({
        targets: this.container,
        y: this.originalY,
        duration: 150,
        ease: 'easeOut'
      });
    }
  }

  setPlayable(playable) {
    this.playable = playable;
    if (playable) {
      this.container.setAlpha(1);
    } else {
      this.container.setAlpha(0.5);
    }
  }

  setPosition(x, y) {
    this.container.setPosition(x, y);
  }

  destroy() {
    this.container.destroy();
  }

  /**
   * 获取治疗效果值
   */
  getHealValue() {
    let heal = 0;
    for (const effect of this.data.effects) {
      if (effect.type === 'heal') {
        heal += effect.value;
      }
    }
    return heal;
  }
}