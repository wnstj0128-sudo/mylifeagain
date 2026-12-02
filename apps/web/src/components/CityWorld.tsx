import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import type { Contract, GameSnapshot, NpcAgentState } from '@second-life/shared';

type District = GameSnapshot['city']['districts'][number];

export interface WorldEvent {
  type: 'position' | 'district' | 'proximity' | 'interaction' | 'system';
  message: string;
  targetId?: string | undefined;
  targetName?: string | undefined;
  districtId?: string | undefined;
  x?: number | undefined;
  y?: number | undefined;
}

export interface CityWorldProps {
  districts: District[];
  npcs: NpcAgentState[];
  playerName: string;
  playerProfession: string;
  activeContract?: Contract | undefined;
  selectedDistrictId: string | undefined;
  onSelectDistrict: (districtId: string) => void;
  onWorldEvent: (event: WorldEvent) => void;
}

interface WorldData {
  districts: District[];
  npcs: NpcAgentState[];
  playerName: string;
  playerProfession: string;
  activeContract?: Contract | undefined;
}

interface DistrictZone {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface NpcActor {
  id: string;
  sprite: Phaser.Physics.Arcade.Sprite;
  nameplate: Phaser.GameObjects.Text;
  profession: Phaser.GameObjects.Text;
  stateLabel: Phaser.GameObjects.Text;
  marker?: Phaser.GameObjects.Container | undefined;
  anchorX: number;
  anchorY: number;
  targetX: number;
  targetY: number;
  idleUntil: number;
  speed: number;
  lastLabelX: number;
  lastLabelY: number;
}

const WORLD_WIDTH = 2_600;
const WORLD_HEIGHT = 1_800;
const INTERACTION_DISTANCE = 118;

const FALLBACK_NAMES: Record<string, string> = {
  residential: '새봄 주거구',
  commerce: '루프 상업가',
  industrial: '메이커 산업단지',
  digital: '네온 디지털밸리',
  civic: '시민 광장',
  education: '배움 언덕',
  frontier: '미래 개척지'
};

const PROFESSION_LABELS: Record<string, string> = {
  architect: '건축가', contractor: '시공업자', carpenter: '목수', electrician: '전기 기술자',
  interior_designer: '인테리어 디자이너', realtor: '부동산 중개인', appraiser: '감정평가사',
  vehicle_designer: '자동차 설계자', vehicle_software_developer: '차량 소프트웨어 개발자',
  vehicle_manufacturer: '자동차 제조업자', car_salesperson: '자동차 판매원', mechanic: '정비사',
  transporter: '운송업자', insurance_planner: '보험 설계사', software_developer: '소프트웨어 개발자',
  ai_engineer: 'AI 엔지니어', data_analyst: '데이터 분석가', security_expert: '보안 전문가',
  farmer: '농부', chef: '요리사', teacher: '교사', accountant: '회계사', marketer: '마케터', journalist: '기자'
};

const ZONES: DistrictZone[] = [
  { id: 'residential', x: 40, y: 40, width: 760, height: 500 },
  { id: 'commerce', x: 870, y: 40, width: 820, height: 500 },
  { id: 'industrial', x: 1_760, y: 40, width: 800, height: 500 },
  { id: 'digital', x: 40, y: 630, width: 760, height: 510 },
  { id: 'civic', x: 870, y: 630, width: 820, height: 510 },
  { id: 'education', x: 1_760, y: 630, width: 800, height: 510 },
  { id: 'frontier', x: 430, y: 1_250, width: 1_720, height: 500 }
];

const SPAWN_POINTS = [
  [790, 575], [1_020, 580], [1_370, 580], [1_760, 580], [2_050, 580],
  [820, 1_180], [1_070, 1_190], [1_490, 1_190], [1_790, 1_180], [2_080, 1_180],
  [840, 1_420], [1_060, 1_510], [1_350, 1_370], [1_650, 1_520], [1_900, 1_390],
  [410, 590], [2_280, 590], [420, 1_170], [2_260, 1_180]
] as const;

const safeColor = (value: string): number => {
  const color = /^#[\da-f]{6}$/i.test(value) ? value.slice(1) : '58d9c2';
  return Number.parseInt(color, 16);
};

const seededValue = (value: string): number =>
  value.split('').reduce((total, character) => (total * 33 + character.charCodeAt(0)) >>> 0, 2_026);

class ReverseCityWorldScene extends Phaser.Scene {
  private worldData: WorldData;
  private player?: Phaser.Physics.Arcade.Sprite;
  private playerNameplate?: Phaser.GameObjects.Text;
  private playerProfession?: Phaser.GameObjects.Text;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private movementKeys?: Record<'up' | 'left' | 'down' | 'right', Phaser.Input.Keyboard.Key>;
  private obstacles?: Phaser.Physics.Arcade.StaticGroup;
  private npcGroup?: Phaser.Physics.Arcade.Group;
  private actors: NpcActor[] = [];
  private selectedDistrictId: string | undefined;
  private currentDistrictId: string | undefined;
  private nearestActor: NpcActor | undefined;
  private lastPositionSentAt = 0;
  private lastPositionX = Number.NaN;
  private lastPositionY = Number.NaN;
  private lastPositionDistrict: string | undefined;
  private lastSpatialCheckAt = 0;
  private architectureLayer: Phaser.GameObjects.Graphics | undefined;
  private districtOutlines = new Map<string, Phaser.GameObjects.Graphics>();

  constructor(data: WorldData, selectedDistrictId?: string) {
    super('reverse-city-world');
    this.worldData = data;
    this.selectedDistrictId = selectedDistrictId;
  }

  create(): void {
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.setBackgroundColor('#06151b');
    this.createTextures();
    this.drawWorld();
    this.createPlayer();
    this.createCitizens();
    this.bindInput();
    this.configureCamera();

    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
    this.game.events.emit('world:event', {
      type: 'system',
      message: '리버스 시티 월드에 접속했습니다. WASD 또는 방향키로 이동하세요.'
    } satisfies WorldEvent);
  }

  update(time: number): void {
    if (!this.player) return;
    this.updatePlayer();
    this.updateCitizens(time);
    this.updateNameplates();
    if (time - this.lastSpatialCheckAt >= 100) {
      this.lastSpatialCheckAt = time;
      this.detectDistrict();
      this.detectInteraction();
    }

    const roundedX = Math.round(this.player.x);
    const roundedY = Math.round(this.player.y);
    const positionChanged = Math.abs(roundedX - this.lastPositionX) >= 2
      || Math.abs(roundedY - this.lastPositionY) >= 2
      || this.currentDistrictId !== this.lastPositionDistrict;
    if (positionChanged && time - this.lastPositionSentAt > 240) {
      this.lastPositionSentAt = time;
      this.lastPositionX = roundedX;
      this.lastPositionY = roundedY;
      this.lastPositionDistrict = this.currentDistrictId;
      this.emitWorldEvent({
        type: 'position',
        message: '',
        x: roundedX,
        y: roundedY,
        districtId: this.currentDistrictId
      });
    }
  }

  syncData(data: WorldData): void {
    this.worldData = data;
    this.playerNameplate?.setText(data.playerName);
    this.playerProfession?.setText(data.playerProfession);
    const questClientId = data.activeContract?.status === 'COMPLETED' ? undefined : data.activeContract?.clientId;
    this.actors.forEach((actor) => {
      const npc = data.npcs.find(({ id }) => id === actor.id);
      if (npc) {
        actor.nameplate.setText(npc.name);
        actor.profession.setText(PROFESSION_LABELS[npc.professionId] ?? npc.professionId.replaceAll('_', ' '));
      }
      if (actor.id === questClientId && !actor.marker) actor.marker = this.createQuestMarker(actor.sprite);
      if (actor.id !== questClientId && actor.marker) {
        actor.marker.destroy(true);
        actor.marker = undefined;
      }
    });
  }

  setSelected(districtId?: string): void {
    this.selectedDistrictId = districtId;
    this.refreshDistrictSelection();
  }

  interact(): void {
    this.handleInteraction();
  }

  private createTextures(): void {
    if (!this.textures.exists('world-player')) {
      const graphics = this.add.graphics();
      graphics.fillStyle(0x09191f).fillCircle(18, 18, 17);
      graphics.lineStyle(3, 0x68efd5, 1).strokeCircle(18, 18, 15);
      graphics.fillStyle(0x68efd5).fillCircle(18, 14, 6);
      graphics.fillStyle(0xe8fffa).fillRoundedRect(10, 20, 16, 12, 5);
      graphics.generateTexture('world-player', 36, 36);
      graphics.destroy();
    }
    if (!this.textures.exists('world-npc')) {
      const graphics = this.add.graphics();
      graphics.fillStyle(0x0b2028).fillCircle(15, 15, 14);
      graphics.lineStyle(2, 0xf2cb7b, 0.9).strokeCircle(15, 15, 12);
      graphics.fillStyle(0xf2cb7b).fillCircle(15, 12, 5);
      graphics.fillStyle(0xc6d5d7).fillRoundedRect(8, 18, 14, 10, 4);
      graphics.generateTexture('world-npc', 30, 30);
      graphics.destroy();
    }
  }

  private drawWorld(): void {
    const ground = this.add.graphics().setDepth(-50);
    ground.fillStyle(0x07181f).fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    ground.lineStyle(1, 0x12313b, 0.35);
    for (let x = 0; x <= WORLD_WIDTH; x += 48) ground.lineBetween(x, 0, x, WORLD_HEIGHT);
    for (let y = 0; y <= WORLD_HEIGHT; y += 48) ground.lineBetween(0, y, WORLD_WIDTH, y);

    const roads = this.add.graphics().setDepth(-40);
    roads.fillStyle(0x0d2933, 1);
    roads.fillRect(0, 545, WORLD_WIDTH, 82);
    roads.fillRect(0, 1_145, WORLD_WIDTH, 86);
    roads.fillRect(800, 0, 68, 1_250);
    roads.fillRect(1_690, 0, 68, 1_250);
    roads.fillRect(370, 1_230, 68, 570);
    roads.fillRect(2_150, 1_230, 68, 570);
    roads.lineStyle(2, 0x61dbc7, 0.18);
    for (let x = 15; x < WORLD_WIDTH; x += 86) {
      roads.lineBetween(x, 586, x + 42, 586);
      roads.lineBetween(x, 1_188, x + 42, 1_188);
    }
    for (let y = 18; y < 1_230; y += 84) {
      roads.lineBetween(834, y, 834, y + 40);
      roads.lineBetween(1_724, y, 1_724, y + 40);
    }

    this.obstacles = this.physics.add.staticGroup();
    this.architectureLayer = this.add.graphics().setDepth(-24);
    this.worldData.districts.slice(0, ZONES.length).forEach((district, index) => {
      const zone = ZONES[index];
      if (!zone) return;
      this.drawDistrict(zone, district, index);
    });
    if (this.architectureLayer) {
      this.architectureLayer.generateTexture('world-architecture', WORLD_WIDTH, WORLD_HEIGHT);
      this.architectureLayer.destroy();
      this.architectureLayer = undefined;
      this.add.image(0, 0, 'world-architecture').setOrigin(0).setDepth(-24);
    }

    const transit = this.add.graphics().setDepth(-20);
    transit.lineStyle(5, 0x68efd5, 0.19);
    transit.beginPath().moveTo(100, 590).lineTo(2_500, 590).lineTo(2_210, 1_188).lineTo(390, 1_188).strokePath();
    for (let x = 180; x < 2_500; x += 320) {
      const station = this.add.circle(x, 590, 9, 0x68efd5, 0.28).setDepth(-18);
      station.setStrokeStyle(2, 0x68efd5, 0.7);
    }
  }

  private drawDistrict(zone: DistrictZone, district: District, index: number): void {
    const color = safeColor(district.color);
    const panel = this.add.graphics().setDepth(-35);
    panel.fillStyle(color, 0.055).fillRoundedRect(zone.x, zone.y, zone.width, zone.height, 24);
    panel.lineStyle(2, color, 0.24).strokeRoundedRect(zone.x, zone.y, zone.width, zone.height, 24);
    this.districtOutlines.set(district.id, panel);

    const name = FALLBACK_NAMES[district.id] ?? district.name;
    this.add.text(zone.x + 28, zone.y + 23, name, {
      fontFamily: 'Pretendard, system-ui, sans-serif', fontSize: '24px', fontStyle: '700', color: '#e7fcf7'
    }).setDepth(-8).setAlpha(0.88);
    this.add.text(zone.x + 30, zone.y + 54, `${district.specialty} · 활력 ${district.footTraffic} · 성장 ${district.prosperity}`, {
      fontFamily: 'Pretendard, system-ui, sans-serif', fontSize: '11px', color: '#6e9298'
    }).setDepth(-8);

    const patterns = [
      { x: 0.07, y: 0.2, w: 0.27, h: 0.23 },
      { x: 0.45, y: 0.17, w: 0.41, h: 0.2 },
      { x: 0.09, y: 0.58, w: 0.33, h: 0.24 },
      { x: 0.57, y: 0.54, w: 0.29, h: 0.28 }
    ];
    patterns.forEach((pattern, buildingIndex) => {
      const x = zone.x + zone.width * pattern.x;
      const y = zone.y + zone.height * pattern.y;
      const width = zone.width * pattern.w;
      const height = zone.height * pattern.h;
      this.createBuilding(x, y, width, height, color, index * 10 + buildingIndex);
    });

    const districtHitArea = this.add.zone(zone.x + zone.width / 2, zone.y + zone.height / 2, zone.width, zone.height).setDepth(-30);
    districtHitArea.setInteractive({ cursor: 'pointer' });
    districtHitArea.on('pointerdown', () => this.game.events.emit('district:selected', district.id));
    this.refreshDistrictSelection();
  }

  private createBuilding(x: number, y: number, width: number, height: number, color: number, seed: number): void {
    const layer = this.architectureLayer;
    if (!layer) return;
    layer.fillStyle(0x02080b, 0.45).fillRoundedRect(x + 12, y + 14, width, height, 8);
    layer.fillStyle(0x102d37, 1).fillRoundedRect(x, y, width, height, 7);
    layer.lineStyle(2, color, 0.48).strokeRoundedRect(x, y, width, height, 7);
    layer.fillStyle(color, 0.2).fillRect(x + 9, y + 6, width - 18, 9);
    layer.fillStyle(color, 0.5).fillRoundedRect(x + width / 2 - 11, y + height - 16, 22, 16, 3);
    const rows = Math.max(1, Math.floor(height / 34));
    const columns = Math.max(2, Math.floor(width / 42));
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        if ((row + column + seed) % 3 === 0) continue;
        layer.fillStyle((row + column) % 2 === 0 ? 0xf2cb7b : 0x68efd5, 0.48).fillRect(
          x + 20 + column * ((width - 40) / Math.max(1, columns - 1)),
          y + 28 + row * 31,
          8,
          4
        );
      }
    }
    const collisionZone = this.add.zone(x + width / 2, y + height / 2, width, height);
    this.physics.add.existing(collisionZone, true);
    this.obstacles?.add(collisionZone);
  }

  private createPlayer(): void {
    this.player = this.physics.add.sprite(1_285, 590, 'world-player').setDepth(20);
    this.player.setCollideWorldBounds(true).setCircle(14, 4, 4);
    if (this.obstacles) this.physics.add.collider(this.player, this.obstacles);
    this.playerNameplate = this.add.text(this.player.x, this.player.y - 35, this.worldData.playerName, {
      fontFamily: 'Pretendard, system-ui, sans-serif', fontSize: '13px', fontStyle: '700', color: '#eefff9',
      backgroundColor: 'rgba(3,14,19,0.78)', padding: { x: 7, y: 3 }
    }).setOrigin(0.5, 1).setDepth(30);
    this.playerProfession = this.add.text(this.player.x, this.player.y - 22, this.worldData.playerProfession, {
      fontFamily: 'Pretendard, system-ui, sans-serif', fontSize: '9px', color: '#68efd5'
    }).setOrigin(0.5, 1).setDepth(30);
  }

  private createCitizens(): void {
    this.npcGroup = this.physics.add.group({ collideWorldBounds: true });
    const citizens = this.worldData.npcs.slice(0, SPAWN_POINTS.length);
    const questClientId = this.worldData.activeContract?.status === 'COMPLETED'
      ? undefined
      : this.worldData.activeContract?.clientId ?? citizens[0]?.id;
    citizens.forEach((npc, index) => {
      const point = SPAWN_POINTS[index] ?? [1_300, 1_180];
      const sprite = this.physics.add.sprite(point[0], point[1], 'world-npc').setDepth(16);
      sprite.setCircle(12, 3, 3).setData('npcId', npc.id);
      sprite.setTint(index % 4 === 0 ? 0xbde9df : index % 4 === 1 ? 0xf2d49b : index % 4 === 2 ? 0xb8c8ff : 0xe8b7ad);
      this.npcGroup?.add(sprite);
      const nameplate = this.add.text(sprite.x, sprite.y - 31, npc.name, {
        fontFamily: 'Pretendard, system-ui, sans-serif', fontSize: '11px', fontStyle: '700', color: '#e7f2f0',
        backgroundColor: 'rgba(3,14,19,0.68)', padding: { x: 5, y: 2 }
      }).setOrigin(0.5, 1).setDepth(28);
      const profession = this.add.text(sprite.x, sprite.y - 19, PROFESSION_LABELS[npc.professionId] ?? npc.professionId.replaceAll('_', ' '), {
        fontFamily: 'Pretendard, system-ui, sans-serif', fontSize: '8px', color: '#93aaad'
      }).setOrigin(0.5, 1).setDepth(28);
      const stateLabel = this.add.text(sprite.x, sprite.y + 23, '순찰 중', {
        fontFamily: 'Pretendard, system-ui, sans-serif', fontSize: '7px', color: '#6e898d'
      }).setOrigin(0.5, 0).setDepth(27).setAlpha(0);
      const seed = seededValue(npc.id);
      const actor: NpcActor = {
        id: npc.id,
        sprite,
        nameplate,
        profession,
        stateLabel,
        anchorX: point[0], anchorY: point[1], targetX: point[0], targetY: point[1],
        idleUntil: this.time.now + 350 + (seed % 1_200), speed: 34 + (seed % 22),
        lastLabelX: sprite.x, lastLabelY: sprite.y
      };
      if (npc.id === questClientId) actor.marker = this.createQuestMarker(sprite);
      this.actors.push(actor);
    });
    if (this.obstacles && this.npcGroup) this.physics.add.collider(this.npcGroup, this.obstacles);
    if (this.player && this.npcGroup) this.physics.add.collider(this.player, this.npcGroup);
  }

  private createQuestMarker(sprite: Phaser.Physics.Arcade.Sprite): Phaser.GameObjects.Container {
    const ring = this.add.circle(0, 0, 16, 0x68efd5, 0.09).setStrokeStyle(2, 0x68efd5, 0.78);
    const diamond = this.add.rectangle(0, 0, 23, 23, 0x0b252d, 0.96).setStrokeStyle(2, 0x68efd5, 1).setAngle(45);
    const exclamation = this.add.text(0, 1, '!', { fontFamily: 'Georgia, serif', fontSize: '19px', fontStyle: '700', color: '#f5fff9' }).setOrigin(0.5);
    const marker = this.add.container(sprite.x, sprite.y - 66, [ring, diamond, exclamation]).setDepth(40);
    this.tweens.add({ targets: [diamond, exclamation], y: -7, duration: 850, ease: 'Sine.inOut', yoyo: true, repeat: -1 });
    this.tweens.add({ targets: ring, scale: 1.45, alpha: 0.05, duration: 1_100, ease: 'Sine.out', repeat: -1 });
    return marker;
  }

  private bindInput(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) return;
    this.cursors = keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.UP,
      down: Phaser.Input.Keyboard.KeyCodes.DOWN,
      left: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      shift: Phaser.Input.Keyboard.KeyCodes.SHIFT
    }, false) as Phaser.Types.Input.Keyboard.CursorKeys;
    this.movementKeys = keyboard.addKeys({ up: 'W', left: 'A', down: 'S', right: 'D' }, false) as Record<'up' | 'left' | 'down' | 'right', Phaser.Input.Keyboard.Key>;
    keyboard.on('keydown-E', this.handleInteraction, this);
  }

  private configureCamera(): void {
    if (!this.player) return;
    const camera = this.cameras.main;
    camera.startFollow(this.player, true, 0.09, 0.09);
    camera.setZoom(this.scale.width < 760 ? 0.74 : this.scale.width < 1_150 ? 0.83 : 0.95);
    camera.fadeIn(350, 5, 19, 25);
  }

  private updatePlayer(): void {
    if (!this.player) return;
    if (!this.isWorldInputActive()) {
      this.player.setVelocity(0, 0);
      return;
    }
    const left = this.cursors?.left.isDown || this.movementKeys?.left.isDown;
    const right = this.cursors?.right.isDown || this.movementKeys?.right.isDown;
    const up = this.cursors?.up.isDown || this.movementKeys?.up.isDown;
    const down = this.cursors?.down.isDown || this.movementKeys?.down.isDown;
    const velocity = new Phaser.Math.Vector2((right ? 1 : 0) - (left ? 1 : 0), (down ? 1 : 0) - (up ? 1 : 0));
    if (velocity.lengthSq() > 0) velocity.normalize().scale(185);
    this.player.setVelocity(velocity.x, velocity.y);
    if (velocity.x !== 0) this.player.setFlipX(velocity.x < 0);
  }

  private updateCitizens(time: number): void {
    this.actors.forEach((actor, index) => {
      if (time < actor.idleUntil) {
        actor.sprite.setVelocity(0, 0);
        const idleLabel = index % 3 === 0 ? '상황 분석 중' : '잠시 쉬는 중';
        if (actor.stateLabel.text !== idleLabel) actor.stateLabel.setText(idleLabel);
        if (actor.stateLabel.alpha !== 0.78) actor.stateLabel.setAlpha(0.78);
      } else {
        const distance = Phaser.Math.Distance.Between(actor.sprite.x, actor.sprite.y, actor.targetX, actor.targetY);
        const body = actor.sprite.body as Phaser.Physics.Arcade.Body;
        if (distance < 12 || body.blocked.left || body.blocked.right || body.blocked.up || body.blocked.down) {
          const seed = seededValue(`${actor.id}-${Math.floor(time / 1_000)}`);
          actor.idleUntil = time + 700 + (seed % 1_700);
          actor.targetX = Phaser.Math.Clamp(actor.anchorX + ((seed % 250) - 125), 70, WORLD_WIDTH - 70);
          actor.targetY = Phaser.Math.Clamp(actor.anchorY + (((seed >> 4) % 180) - 90), 570, WORLD_HEIGHT - 70);
          actor.sprite.setVelocity(0, 0);
        } else {
          const direction = new Phaser.Math.Vector2(actor.targetX - actor.sprite.x, actor.targetY - actor.sprite.y).normalize().scale(actor.speed);
          actor.sprite.setVelocity(direction.x, direction.y);
          actor.sprite.setFlipX(direction.x < 0);
          if (actor.stateLabel.text !== '목표로 이동 중') actor.stateLabel.setText('목표로 이동 중');
          if (actor.stateLabel.alpha !== 0.55) actor.stateLabel.setAlpha(0.55);
        }
      }
      if (actor.marker) actor.marker.setPosition(actor.sprite.x, actor.sprite.y - 65);
    });
  }

  private updateNameplates(): void {
    if (this.player) {
      this.playerNameplate?.setPosition(this.player.x, this.player.y - 33);
      this.playerProfession?.setPosition(this.player.x, this.player.y - 20);
    }
    this.actors.forEach((actor) => {
      if (Math.abs(actor.sprite.x - actor.lastLabelX) < 0.15 && Math.abs(actor.sprite.y - actor.lastLabelY) < 0.15) return;
      actor.nameplate.setPosition(actor.sprite.x, actor.sprite.y - 29);
      actor.profession.setPosition(actor.sprite.x, actor.sprite.y - 17);
      actor.stateLabel.setPosition(actor.sprite.x, actor.sprite.y + 22);
      actor.lastLabelX = actor.sprite.x;
      actor.lastLabelY = actor.sprite.y;
    });
  }

  private detectDistrict(): void {
    if (!this.player) return;
    const playerX = this.player.x;
    const playerY = this.player.y;
    const zone = ZONES.find((candidate) => playerX >= candidate.x && playerX <= candidate.x + candidate.width
      && playerY >= candidate.y && playerY <= candidate.y + candidate.height);
    const nextDistrict = zone?.id ?? 'transit';
    if (nextDistrict === this.currentDistrictId) return;
    this.currentDistrictId = nextDistrict;
    if (nextDistrict !== 'transit') {
      this.selectedDistrictId = nextDistrict;
      this.refreshDistrictSelection();
      this.game.events.emit('district:selected', nextDistrict);
    }
    const districtName = nextDistrict === 'transit'
      ? '도시 순환도로'
      : FALLBACK_NAMES[nextDistrict] ?? this.worldData.districts.find(({ id }) => id === nextDistrict)?.name ?? nextDistrict;
    this.emitWorldEvent({ type: 'district', message: `${districtName}에 진입했습니다.`, districtId: nextDistrict });
  }

  private detectInteraction(): void {
    if (!this.player) return;
    let nearest: NpcActor | undefined;
    let nearestDistance = Number.POSITIVE_INFINITY;
    this.actors.forEach((actor) => {
      const distance = Phaser.Math.Distance.Between(this.player?.x ?? 0, this.player?.y ?? 0, actor.sprite.x, actor.sprite.y);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = actor;
      }
    });
    const nextNearest = nearestDistance <= INTERACTION_DISTANCE ? nearest : undefined;
    if (nextNearest?.id === this.nearestActor?.id) return;
    this.nearestActor = nextNearest;
    if (nextNearest) {
      const npc = this.worldData.npcs.find(({ id }) => id === nextNearest?.id);
      this.emitWorldEvent({
        type: 'proximity',
        message: `${npc?.name ?? 'AI 시민'}과 대화하려면 E 키를 누르세요.`,
        targetId: nextNearest.id,
        targetName: npc?.name ?? 'AI 시민'
      });
    } else {
      this.emitWorldEvent({ type: 'proximity', message: '' });
    }
  }

  private handleInteraction(): void {
    if (!this.isWorldInputActive()) return;
    if (!this.nearestActor) {
      this.emitWorldEvent({ type: 'interaction', message: '주변에 상호작용할 시민이 없습니다.' });
      return;
    }
    const npc = this.worldData.npcs.find(({ id }) => id === this.nearestActor?.id);
    const isQuestClient = this.nearestActor.marker !== undefined || npc?.id === this.worldData.activeContract?.clientId;
    this.emitWorldEvent({
      type: 'interaction',
      message: isQuestClient
        ? `${npc?.name ?? '의뢰인'}이 첫 계약 내용을 보여주었습니다.`
        : `${npc?.name ?? 'AI 시민'}: “${npc?.currentGoal ?? '오늘도 제 목표를 위해 움직이고 있어요.'}”`,
      targetId: this.nearestActor.id,
      targetName: npc?.name ?? 'AI 시민'
    });
  }

  private emitWorldEvent(event: WorldEvent): void {
    this.game.events.emit('world:event', event);
  }

  private isWorldInputActive(): boolean {
    const element = document.activeElement;
    if (!(element instanceof HTMLElement)) return true;
    if (element.matches('input, textarea, select, button, [contenteditable="true"]')) return false;
    return element === document.body || element === document.documentElement || element === this.game.canvas;
  }

  private refreshDistrictSelection(): void {
    this.districtOutlines.forEach((graphics, districtId) => {
      graphics.setAlpha(districtId === this.selectedDistrictId ? 1 : 0.72);
    });
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    const camera = this.cameras.main;
    camera.setSize(gameSize.width, gameSize.height);
    camera.setZoom(gameSize.width < 760 ? 0.74 : gameSize.width < 1_150 ? 0.83 : 0.95);
  }

  private cleanup(): void {
    this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.input.keyboard?.off('keydown-E', this.handleInteraction, this);
    this.tweens.killAll();
    this.actors = [];
    this.districtOutlines.clear();
  }
}

export function CityWorld({
  districts,
  npcs,
  playerName,
  playerProfession,
  activeContract,
  selectedDistrictId,
  onSelectDistrict,
  onWorldEvent
}: CityWorldProps) {
  const parentRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const sceneRef = useRef<ReverseCityWorldScene | null>(null);
  const selectRef = useRef(onSelectDistrict);
  const eventRef = useRef(onWorldEvent);
  const initialDataRef = useRef<WorldData>({
    districts, npcs, playerName, playerProfession,
    ...(activeContract ? { activeContract } : {})
  });

  selectRef.current = onSelectDistrict;
  eventRef.current = onWorldEvent;

  useEffect(() => {
    if (!parentRef.current) return;
    const scene = new ReverseCityWorldScene(initialDataRef.current, selectedDistrictId);
    const game = new Phaser.Game({
      type: Phaser.CANVAS,
      parent: parentRef.current,
      backgroundColor: '#06151b',
      render: { antialias: true, powerPreference: 'high-performance', roundPixels: true },
      physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 }, debug: false } },
      scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
      scene
    });
    const handleDistrict = (districtId: string) => selectRef.current(districtId);
    const handleWorldEvent = (event: WorldEvent) => eventRef.current(event);
    const focusCanvas = () => game.canvas.focus();
    game.events.on('district:selected', handleDistrict);
    game.events.on('world:event', handleWorldEvent);
    game.canvas.setAttribute('aria-label', 'WASD 또는 방향키로 이동하고 E 키로 시민과 상호작용하는 리버스 시티 월드');
    game.canvas.setAttribute('role', 'application');
    game.canvas.setAttribute('tabindex', '0');
    game.canvas.addEventListener('pointerdown', focusCanvas);
    gameRef.current = game;
    sceneRef.current = scene;

    return () => {
      game.events.off('district:selected', handleDistrict);
      game.events.off('world:event', handleWorldEvent);
      game.canvas.removeEventListener('pointerdown', focusCanvas);
      game.destroy(true);
      gameRef.current = null;
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.syncData({
      districts, npcs, playerName, playerProfession,
      ...(activeContract ? { activeContract } : {})
    });
  }, [activeContract, districts, npcs, playerName, playerProfession]);

  useEffect(() => {
    sceneRef.current?.setSelected(selectedDistrictId);
  }, [selectedDistrictId]);

  return (
    <div className="city-world-shell">
      <div ref={parentRef} className="city-world-canvas" />
      <div className="world-control-help" aria-hidden="true"><b>WASD</b><span>이동</span><b>E</b><span>상호작용</span></div>
      <button className="world-accessible-interact" type="button" onClick={() => sceneRef.current?.interact()}>
        E · 주변 시민과 상호작용
      </button>
    </div>
  );
}
