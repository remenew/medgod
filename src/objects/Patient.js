/**
 * 病人对象
 */

export class Patient {
  constructor(scene, config) {
    this.scene = scene;
    this.name = config.name || '病人';
    this.health = config.health || 100;
    this.targetHealth = config.targetHealth || 200;
    this.maxHealth = 200;

    this.container = null;
    this.nameText = null;
    this.healthBar = null;
    this.healthText = null;
    this.statusText = null;

    this.create();
  }

  create() {
    const { scene } = this;
    const centerX = 480;
    const centerY = 280;

    // 创建容器
    this.container = scene.add.container(centerX, centerY);

    // 病人背景（虚线框）
    const bgWidth = 200;
    const bgHeight = 150;
    const bg = scene.add.rectangle(0, 0, bgWidth, bgHeight, 0xf9fff9);
    bg.setStrokeStyle(2, 0x2d5a27);
    this.container.add(bg);

    // 病人名称
    this.nameText = scene.add.text(0, -50, this.name, {
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#1a1a1a'
    });
    this.nameText.setOrigin(0.5);
    this.container.add(this.nameText);

    // 健康条背景
    const barWidth = 160;
    const barHeight = 20;
    const barX = -barWidth / 2;
    const barY = -10;

    const healthBarBg = scene.add.rectangle(barX, barY, barWidth, barHeight, 0xeeeeee);
    healthBarBg.setOrigin(0);
    healthBarBg.setStrokeStyle(1, 0x333333);
    this.container.add(healthBarBg);

    // 健康条填充
    this.healthBar = scene.add.rectangle(barX + 2, barY + 2, 0, barHeight - 4, 0x2d5a27);
    this.healthBar.setOrigin(0);
    this.container.add(this.healthBar);

    // 健康值文字
    this.healthText = scene.add.text(barX + barWidth / 2, barY + barHeight / 2,
      `${this.health}/${this.targetHealth}`, {
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#ffffff'
    });
    this.healthText.setOrigin(0.5);
    this.container.add(this.healthText);

    // 状态文字
    this.statusText = scene.add.text(0, 40, `目标: ${this.targetHealth}`, {
      fontSize: '12px',
      color: '#4a4a4a'
    });
    this.statusText.setOrigin(0.5);
    this.container.add(this.statusText);

    this.updateHealthBar();
  }

  /**
   * 更新健康值
   * @param {number} amount 变化量（正数为治疗，负数为伤害）
   * @returns {object} { health, isVictory, isDefeat }
   */
  modifyHealth(amount) {
    const oldHealth = this.health;
    this.health = Math.max(0, Math.min(this.maxHealth, this.health + amount));

    this.updateHealthBar();

    // 判断胜负
    const isVictory = this.health >= this.targetHealth;
    const isDefeat = this.health <= 0;

    return {
      health: this.health,
      delta: this.health - oldHealth,
      isVictory,
      isDefeat
    };
  }

  updateHealthBar() {
    const barWidth = 160;
    const healthPercent = this.health / this.maxHealth;
    const fillWidth = Math.max(0, (barWidth - 4) * healthPercent);

    // 动画更新健康条
    this.scene.tweens.add({
      targets: this.healthBar,
      width: fillWidth,
      duration: 300,
      ease: 'easeOut'
    });

    // 更新文字
    this.healthText.setText(`${this.health}/${this.targetHealth}`);

    // 根据健康值改变颜色
    let color = 0x2d5a27; // 绿色
    if (this.health < 50) {
      color = 0xc41e3a; // 红色
    } else if (this.health < 100) {
      color = 0xff8844; // 橙色
    }
    this.healthBar.setFillStyle(color);
  }

  /**
   * 显示健康变化动画
   */
  showHealthChange(delta) {
    const text = this.scene.add.text(0, 0,
      delta > 0 ? `+${delta}` : `${delta}`, {
      fontSize: '24px',
      fontStyle: 'bold',
      color: delta > 0 ? '#2d5a27' : '#c41e3a'
    });
    text.setOrigin(0.5);

    // 添加到容器
    this.container.add(text);

    // 飘字动画
    this.scene.tweens.add({
      targets: text,
      y: -30,
      alpha: 0,
      duration: 800,
      ease: 'easeOut',
      onComplete: () => text.destroy()
    });
  }

  destroy() {
    this.container.destroy();
  }
}