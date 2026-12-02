import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import type { CityState } from '@second-life/shared';

type District = CityState['districts'][number];

interface CityMapProps {
  districts: District[];
  selectedDistrictId: string | undefined;
  onSelectDistrict: (districtId: string) => void;
}

const FALLBACK_NAMES: Record<string, string> = {
  residential: '새봄 주거구',
  commerce: '루프 상업가',
  industrial: '메이커 산업단지',
  digital: '네온 디지털밸리',
  civic: '시민 광장',
  education: '배움 언덕',
  frontier: '미래 개척지'
};

const layout = [
  { x: 0.045, y: 0.13, w: 0.25, h: 0.3 },
  { x: 0.35, y: 0.08, w: 0.27, h: 0.26 },
  { x: 0.68, y: 0.12, w: 0.27, h: 0.31 },
  { x: 0.06, y: 0.56, w: 0.26, h: 0.33 },
  { x: 0.38, y: 0.45, w: 0.22, h: 0.38 },
  { x: 0.67, y: 0.55, w: 0.27, h: 0.34 },
  { x: 0.73, y: 0.43, w: 0.18, h: 0.1 }
];

const safeColor = (color: string): number => {
  const normalized = /^#[0-9a-f]{6}$/i.test(color) ? color.slice(1) : '57d9c4';
  return Number.parseInt(normalized, 16);
};

const hash = (value: string): number =>
  value.split('').reduce((total, character) => (total * 31 + character.charCodeAt(0)) >>> 0, 2026);

class ReverseCityScene extends Phaser.Scene {
  private districts: District[];
  private selectedDistrictId: string | undefined;
  private layer?: Phaser.GameObjects.Container;

  constructor(districts: District[], selectedDistrictId?: string) {
    super('reverse-city');
    this.districts = districts;
    this.selectedDistrictId = selectedDistrictId;
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#07131a');
    this.drawCity(this.scale.width, this.scale.height);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    });
  }

  setSelected(districtId?: string): void {
    this.selectedDistrictId = districtId;
    if (this.scene?.isActive()) this.drawCity(this.scale.width, this.scale.height);
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.drawCity(gameSize.width, gameSize.height);
  }

  private drawCity(width: number, height: number): void {
    this.tweens.killAll();
    this.layer?.destroy(true);
    this.layer = this.add.container(0, 0);

    const background = this.add.graphics();
    background.fillStyle(0x07131a, 1).fillRect(0, 0, width, height);
    background.lineStyle(1, 0x173441, 0.42);
    const grid = Math.max(30, Math.min(48, width / 18));
    for (let x = 0; x < width; x += grid) background.lineBetween(x, 0, x, height);
    for (let y = 0; y < height; y += grid) background.lineBetween(0, y, width, y);
    this.layer.add(background);

    const glow = this.add.graphics();
    glow.fillStyle(0x61e6cf, 0.035).fillCircle(width * 0.48, height * 0.49, width * 0.38);
    glow.fillStyle(0x7f9df5, 0.04).fillCircle(width * 0.85, height * 0.2, width * 0.22);
    this.layer.add(glow);

    const road = this.add.graphics();
    road.lineStyle(Math.max(8, width * 0.011), 0x102935, 1);
    road.lineBetween(width * 0.03, height * 0.49, width * 0.97, height * 0.49);
    road.lineBetween(width * 0.33, height * 0.04, width * 0.33, height * 0.94);
    road.lineBetween(width * 0.64, height * 0.04, width * 0.64, height * 0.94);
    road.lineStyle(1, 0x6fe5d0, 0.25);
    road.lineBetween(width * 0.03, height * 0.49, width * 0.97, height * 0.49);
    this.layer.add(road);

    this.districts.slice(0, layout.length).forEach((district, index) => {
      const slot = layout[index];
      if (!slot) return;
      const x = slot.x * width;
      const y = slot.y * height;
      const w = slot.w * width;
      const h = slot.h * height;
      const color = safeColor(district.color);
      const isSelected = district.id === this.selectedDistrictId;
      const card = this.add.graphics();
      card.fillStyle(0x0d202a, 0.96).fillRoundedRect(x, y, w, h, 12);
      card.fillStyle(color, isSelected ? 0.19 : 0.09).fillRoundedRect(x + 2, y + 2, w - 4, h - 4, 10);
      card.lineStyle(isSelected ? 2 : 1, color, isSelected ? 0.95 : 0.38);
      card.strokeRoundedRect(x, y, w, h, 12);
      card.setInteractive(new Phaser.Geom.Rectangle(x, y, w, h), Phaser.Geom.Rectangle.Contains);
      card.on('pointerdown', () => this.game.events.emit('district:selected', district.id));
      card.on('pointerover', () => this.game.canvas.classList.add('is-map-hovering'));
      card.on('pointerout', () => this.game.canvas.classList.remove('is-map-hovering'));
      this.layer?.add(card);

      const districtSeed = hash(district.id);
      const buildingCount = Math.max(3, Math.min(8, Math.round(w / 58)));
      for (let buildingIndex = 0; buildingIndex < buildingCount; buildingIndex += 1) {
        const column = buildingIndex % 4;
        const row = Math.floor(buildingIndex / 4);
        const buildingW = Math.max(8, w * (0.085 + ((districtSeed + buildingIndex) % 4) * 0.012));
        const buildingH = Math.max(12, h * (0.12 + ((districtSeed + buildingIndex * 7) % 6) * 0.025));
        const buildingX = x + w * 0.08 + column * w * 0.205;
        const buildingY = y + h * 0.62 - row * h * 0.22 - buildingH;
        const building = this.add.rectangle(buildingX, buildingY, buildingW, buildingH, color, 0.34);
        building.setOrigin(0, 0);
        building.setStrokeStyle(1, color, 0.62);
        this.layer?.add(building);
        const light = this.add.rectangle(
          buildingX + buildingW * 0.25,
          buildingY + buildingH * 0.32,
          Math.max(2, buildingW * 0.15),
          2,
          0xe9fff9,
          0.76
        );
        light.setOrigin(0, 0);
        this.layer?.add(light);
      }

      const label = FALLBACK_NAMES[district.id] ?? district.name;
      const title = this.add.text(x + 13, y + 11, label, {
        fontFamily: 'Pretendard, system-ui, sans-serif',
        fontSize: `${Math.max(12, Math.min(16, width / 70))}px`,
        fontStyle: '600',
        color: '#ecfff9'
      });
      const sub = this.add.text(x + 13, y + 31, `활력 ${district.footTraffic} · 성장 ${district.prosperity}`, {
        fontFamily: 'Pretendard, system-ui, sans-serif',
        fontSize: `${Math.max(9, Math.min(11, width / 90))}px`,
        color: '#88a9b5'
      });
      this.layer?.add([title, sub]);

      const citizens = Math.max(1, Math.min(3, Math.round(district.footTraffic / 30)));
      for (let citizenIndex = 0; citizenIndex < citizens; citizenIndex += 1) {
        const citizen = this.add.circle(
          x + w * (0.2 + citizenIndex * 0.18),
          y + h * 0.82,
          Math.max(2.5, width / 260),
          citizenIndex % 2 === 0 ? 0xf6d58a : 0x7de4d1,
          0.95
        );
        citizen.setStrokeStyle(2, 0x07131a, 0.8);
        this.layer?.add(citizen);
        this.tweens.add({
          targets: citizen,
          x: x + w * (0.74 - citizenIndex * 0.08),
          y: y + h * (0.78 + (citizenIndex % 2) * 0.08),
          duration: 2800 + citizenIndex * 700 + (districtSeed % 600),
          ease: 'Sine.inOut',
          yoyo: true,
          repeat: -1
        });
      }
    });

    const pulse = this.add.circle(width * 0.64, height * 0.49, Math.max(5, width / 120), 0x67e8d1, 0.14);
    pulse.setStrokeStyle(2, 0x67e8d1, 0.7);
    this.layer.add(pulse);
    this.tweens.add({ targets: pulse, scale: 2.1, alpha: 0, duration: 1500, repeat: -1 });
  }
}

export function LegacyCityMap({ districts, selectedDistrictId, onSelectDistrict }: CityMapProps) {
  const parentRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const sceneRef = useRef<ReverseCityScene | null>(null);
  const selectRef = useRef(onSelectDistrict);

  selectRef.current = onSelectDistrict;

  useEffect(() => {
    if (!parentRef.current) return;
    const scene = new ReverseCityScene(districts, selectedDistrictId);
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: parentRef.current,
      backgroundColor: '#07131a',
      transparent: false,
      render: { antialias: true, powerPreference: 'high-performance' },
      scale: {
        mode: Phaser.Scale.RESIZE,
        width: '100%',
        height: '100%'
      },
      scene
    });

    game.events.on('district:selected', (districtId: string) => selectRef.current(districtId));
    game.events.once('ready', () => {
      game.canvas.setAttribute('aria-label', '리버스 시티의 일곱 구역을 보여주는 실시간 도시 지도');
      game.canvas.setAttribute('role', 'img');
    });
    gameRef.current = game;
    sceneRef.current = scene;

    return () => {
      game.destroy(true);
      gameRef.current = null;
      sceneRef.current = null;
    };
  }, [districts]);

  useEffect(() => {
    sceneRef.current?.setSelected(selectedDistrictId);
  }, [selectedDistrictId]);

  return (
    <div className="city-map-shell">
      <div className="map-status" aria-hidden="true">
        <span className="live-dot" />
        실시간 도시 시뮬레이션
      </div>
      <div ref={parentRef} className="city-map" />
      <div className="map-legend" aria-hidden="true">
        <span><i className="legend-citizen" /> AI 시민</span>
        <span><i className="legend-player" /> 현재 위치</span>
      </div>
    </div>
  );
}

export { CityWorld as CityMap } from './CityWorld';
export type { CityWorldProps, WorldEvent } from './CityWorld';
