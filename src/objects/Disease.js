/**
 * 病症对象
 */

export class Disease {
  constructor(scene, data, rng) {
    this.scene = scene;
    this.data = data;
    this.rng = rng;
    this.name = data.name;
    this.mainSymptom = data.mainSymptom || data.description || '';
    this.probability = data.probability || 'common';
    this.difficulty = data.difficulty || 'normal';
    this.attackDeck = data.attackDeck ? [...data.attackDeck] : [];
    this.currentIntent = null;
    this.currentAttackIndex = 0;

    this.container = null;
    this.nameText = null;
    this.symptomText = null;
    this.intentText = null;
    this.difficultyText = null;
    this.bg = null;

    this.create();
    this.drawNextIntent();
  }

  create() {
    const { scene, data } = this;

    // 创建容器（右上角）
    this.container = scene.add.container(780, 100);

    // 病症背景
    const bgColor = this.getDifficultyColor();
    this.bg = scene.add.rectangle(0, 0, 160, 130, bgColor);
    this.bg.setStrokeStyle(2, 0xc41e3a);
    this.container.add(this.bg);

    // 难度标签
    const difficultyNames = {
      easy: '容易',
      normal: '一般',
      hard: '较难',
      veryHard: '极难',
      terminal: '绝症'
    };
    this.difficultyText = scene.add.text(-70, -55, difficultyNames[this.difficulty] || '一般', {
      fontSize: '10px',
      color: '#c41e3a',
      fontStyle: 'bold'
    });
    this.container.add(this.difficultyText);

    // 病症名称
    this.nameText = scene.add.text(0, -30, data.name, {
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#c41e3a'
    });
    this.nameText.setOrigin(0.5);
    this.container.add(this.nameText);

    // 主症显示
    this.symptomText = scene.add.text(0, 0, this.mainSymptom, {
      fontSize: '10px',
      color: '#4a4a4a',
      wordWrap: { width: 140 },
      align: 'center'
    });
    this.symptomText.setOrigin(0.5);
    this.container.add(this.symptomText);

    // 意图显示
    this.intentText = scene.add.text(0, 45, '', {
      fontSize: '12px',
      color: '#1a1a1a',
      fontStyle: 'bold'
    });
    this.intentText.setOrigin(0.5);
    this.container.add(this.intentText);
  }

  getDifficultyColor() {
    const colors = {
      easy: 0xe8f5e9,
      normal: 0xfff9c4,
      hard: 0xffe0b2,
      veryHard: 0xffccbc,
      terminal: 0xfce4ec
    };
    return colors[this.difficulty] || 0xfff9f9;
  }

  /**
   * 抽取下一个攻击意图
   */
  drawNextIntent() {
    if (this.attackDeck.length === 0) {
      this.currentIntent = null;
      this.intentText.setText('喘息中...');
      return null;
    }

    // 使用 RNG 洗牌
    if (this.currentAttackIndex >= this.attackDeck.length) {
      this.attackDeck = this.rng.shuffle(this.attackDeck);
      this.currentAttackIndex = 0;
    }

    this.currentIntent = this.attackDeck[this.currentAttackIndex];
    this.currentAttackIndex++;

    // 更新意图显示
    this.intentText.setText(`意图: -${this.currentIntent.damage}`);

    return this.currentIntent;
  }

  /**
   * 执行攻击
   * @returns {object} 攻击数据
   */
  attack() {
    const attack = this.currentIntent;
    if (!attack) {
      return { name: '喘息', damage: 0 };
    }

    // 攻击动画
    this.scene.tweens.add({
      targets: this.container,
      x: this.container.x - 30,
      duration: 150,
      yoyo: true,
      ease: 'easeOut'
    });

    // 抽取下一个意图
    this.drawNextIntent();

    return attack;
  }

  /**
   * 显示意图预警动画
   */
  showIntentWarning() {
    this.scene.tweens.add({
      targets: this.bg,
      alpha: 0.5,
      duration: 300,
      yoyo: true,
      repeat: 2
    });
  }

  destroy() {
    this.container.destroy();
  }
}