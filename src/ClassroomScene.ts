import Phaser from 'phaser';
import { ChallengeDefinition, ChallengeId, ChallengeProgress } from './types';

export interface ClassroomSceneCallbacks {
  onSelectChallenge: (id: ChallengeId) => void;
  onOpenKeypad: () => void;
  onOpenNotebook: () => void;
  onToggleRadio: () => void;
  onReady: () => void;
}

interface BoardCardRef {
  id: ChallengeId;
  container: Phaser.GameObjects.Container;
  paperBg: Phaser.GameObjects.Rectangle;
  pinDot: Phaser.GameObjects.Arc;
  headerText: Phaser.GameObjects.Text;
  previewText: Phaser.GameObjects.Text;
  statusBadge: Phaser.GameObjects.Text;
  starSprite: Phaser.GameObjects.Image;
  baseScale: number;
}

interface StickyDeskRef {
  id: ChallengeId;
  container: Phaser.GameObjects.Container;
}

interface DustPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
}

interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
}

interface MusicNoteParticle {
  text: Phaser.GameObjects.Text;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: number;
  rot: number;
  vrot: number;
  life: number;
  maxLife: number;
}

const FLASHLIGHT_TEX_KEY = 'flashlight_veil_tex';

export class ClassroomScene extends Phaser.Scene {
  private callbacks: ClassroomSceneCallbacks | null = null;
  private challenges: ChallengeDefinition[] = [];
  private progressMap = new Map<ChallengeId, ChallengeProgress>();
  private musicActive = true;
  private radioTrackLabel = '♪ Chill Study';
  private powerOutage = false;
  private modalOpen = false;
  private doorUnlockProgress = 0; // 0 = closed, 0..1 = opening animation

  // Display objects
  private bgImage!: Phaser.GameObjects.Image;
  private radioSprite!: Phaser.GameObjects.Image;
  private radioLabel!: Phaser.GameObjects.Text;
  private notebookSprite!: Phaser.GameObjects.Image;
  private notebookLabel!: Phaser.GameObjects.Text;
  private notebookStars: Phaser.GameObjects.Image[] = [];
  private keypadSprite!: Phaser.GameObjects.Image;
  private keypadLed!: Phaser.GameObjects.Arc;
  private keypadLedHalo!: Phaser.GameObjects.Arc;
  private keypadLabel!: Phaser.GameObjects.Text;
  private boardTitleText!: Phaser.GameObjects.Text;
  private boardCards: BoardCardRef[] = [];
  private stickyDeskNotes: StickyDeskRef[] = [];

  // Lighting, Door Unlock & VFX
  private ambientGraphics!: Phaser.GameObjects.Graphics;
  private doorUnlockGraphics!: Phaser.GameObjects.Graphics;
  private confettiGraphics!: Phaser.GameObjects.Graphics;
  private chalkDustGraphics!: Phaser.GameObjects.Graphics;
  private flashlightCanvasTex: Phaser.Textures.CanvasTexture | null = null;
  private flashlightOverlay!: Phaser.GameObjects.Image;
  private blackoutFlash!: Phaser.GameObjects.Rectangle;

  private ambientMotes: AmbientMote[] = [];
  private dustPuffs: DustPuff[] = [];
  private confettiParticles: ConfettiParticle[] = [];
  private musicNotes: MusicNoteParticle[] = [];
  private noteSpawnTimer = 0;

  // Pointer tracking for flashlight
  private pointerX = 640;
  private pointerY = 320;
  private smoothLightX = 640;
  private smoothLightY = 320;
  private ledPulseTime = 0;

  // Bound listener for clean teardown
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  // Background geometry cache
  private bgDrawX = 0;
  private bgDrawY = 0;
  private bgDrawW = 1280;
  private bgDrawH = 720;

  constructor() {
    super({ key: 'ClassroomScene' });
  }

  public configure(
    challenges: ChallengeDefinition[],
    progress: Map<ChallengeId, ChallengeProgress>,
    callbacks: ClassroomSceneCallbacks
  ): void {
    this.challenges = challenges;
    this.progressMap = progress;
    this.callbacks = callbacks;
    if (this.scene?.isActive?.('ClassroomScene') && this.boardCards.length > 0) {
      this.refreshVisualState();
    }
  }

  public preload(): void {
    this.load.image('classroom_bg', 'assets/backgrounds/classroom_bg.png');
    this.load.image('desk_radio', 'assets/sprites/desk_radio.png');
    this.load.image('notebook', 'assets/sprites/notebook.png');
    this.load.image('door_keypad', 'assets/sprites/door_keypad.png');
    this.load.image('honor_star', 'assets/sprites/honor_star.png');
  }

  public create(): void {
    // Reset per-run collections on scene restart
    this.boardCards = [];
    this.stickyDeskNotes = [];
    this.notebookStars = [];
    this.dustPuffs = [];
    this.confettiParticles = [];
    this.musicNotes = [];
    this.noteSpawnTimer = 0;
    this.ledPulseTime = 0;
    this.modalOpen = false;
    this.doorUnlockProgress = 0;

    const w = this.scale.width;
    const h = this.scale.height;
    this.pointerX = w * 0.5;
    this.pointerY = h * 0.45;
    this.smoothLightX = this.pointerX;
    this.smoothLightY = this.pointerY;

    // 1. Background classroom
    this.bgImage = this.add.image(w / 2, h / 2, 'classroom_bg').setOrigin(0.5, 0.5);

    // 2. Ambient dust motes
    this.ambientGraphics = this.add.graphics().setDepth(5);
    this.ambientMotes = [];
    for (let i = 0; i < 24; i++) {
      this.ambientMotes.push({
        x: Math.random() * w,
        y: Math.random() * h * 0.85,
        vx: 4 + Math.random() * 8,
        vy: -2 + Math.random() * 6,
        r: 1.5 + Math.random() * 2.2,
        alpha: 0.14 + Math.random() * 0.22,
      });
    }

    // 3. Chalkboard header
    this.boardTitleText = this.add
      .text(w * 0.49, h * 0.25, 'ALGEBRA LAB — 6 LOCK CHALLENGES', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '20px',
        color: '#f5f2dc',
        stroke: '#162b22',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(10);

    // 4. Create 6 Chalkboard Challenge Cards
    this.createBoardCards();

    // 5. Interactive Desk Radio
    this.radioSprite = this.add
      .image(0, 0, 'desk_radio')
      .setDepth(20)
      .setInteractive({ useHandCursor: true });
    this.radioLabel = this.add
      .text(0, 0, 'Lo-Fi Radio', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '13px',
        color: '#fff8e7',
        backgroundColor: 'rgba(42, 28, 18, 0.82)',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5, 0.5)
      .setDepth(22);

    this.radioSprite.on('pointerover', () => {
      if (this.modalOpen) return;
      this.tweens.add({ targets: this.radioSprite, scale: this.radioSprite.getData('baseScale') * 1.07, duration: 110 });
    });
    this.radioSprite.on('pointerout', () => {
      this.tweens.add({ targets: this.radioSprite, scale: this.radioSprite.getData('baseScale'), duration: 110 });
    });
    this.radioSprite.on('pointerdown', () => {
      if (this.modalOpen) return;
      this.callbacks?.onToggleRadio();
    });

    // 6. Interactive Student Notebook
    this.notebookSprite = this.add
      .image(0, 0, 'notebook')
      .setDepth(20)
      .setInteractive({ useHandCursor: true });
    this.notebookLabel = this.add
      .text(0, 0, 'Honor Notebook', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '13px',
        color: '#fff8e7',
        backgroundColor: 'rgba(42, 28, 18, 0.82)',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5, 0.5)
      .setDepth(22);

    for (let i = 0; i < 6; i++) {
      const star = this.add.image(0, 0, 'honor_star').setDepth(21).setVisible(false);
      this.notebookStars.push(star);
    }

    this.notebookSprite.on('pointerover', () => {
      if (this.modalOpen) return;
      this.tweens.add({ targets: this.notebookSprite, scale: this.notebookSprite.getData('baseScale') * 1.07, duration: 110 });
    });
    this.notebookSprite.on('pointerout', () => {
      this.tweens.add({ targets: this.notebookSprite, scale: this.notebookSprite.getData('baseScale'), duration: 110 });
    });
    this.notebookSprite.on('pointerdown', () => {
      if (this.modalOpen) return;
      this.callbacks?.onOpenNotebook();
    });

    // 7. Interactive Door Keypad
    this.keypadSprite = this.add
      .image(0, 0, 'door_keypad')
      .setDepth(20)
      .setInteractive({ useHandCursor: true });
    this.keypadLedHalo = this.add.circle(0, 0, 14, 0x3ce87b, 0).setDepth(21);
    this.keypadLed = this.add.circle(0, 0, 5, 0xff4b4b, 1).setDepth(22);
    this.keypadLabel = this.add
      .text(0, 0, 'Door Keypad', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '13px',
        color: '#fff8e7',
        backgroundColor: 'rgba(26, 36, 52, 0.88)',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5, 0.5)
      .setDepth(22);

    this.keypadSprite.on('pointerover', () => {
      if (this.modalOpen) return;
      this.tweens.add({ targets: this.keypadSprite, scale: this.keypadSprite.getData('baseScale') * 1.08, duration: 110 });
    });
    this.keypadSprite.on('pointerout', () => {
      this.tweens.add({ targets: this.keypadSprite, scale: this.keypadSprite.getData('baseScale'), duration: 110 });
    });
    this.keypadSprite.on('pointerdown', () => {
      if (this.modalOpen) return;
      this.callbacks?.onOpenKeypad();
    });

    // 7b. Door unlock animation & celebration confetti layers
    this.doorUnlockGraphics = this.add.graphics().setDepth(32);
    this.confettiGraphics = this.add.graphics().setDepth(74);

    // 8. Flashlight canvas texture (safe recreate across restarts)
    if (this.textures.exists(FLASHLIGHT_TEX_KEY)) {
      this.textures.remove(FLASHLIGHT_TEX_KEY);
    }
    this.flashlightCanvasTex = this.textures.createCanvas(FLASHLIGHT_TEX_KEY, 512, 288);
    this.flashlightOverlay = this.add
      .image(w / 2, h / 2, FLASHLIGHT_TEX_KEY)
      .setDepth(60)
      .setVisible(false);

    // 9. Blackout flicker flash
    this.blackoutFlash = this.add
      .rectangle(w / 2, h / 2, w, h, 0x050814, 0)
      .setDepth(65);

    // 10. Chalk dust graphics layer (above everything in Phaser)
    this.chalkDustGraphics = this.add.graphics().setDepth(75);

    // Track pointer for flashlight
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      this.pointerX = p.x;
      this.pointerY = p.y;
    });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.pointerX = p.x;
      this.pointerY = p.y;
    });

    // Initial layout + resize subscription
    this.layoutScene(w, h);
    this.refreshVisualState();

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });

    this.callbacks?.onReady();
  }

  private createBoardCards(): void {
    const ids: ChallengeId[] = [1, 2, 3, 4, 5, 6];
    const rotations = [-0.03, 0.02, -0.02, 0.025, -0.025, 0.03];

    ids.forEach((id, idx) => {
      const challenge = this.challenges.find((c) => c.id === id);
      const container = this.add.container(0, 0).setDepth(14).setRotation(rotations[idx]);

      const cardW = 166;
      const cardH = 104;
      const paperBg = this.add
        .rectangle(0, 0, cardW, cardH, 0xfff8e2, 0.97)
        .setStrokeStyle(2.5, 0x3f2e1f, 1);

      const pinDot = this.add
        .circle(0, -cardH / 2 + 8, 5, 0xd9483b, 1)
        .setStrokeStyle(1.5, 0x5c1a14, 1);

      const headerText = this.add
        .text(0, -28, `${id}. ${challenge?.shortTitle ?? `Lock ${id}`}`, {
          fontFamily: 'LilitaOne, sans-serif',
          fontSize: '15px',
          color: '#2c241b',
        })
        .setOrigin(0.5, 0.5);

      const previewText = this.add
        .text(0, 2, challenge?.boardPreview ?? '?', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '15px',
          color: '#1e4d3a',
        })
        .setOrigin(0.5, 0.5);

      const statusBadge = this.add
        .text(0, 31, 'TAP TO SOLVE', {
          fontFamily: 'VarelaRound, sans-serif',
          fontSize: '11px',
          color: '#6e4e2a',
          backgroundColor: '#f3e3b4',
          padding: { x: 8, y: 2 },
        })
        .setOrigin(0.5, 0.5);

      const starSprite = this.add
        .image(cardW / 2 - 14, -cardH / 2 + 16, 'honor_star')
        .setDisplaySize(26, 26)
        .setVisible(false);

      container.add([paperBg, pinDot, headerText, previewText, statusBadge, starSprite]);
      container.setSize(cardW, cardH);
      container.setInteractive({ useHandCursor: true });

      container.on('pointerover', () => {
        if (this.modalOpen) return;
        const cardRef = this.boardCards[idx];
        if (!cardRef) return;
        this.tweens.add({
          targets: container,
          scale: cardRef.baseScale * 1.07,
          duration: 100,
        });
      });

      container.on('pointerout', () => {
        const cardRef = this.boardCards[idx];
        if (!cardRef) return;
        this.tweens.add({
          targets: container,
          scale: cardRef.baseScale,
          duration: 100,
        });
      });

      container.on('pointerdown', () => {
        if (this.modalOpen) return;
        this.callbacks?.onSelectChallenge(id);
      });

      this.boardCards.push({
        id,
        container,
        paperBg,
        pinDot,
        headerText,
        previewText,
        statusBadge,
        starSprite,
        baseScale: 1,
      });
    });
  }

  private bgToScreen(nx: number, ny: number): { x: number; y: number } {
    return {
      x: this.bgDrawX + nx * this.bgDrawW,
      y: this.bgDrawY + ny * this.bgDrawH,
    };
  }

  private layoutScene(w: number, h: number): void {
    const texW = 2048;
    const texH = 1024;
    // Cover viewport while ensuring chalkboard + desk stay framed
    const scale = Math.max(w / texW, h / texH);
    this.bgDrawW = texW * scale;
    this.bgDrawH = texH * scale;
    this.bgDrawX = (w - this.bgDrawW) * 0.5;
    // Anchor bottom slightly so desk is always visible
    this.bgDrawY = Math.min(0, h - this.bgDrawH);

    this.bgImage
      .setPosition(this.bgDrawX + this.bgDrawW * 0.5, this.bgDrawY + this.bgDrawH * 0.5)
      .setDisplaySize(this.bgDrawW, this.bgDrawH);

    // Chalkboard area inside background: x in [0.22, 0.76], y in [0.21, 0.67]
    const boardLeft = Math.max(24, this.bgToScreen(0.225, 0.22).x);
    const boardRight = Math.min(w - 110, this.bgToScreen(0.755, 0.22).x);
    const boardTop = Math.max(62, this.bgToScreen(0.49, 0.225).y);
    const boardBottom = Math.min(h * 0.69, this.bgToScreen(0.49, 0.665).y);

    const boardCenterX = (boardLeft + boardRight) * 0.5;
    const boardW = Math.max(280, boardRight - boardLeft);
    const boardH = Math.max(180, boardBottom - boardTop);

    this.boardTitleText.setPosition(boardCenterX, boardTop + Math.min(20, boardH * 0.08));
    const titleFontSize = Math.max(13, Math.min(22, Math.round(boardW * 0.028)));
    this.boardTitleText.setFontSize(`${titleFontSize}px`);

    // 3 columns x 2 rows on chalkboard
    const gridTop = boardTop + Math.max(30, boardH * 0.16);
    const gridH = Math.max(130, boardBottom - gridTop - 6);
    const cellW = boardW / 3;
    const cellH = gridH / 2;
    const cardScale = Math.max(0.5, Math.min(1.06, Math.min((cellW - 14) / 166, (cellH - 12) / 104)));

    this.boardCards.forEach((card, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const cx = boardLeft + cellW * (col + 0.5);
      const cy = gridTop + cellH * (row + 0.5);
      card.baseScale = cardScale;
      card.container.setPosition(cx, cy).setScale(cardScale);
    });

    // Desk props
    const deskY = Math.min(h - 38, this.bgToScreen(0.5, 0.89).y);
    const propScaleBase = Math.max(0.28, Math.min(0.58, Math.min(w / 1280, h / 720) * 0.54));

    // Desk Radio (left side of desk)
    const radioX = Math.max(66, Math.min(w * 0.16, this.bgToScreen(0.16, 0.84).x));
    const radioY = deskY - propScaleBase * 24;
    this.radioSprite.setPosition(radioX, radioY).setScale(propScaleBase * 0.92).setData('baseScale', propScaleBase * 0.92);
    this.radioLabel.setPosition(radioX, Math.min(h - 14, radioY + propScaleBase * 124));

    // Student Notebook (center-left of desk)
    const nbX = Math.max(radioX + 120, Math.min(w * 0.42, this.bgToScreen(0.39, 0.9).x));
    const nbY = deskY + propScaleBase * 8;
    this.notebookSprite.setPosition(nbX, nbY).setScale(propScaleBase * 0.98).setData('baseScale', propScaleBase * 0.98);
    this.notebookLabel.setPosition(nbX, Math.min(h - 14, nbY + propScaleBase * 98));

    // Position miniature Honor Roll stars on notebook pages
    this.notebookStars.forEach((star, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const sx = nbX + (col - 1) * (24 * propScaleBase * 1.45);
      const sy = nbY + (row === 0 ? -12 : 12) * (propScaleBase * 1.45);
      star.setPosition(sx, sy).setDisplaySize(22 * propScaleBase * 1.5, 22 * propScaleBase * 1.5);
    });

    // Door Keypad (mounted right beside the door on the right wall)
    const kpX = Math.min(w - 54, Math.max(boardRight + 48, this.bgToScreen(0.835, 0.51).x));
    const kpY = Math.max(120, Math.min(h * 0.56, this.bgToScreen(0.835, 0.51).y));
    const kpScale = propScaleBase * 0.78;
    this.keypadSprite.setPosition(kpX, kpY).setScale(kpScale).setData('baseScale', kpScale);
    this.keypadLed.setPosition(kpX, kpY + kpScale * 86);
    this.keypadLedHalo.setPosition(kpX, kpY + kpScale * 86);
    this.keypadLabel.setPosition(kpX, kpY + kpScale * 144);

    // Sticky notes pile on right corner of desk
    this.layoutStickyDeskNotes(w, h, deskY, propScaleBase);

    // Flashlight & blackout overlays
    this.flashlightOverlay.setPosition(w / 2, h / 2).setDisplaySize(w, h);
    this.blackoutFlash.setPosition(w / 2, h / 2).setSize(w, h);
  }

  private layoutStickyDeskNotes(w: number, h: number, deskY: number, propScale: number): void {
    const startX = Math.max(w * 0.57, this.bgToScreen(0.58, 0.89).x);
    const endX = Math.min(w - 42, this.bgToScreen(0.88, 0.89).x);
    const span = Math.max(150, endX - startX);
    const noteScale = Math.max(0.62, Math.min(1.0, propScale * 1.85));

    this.stickyDeskNotes.forEach((note, idx) => {
      const t = this.stickyDeskNotes.length <= 1 ? 0.5 : idx / 5;
      const nx = startX + t * span;
      const ny = Math.min(h - 32, deskY + (idx % 2 === 0 ? -12 : 14));
      note.container.setPosition(nx, ny).setScale(noteScale);
    });
  }

  public refreshVisualState(): void {
    let solvedCount = 0;
    let honorCount = 0;

    this.boardCards.forEach((card) => {
      const challenge = this.challenges.find((c) => c.id === card.id);
      const prog = this.progressMap.get(card.id);
      if (challenge) {
        card.headerText.setText(`${card.id}. ${challenge.shortTitle}`);
        card.previewText.setText(challenge.boardPreview);
      }

      const totalQ = challenge?.questions.length ?? 3;
      const doneQ = prog?.currentQuestionIndex ?? 0;

      if (prog?.solved) {
        solvedCount++;
        if (prog.honorRoll) honorCount++;
        card.paperBg.setFillStyle(0xe8f9e8, 0.98);
        card.paperBg.setStrokeStyle(2.5, 0x2a7a48, 1);
        card.pinDot.setFillStyle(0x2a9d5c, 1);
        card.statusBadge
          .setText(`CLUE #${card.id}: ${prog.codeChar}`)
          .setColor('#ffffff')
          .setBackgroundColor('#247a47');
        card.starSprite.setVisible(prog.honorRoll);
      } else if (doneQ > 0) {
        card.paperBg.setFillStyle(0xfff4d4, 0.98);
        card.paperBg.setStrokeStyle(2.5, 0xb8731b, 1);
        card.pinDot.setFillStyle(0xe89923, 1);
        card.statusBadge
          .setText(`${doneQ}/${totalQ} DONE`)
          .setColor('#543308')
          .setBackgroundColor('#ffd880');
        card.starSprite.setVisible(false);
      } else {
        card.paperBg.setFillStyle(0xfff8e2, 0.97);
        card.paperBg.setStrokeStyle(2.5, 0x3f2e1f, 1);
        card.pinDot.setFillStyle(0xd9483b, 1);
        card.statusBadge
          .setText(`0/${totalQ} • TAP`)
          .setColor('#6e4e2a')
          .setBackgroundColor('#f3e3b4');
        card.starSprite.setVisible(false);
      }
    });

    // Update notebook stars
    this.notebookStars.forEach((star, idx) => {
      star.setVisible(idx < honorCount);
    });

    // Update keypad status
    if (this.doorUnlockProgress > 0) {
      this.keypadLed.setFillStyle(0x3ce87b, 1);
      this.keypadLedHalo.setFillStyle(0x3ce87b, 0.45);
      this.keypadLabel.setText('DOOR UNLOCKED!');
      this.keypadLabel.setBackgroundColor('rgba(20, 145, 72, 0.98)');
    } else if (solvedCount >= 6) {
      this.keypadLed.setFillStyle(0x3ce87b, 1);
      this.keypadLedHalo.setFillStyle(0x3ce87b, 0.22);
      this.keypadLabel.setText('UNLOCK DOOR!');
      this.keypadLabel.setBackgroundColor('rgba(24, 118, 62, 0.95)');
    } else {
      this.keypadLed.setFillStyle(0xff4b4b, 1);
      this.keypadLedHalo.setAlpha(0);
      this.keypadLabel.setText(`Keypad (${solvedCount}/6)`);
      this.keypadLabel.setBackgroundColor('rgba(26, 36, 52, 0.88)');
    }

    // Rebuild sticky notes on right corner of desk for solved challenges
    this.rebuildStickyNotes();
  }

  private rebuildStickyNotes(): void {
    this.stickyDeskNotes.forEach((n) => n.container.destroy());
    this.stickyDeskNotes = [];

    const solvedList = Array.from(this.progressMap.values())
      .filter((p) => p.solved)
      .sort((a, b) => a.solvedOrder - b.solvedOrder);

    const tilts = [-0.08, 0.06, -0.05, 0.09, -0.06, 0.05];

    solvedList.forEach((prog, idx) => {
      const def = this.challenges.find((c) => c.id === prog.id);
      const colorHex = def?.stickyColor ?? '#FFE566';
      const colorNum = Phaser.Display.Color.HexStringToColor(colorHex).color;

      const container = this.add.container(0, 0).setDepth(24 + idx).setRotation(tilts[idx % tilts.length]);
      const shadow = this.add.rectangle(3, 4, 58, 60, 0x2b1d12, 0.28);
      const sheet = this.add
        .rectangle(0, 0, 58, 60, colorNum, 1)
        .setStrokeStyle(1.8, 0x5c4328, 0.85);
      const topStrip = this.add.rectangle(0, -23, 56, 12, 0x000000, 0.08);
      const lockTag = this.add
        .text(0, -21, `#${prog.id}`, {
          fontFamily: 'VarelaRound, sans-serif',
          fontSize: '11px',
          color: '#3a2b1a',
        })
        .setOrigin(0.5, 0.5);
      const charText = this.add
        .text(0, 6, prog.codeChar, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '26px',
          color: '#1b140d',
        })
        .setOrigin(0.5, 0.5);

      container.add([shadow, sheet, topStrip, lockTag, charText]);
      this.stickyDeskNotes.push({ id: prog.id, container });
    });

    const w = this.scale.width;
    const h = this.scale.height;
    const deskY = Math.min(h - 38, this.bgToScreen(0.5, 0.89).y);
    const propScaleBase = Math.max(0.28, Math.min(0.58, Math.min(w / 1280, h / 720) * 0.54));
    this.layoutStickyDeskNotes(w, h, deskY, propScaleBase);
  }

  public setMusicPlaying(active: boolean, trackLabel?: string): void {
    this.musicActive = active;
    if (trackLabel) {
      this.radioTrackLabel = trackLabel;
    }
    if (this.radioLabel) {
      this.radioLabel.setText(active ? this.radioTrackLabel : 'Radio (Off)');
    }
  }

  public setModalOpen(open: boolean): void {
    this.modalOpen = open;
  }

  public resetDoorState(): void {
    this.doorUnlockProgress = 0;
    this.doorUnlockGraphics?.clear();
    this.confettiParticles = [];
    this.confettiGraphics?.clear();
  }

  public triggerCelebrationBurst(originX?: number, originY?: number, count = 44): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const ox = originX ?? w * 0.5;
    const oy = originY ?? h * 0.45;
    const colors = [0xffe566, 0x3ce87b, 0xff7ea8, 0x6fd0ff, 0xffb347, 0xd4a5ff];

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 110 + Math.random() * 290;
      this.confettiParticles.push({
        x: ox + (Math.random() - 0.5) * 40,
        y: oy + (Math.random() - 0.5) * 30,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 130,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 5,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        life: 0,
        maxLife: 1.05 + Math.random() * 0.65,
      });
    }
  }

  public playDoorUnlockAnimation(onComplete: () => void): void {
    this.doorUnlockProgress = 0.01;
    this.setPowerOutage(false, false);
    this.setModalOpen(true);

    // Bright green keypad LED + pulsing halo
    if (this.keypadLed) {
      this.keypadLed.setFillStyle(0x3ce87b, 1);
    }
    if (this.keypadLedHalo) {
      this.keypadLedHalo.setFillStyle(0x3ce87b, 0.55);
      this.tweens.add({
        targets: this.keypadLedHalo,
        scale: 2.2,
        alpha: 0.15,
        duration: 420,
        yoyo: true,
        repeat: 2,
      });
    }
    if (this.keypadLabel) {
      this.keypadLabel.setText('ACCESS GRANTED!');
      this.keypadLabel.setBackgroundColor('rgba(20, 145, 72, 0.98)');
    }

    // Subtle mechanical latch bump
    this.cameras.main.shake(120, 0.0025);

    const doorState = { t: 0.02 };
    this.tweens.add({
      targets: doorState,
      t: 1,
      duration: 1450,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        this.doorUnlockProgress = doorState.t;
      },
      onComplete: () => {
        this.doorUnlockProgress = 1;
        const doorCenter = this.bgToScreen(0.92, 0.48);
        this.triggerCelebrationBurst(doorCenter.x - 40, doorCenter.y, 65);
        this.time.delayedCall(380, () => {
          onComplete();
        });
      },
    });
  }

  public setPowerOutage(active: boolean, animate = true): void {
    this.powerOutage = active;
    if (!this.flashlightOverlay) return;

    if (!active) {
      this.flashlightOverlay.setVisible(false);
      this.blackoutFlash.setAlpha(0);
      return;
    }

    this.flashlightOverlay.setVisible(true);
    this.renderFlashlightTexture(this.scale.width, this.scale.height);

    if (animate) {
      this.tweens.killTweensOf(this.blackoutFlash);
      this.blackoutFlash.setAlpha(0.85);
      this.tweens.chain({
        targets: this.blackoutFlash,
        tweens: [
          { alpha: 0.15, duration: 75 },
          { alpha: 0.92, duration: 95 },
          { alpha: 0.25, duration: 85 },
          { alpha: 0.88, duration: 110 },
          { alpha: 0, duration: 240 },
        ],
      });
    } else {
      this.blackoutFlash.setAlpha(0);
    }
  }

  public triggerChalkDust(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    this.cameras.main.shake(170, 0.004);
    for (let i = 0; i < 36; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 45 + Math.random() * 190;
      this.dustPuffs.push({
        x: w * 0.5 + (Math.random() - 0.5) * w * 0.32,
        y: h * 0.48 + (Math.random() - 0.5) * h * 0.22,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 25,
        radius: 14 + Math.random() * 34,
        alpha: 0.72 + Math.random() * 0.24,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.45,
      });
    }
  }

  public getFlashlightPosition(): { x: number; y: number } {
    return { x: Math.round(this.smoothLightX), y: Math.round(this.smoothLightY) };
  }

  private renderDoorUnlockOverlay(): void {
    if (!this.doorUnlockGraphics) return;
    this.doorUnlockGraphics.clear();
    const t = this.doorUnlockProgress;
    if (t <= 0) return;

    // Door frame coordinates on classroom_bg.png (right wall)
    const topL = this.bgToScreen(0.882, 0.145);
    const topR = this.bgToScreen(0.985, 0.08);
    const botR = this.bgToScreen(0.985, 0.935);
    const botL = this.bgToScreen(0.882, 0.865);

    const openAmt = Phaser.Math.Clamp((t - 0.15) / 0.85, 0, 1);

    // 1. Latch spark flash right at the door handle during early unlock
    if (t < 0.45) {
      const handlePos = this.bgToScreen(0.955, 0.605);
      const sparkAlpha = Math.sin((t / 0.45) * Math.PI);
      this.doorUnlockGraphics.fillStyle(0x7dffb2, sparkAlpha * 0.85);
      this.doorUnlockGraphics.fillCircle(handlePos.x, handlePos.y, 12 + t * 44);
      this.doorUnlockGraphics.fillStyle(0xffffff, sparkAlpha * 0.95);
      this.doorUnlockGraphics.fillCircle(handlePos.x, handlePos.y, 6 + t * 14);
    }

    if (openAmt <= 0) return;

    // 2. Radiant golden hallway light filling the opened doorway
    const slitXTop = Phaser.Math.Linear(topR.x, topL.x, openAmt * 0.72);
    const slitXBot = Phaser.Math.Linear(botR.x, botL.x, openAmt * 0.72);
    const slitYTop = Phaser.Math.Linear(topR.y, topL.y, openAmt * 0.72);
    const slitYBot = Phaser.Math.Linear(botR.y, botL.y, openAmt * 0.72);

    this.doorUnlockGraphics.fillStyle(0xfff6cf, Math.min(0.96, openAmt * 1.15));
    this.doorUnlockGraphics.beginPath();
    this.doorUnlockGraphics.moveTo(slitXTop, slitYTop);
    this.doorUnlockGraphics.lineTo(topR.x, topR.y);
    this.doorUnlockGraphics.lineTo(botR.x, botR.y);
    this.doorUnlockGraphics.lineTo(slitXBot, slitYBot);
    this.doorUnlockGraphics.closePath();
    this.doorUnlockGraphics.fillPath();

    // 3. Warm sunlight beam streaming diagonally across the classroom
    const w = this.scale.width;
    const h = this.scale.height;
    const beamReachX = Phaser.Math.Linear(topL.x, w * 0.28, openAmt);
    this.doorUnlockGraphics.fillStyle(0xffe99c, openAmt * 0.24);
    this.doorUnlockGraphics.beginPath();
    this.doorUnlockGraphics.moveTo(slitXTop, slitYTop);
    this.doorUnlockGraphics.lineTo(beamReachX, h * 0.34);
    this.doorUnlockGraphics.lineTo(beamReachX - 60, h);
    this.doorUnlockGraphics.lineTo(slitXBot, slitYBot);
    this.doorUnlockGraphics.closePath();
    this.doorUnlockGraphics.fillPath();

    // 4. Inner bright core edge along the opening door jamb
    this.doorUnlockGraphics.lineStyle(4, 0xffffff, openAmt * 0.9);
    this.doorUnlockGraphics.beginPath();
    this.doorUnlockGraphics.moveTo(slitXTop, slitYTop);
    this.doorUnlockGraphics.lineTo(slitXBot, slitYBot);
    this.doorUnlockGraphics.strokePath();
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    const w = this.scale.width;
    const h = this.scale.height;

    // 1. Ambient sunlit dust motes
    this.ambientGraphics.clear();
    const moteColor = this.powerOutage ? 0xd9e8ff : 0xfff4c4;
    for (const m of this.ambientMotes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x > w + 10) m.x = -10;
      if (m.y < -10) m.y = h * 0.85;
      if (m.y > h * 0.88) m.y = 0;
      this.ambientGraphics.fillStyle(moteColor, this.powerOutage ? m.alpha * 0.45 : m.alpha);
      this.ambientGraphics.fillCircle(m.x, m.y, m.r);
    }

    // 2. Floating music notes from desk radio when playing
    if (this.musicActive && !this.modalOpen && this.radioSprite) {
      this.noteSpawnTimer += dt;
      if (this.noteSpawnTimer >= 1.35) {
        this.noteSpawnTimer = 0;
        const symbols = ['♪', '♫', '♩'];
        const sym = symbols[Math.floor(Math.random() * symbols.length)];
        const noteText = this.add
          .text(this.radioSprite.x + (Math.random() - 0.5) * 32, this.radioSprite.y - 38, sym, {
            fontFamily: 'VarelaRound, sans-serif',
            fontSize: '18px',
            color: this.powerOutage ? '#ffe79e' : '#3e2a18',
          })
          .setDepth(23)
          .setAlpha(0.85);
        this.musicNotes.push({
          text: noteText,
          vx: (Math.random() - 0.5) * 18,
          vy: -26 - Math.random() * 14,
          life: 0,
          maxLife: 1.6,
        });
      }
    }

    for (let i = this.musicNotes.length - 1; i >= 0; i--) {
      const n = this.musicNotes[i];
      n.life += dt;
      n.text.x += n.vx * dt;
      n.text.y += n.vy * dt;
      n.text.setAlpha(Math.max(0, 1 - n.life / n.maxLife));
      if (n.life >= n.maxLife) {
        n.text.destroy();
        this.musicNotes.splice(i, 1);
      }
    }

    // 3. Keypad LED pulse
    this.ledPulseTime += dt * 4;
    if (this.keypadLed) {
      const pulse = 0.68 + 0.32 * Math.sin(this.ledPulseTime);
      this.keypadLed.setAlpha(pulse);
    }

    // 3b. Door unlock golden light beam
    if (this.doorUnlockProgress > 0) {
      this.renderDoorUnlockOverlay();
    }

    // 4. Chalk dust cloud puffs
    this.chalkDustGraphics.clear();
    for (let i = this.dustPuffs.length - 1; i >= 0; i--) {
      const p = this.dustPuffs[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.radius += 26 * dt;
      const ratio = 1 - p.life / p.maxLife;
      if (ratio <= 0) {
        this.dustPuffs.splice(i, 1);
        continue;
      }
      this.chalkDustGraphics.fillStyle(0xf7f5eb, p.alpha * ratio);
      this.chalkDustGraphics.fillCircle(p.x, p.y, p.radius);
    }

    // 4b. Celebration confetti particles
    if (this.confettiGraphics) {
      this.confettiGraphics.clear();
      for (let i = this.confettiParticles.length - 1; i >= 0; i--) {
        const c = this.confettiParticles[i];
        c.life += dt;
        c.vy += 360 * dt;
        c.vx *= 0.985;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.rot += c.vrot * dt;
        const ratio = 1 - c.life / c.maxLife;
        if (ratio <= 0) {
          this.confettiParticles.splice(i, 1);
          continue;
        }
        this.confettiGraphics.fillStyle(c.color, Math.min(1, ratio * 1.4));
        this.confettiGraphics.fillRect(c.x - c.w * 0.5, c.y - c.h * 0.5, c.w, c.h);
      }
    }

    // 5. Dynamic Flashlight Beam during Power Outage
    if (this.powerOutage && this.flashlightOverlay.visible && this.flashlightCanvasTex) {
      this.smoothLightX += (this.pointerX - this.smoothLightX) * Math.min(1, dt * 14);
      this.smoothLightY += (this.pointerY - this.smoothLightY) * Math.min(1, dt * 14);
      this.renderFlashlightTexture(w, h);
    }
  }

  private renderFlashlightTexture(viewW: number, viewH: number): void {
    const tex = this.flashlightCanvasTex;
    if (!tex) return;
    const ctx = tex.getContext();
    const cw = tex.width;
    const ch = tex.height;

    ctx.clearRect(0, 0, cw, ch);
    ctx.globalCompositeOperation = 'source-over';
    // Moody dark-room veil (slightly softened so silhouettes remain subtly legible)
    ctx.fillStyle = 'rgba(7, 11, 24, 0.84)';
    ctx.fillRect(0, 0, cw, ch);

    const lx = (this.smoothLightX / Math.max(1, viewW)) * cw;
    const ly = (this.smoothLightY / Math.max(1, viewH)) * ch;
    // Noticeably larger flashlight beam so chalkboard & desk stay easy to read
    const outerRadius = Math.max(185, Math.min(cw, ch) * 0.68);

    // Cut out a wide, bright radial beam
    ctx.globalCompositeOperation = 'destination-out';
    const holeGrad = ctx.createRadialGradient(lx, ly, outerRadius * 0.24, lx, ly, outerRadius);
    holeGrad.addColorStop(0, 'rgba(0, 0, 0, 1)');
    holeGrad.addColorStop(0.68, 'rgba(0, 0, 0, 0.96)');
    holeGrad.addColorStop(0.88, 'rgba(0, 0, 0, 0.45)');
    holeGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = holeGrad;
    ctx.beginPath();
    ctx.arc(lx, ly, outerRadius, 0, Math.PI * 2);
    ctx.fill();

    // Brighter warm halogen flashlight glow inside the beam
    ctx.globalCompositeOperation = 'source-over';
    const warmGrad = ctx.createRadialGradient(lx, ly, 6, lx, ly, outerRadius * 0.95);
    warmGrad.addColorStop(0, 'rgba(255, 250, 224, 0.22)');
    warmGrad.addColorStop(0.55, 'rgba(255, 236, 178, 0.09)');
    warmGrad.addColorStop(1, 'rgba(255, 224, 150, 0)');
    ctx.fillStyle = warmGrad;
    ctx.beginPath();
    ctx.arc(lx, ly, outerRadius * 0.95, 0, Math.PI * 2);
    ctx.fill();

    tex.refresh();
  }
}
