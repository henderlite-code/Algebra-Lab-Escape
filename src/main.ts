import Phaser from 'phaser';
import { AudioManager } from './audio';
import { ClassroomScene } from './ClassroomScene';
import { loadSaveRecord, saveEscapeRecord } from './platform';
import { createRunChallenges } from './puzzles';
import {
  ChallengeDefinition,
  ChallengeId,
  ChallengeProgress,
  GameHandle,
  GameHandleState,
  SaveRecord,
  ScreenState,
} from './types';
import { GameUI } from './ui';

const TOTAL_TIME_SECONDS = 12 * 60; // 12:00 countdown

class AlgebraLabGame {
  private phaserGame!: Phaser.Game;
  private scene!: ClassroomScene;
  private ui!: GameUI;
  private audio = new AudioManager();

  private challenges: ChallengeDefinition[] = [];
  private progress = new Map<ChallengeId, ChallengeProgress>();
  private screen: ScreenState = 'title';
  private timeRemaining = TOTAL_TIME_SECONDS;
  private solvedOrderCounter = 0;
  private powerOutage = false;
  private doorUnlocked = false;
  private paused = false;
  private sceneReady = false;
  private variantCounter = 0;
  private saveRecord: SaveRecord = { bestTimeRemaining: 0, bestHonorStars: 0, escapesCount: 0 };

  private lastFrameTs = 0;

  public async boot(): Promise<void> {
    // Hydrate saved record without blocking boot
    loadSaveRecord().then((rec) => {
      this.saveRecord = rec;
    });

    if (document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise<void>((r) => setTimeout(r, 800)),
      ]);
    }

    const uiRoot = document.getElementById('ui-root');
    const gameRoot = document.getElementById('game-root');
    if (!uiRoot || !gameRoot) {
      throw new Error('Missing #game-root or #ui-root container');
    }

    this.initRunData(0);

    this.ui = new GameUI(uiRoot, {
      onStartGame: () => this.startGame(),
      onRestartGame: () => this.restartGame(),
      onToggleAudio: () => this.toggleAudio(),
      onCloseModal: () => this.handleModalClosed(),
      onQuestionProgress: (id, nextIdx) => this.handleQuestionProgress(id, nextIdx),
      onAttemptSuccess: (id) => this.handleChallengeSolved(id),
      onAttemptMistake: (id) => this.handleChallengeMistake(id),
      onTriviaResult: (id, correct) => this.handleTriviaResult(id, correct),
      onKeypadSubmit: (code) => this.handleKeypadSubmit(code),
      onPlayClick: () => this.audio.playClick(),
      onPlayKeypadBeep: () => this.audio.playKeypadBeep(),
    });

    this.scene = new ClassroomScene();
    this.scene.configure(this.challenges, this.progress, {
      onSelectChallenge: (id) => this.openChallenge(id),
      onOpenKeypad: () => this.openKeypad(),
      onOpenNotebook: () => this.openNotebook(),
      onToggleRadio: () => this.cycleRadioTrack(),
      onReady: () => {
        this.sceneReady = true;
        const track = this.audio.getCurrentTrack();
        this.scene.setMusicPlaying(this.audio.isMusicPlaying(), track.shortLabel);
        this.scene.refreshVisualState();
      },
    });

    this.phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: gameRoot,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#25392f',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      },
      scene: [this.scene],
    });

    // Handle WebGL context loss gracefully
    this.phaserGame.canvas?.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    this.registerWindowHandle();
    this.ui.showTitle();
    this.ui.updateHud(this.timeRemaining, this.progress);
    this.ui.updateAudioButton(this.audio.isMuted());

    this.lastFrameTs = performance.now();
    requestAnimationFrame((ts) => this.tick(ts));
  }

  private initRunData(variantIdx: number): void {
    this.challenges = createRunChallenges(variantIdx);
    this.progress = new Map<ChallengeId, ChallengeProgress>();
    for (const ch of this.challenges) {
      this.progress.set(ch.id, {
        id: ch.id,
        solved: false,
        currentQuestionIndex: 0,
        mistakes: 0,
        honorRoll: false,
        codeChar: ch.codeChar,
        solvedOrder: 0,
        triviaAnswered: false,
        triviaCorrect: false,
      });
    }
    this.timeRemaining = TOTAL_TIME_SECONDS;
    this.solvedOrderCounter = 0;
    this.powerOutage = false;
    this.doorUnlocked = false;
    this.paused = false;
  }

  private getEscapeCode(): string {
    return this.challenges
      .slice()
      .sort((a, b) => a.id - b.id)
      .map((c) => c.codeChar.toUpperCase())
      .join('');
  }

  private getSolvedCount(): number {
    let count = 0;
    this.progress.forEach((p) => {
      if (p.solved) count++;
    });
    return count;
  }

  private getHonorCount(): number {
    let count = 0;
    this.progress.forEach((p) => {
      if (p.honorRoll) count++;
    });
    return count;
  }

  private getTriviaBonusCount(): number {
    let count = 0;
    this.progress.forEach((p) => {
      if (p.triviaCorrect) count++;
    });
    return count;
  }

  private startGame(): void {
    this.audio.unlockAndStartMusic();
    this.screen = 'playing';
    this.ui.showGameplay();
    this.ui.setPowerOutageMode(false);
    this.ui.updateHud(this.timeRemaining, this.progress);
    this.ui.updateAudioButton(this.audio.isMuted());
    if (this.sceneReady) {
      this.scene.resetDoorState();
      this.scene.setModalOpen(false);
      this.scene.setPowerOutage(false, false);
      const track = this.audio.getCurrentTrack();
      this.scene.setMusicPlaying(!this.audio.isMuted() && !track.isOff, track.shortLabel);
      this.scene.refreshVisualState();
    }
    this.audio.playChalk();
    this.ui.showToast('Pick any of the 6 chalkboard locks — 3 quick algebra questions each!', 'info', 4000);
  }

  private restartGame(): void {
    this.audio.playClick();
    this.variantCounter++;
    this.initRunData(this.variantCounter);
    this.screen = 'playing';
    this.ui.closeModal(true);
    this.ui.showGameplay();
    this.ui.setPowerOutageMode(false);
    this.ui.updateHud(this.timeRemaining, this.progress);
    if (this.sceneReady) {
      this.scene.resetDoorState();
      this.scene.configure(this.challenges, this.progress, {
        onSelectChallenge: (id) => this.openChallenge(id),
        onOpenKeypad: () => this.openKeypad(),
        onOpenNotebook: () => this.openNotebook(),
        onToggleRadio: () => this.cycleRadioTrack(),
        onReady: () => {},
      });
      this.scene.setModalOpen(false);
      this.scene.setPowerOutage(false, false);
      const track = this.audio.getCurrentTrack();
      this.scene.setMusicPlaying(!this.audio.isMuted() && !track.isOff, track.shortLabel);
      this.scene.refreshVisualState();
    }
    this.ui.showToast('New Algebra Lab locks loaded! Good luck!', 'info', 3200);
  }

  private toggleAudio(): void {
    const muted = this.audio.toggleMute();
    this.ui.updateAudioButton(muted);
    if (this.sceneReady) {
      const track = this.audio.getCurrentTrack();
      this.scene.setMusicPlaying(!muted && !track.isOff, track.shortLabel);
    }
  }

  private cycleRadioTrack(): void {
    const track = this.audio.cycleRadioTrack();
    this.ui.updateAudioButton(this.audio.isMuted());
    if (this.sceneReady) {
      this.scene.setMusicPlaying(!track.isOff && !this.audio.isMuted(), track.shortLabel);
    }
    if (track.isOff) {
      this.ui.showToast('📻 Desk Radio turned off — click again for lo-fi study beats!', 'info', 2600);
    } else {
      this.ui.showToast(`📻 Now Playing: ${track.label}`, 'info', 2800);
    }
  }

  private openChallenge(id: ChallengeId): void {
    if (this.screen !== 'playing') return;
    const ch = this.challenges.find((c) => c.id === id);
    const prog = this.progress.get(id);
    if (!ch || !prog) return;
    this.audio.playChalk();
    if (this.sceneReady) this.scene.setModalOpen(true);
    this.ui.openChallengeModal(ch, prog);
  }

  private openKeypad(): void {
    if (this.screen !== 'playing') return;
    this.audio.playKeypadBeep(680);
    if (this.sceneReady) this.scene.setModalOpen(true);
    this.ui.openKeypadModal(this.challenges, this.progress);
  }

  private openNotebook(): void {
    if (this.screen !== 'playing') return;
    this.audio.playClick();
    if (this.sceneReady) this.scene.setModalOpen(true);
    this.ui.openNotebookModal(this.challenges, this.progress);
  }

  private handleModalClosed(): void {
    if (this.sceneReady) {
      this.scene.setModalOpen(false);
    }
    // Check if the 3rd lock was just completed and power outage should trigger upon returning to the room
    if (this.screen === 'playing' && this.getSolvedCount() >= 3 && !this.powerOutage) {
      window.setTimeout(() => {
        if (this.screen !== 'playing' || this.powerOutage) return;
        this.triggerPowerOutage();
      }, 450);
    }
  }

  private handleQuestionProgress(id: ChallengeId, nextQuestionIndex: number): void {
    const prog = this.progress.get(id);
    if (prog && !prog.solved) {
      prog.currentQuestionIndex = Math.max(prog.currentQuestionIndex, nextQuestionIndex);
    }
    this.audio.playCorrectPizzazz(nextQuestionIndex);
    if (this.sceneReady) {
      this.scene.refreshVisualState();
    }
  }

  private handleChallengeMistake(id: ChallengeId): void {
    const prog = this.progress.get(id);
    if (prog && !prog.solved) {
      prog.mistakes++;
    }
    this.audio.playErrorPuff();
    if (this.sceneReady) {
      this.scene.triggerChalkDust();
    }
    if (navigator.vibrate) {
      try {
        navigator.vibrate(20);
      } catch {
        // ignore
      }
    }
  }

  private handleTriviaResult(id: ChallengeId, correct: boolean): void {
    const prog = this.progress.get(id);
    if (prog && !prog.triviaAnswered) {
      prog.triviaAnswered = true;
      prog.triviaCorrect = correct;
    }
    if (correct) {
      this.audio.playTriviaFanfare();
      if (this.sceneReady) {
        this.scene.triggerCelebrationBurst(undefined, undefined, 32);
      }
    } else {
      this.audio.playClick();
    }
    this.ui.updateHud(this.timeRemaining, this.progress);
  }

  private handleChallengeSolved(id: ChallengeId): void {
    const prog = this.progress.get(id);
    const ch = this.challenges.find((c) => c.id === id);
    if (!prog || prog.solved) return;

    this.solvedOrderCounter++;
    prog.solved = true;
    prog.currentQuestionIndex = ch ? ch.questions.length : 3;
    prog.solvedOrder = this.solvedOrderCounter;
    prog.honorRoll = prog.mistakes === 0;

    if (prog.honorRoll) {
      this.audio.playHonorChime();
    } else {
      this.audio.playStickyPop();
    }

    this.ui.updateHud(this.timeRemaining, this.progress);
    if (this.sceneReady) {
      this.scene.refreshVisualState();
      this.scene.triggerCelebrationBurst(undefined, undefined, 46);
    }

    const solvedTotal = this.getSolvedCount();

    if (solvedTotal === 6) {
      this.ui.showToast(
        `All 6 clues collected! Click the Door Keypad to enter code ${this.getEscapeCode()}!`,
        'success',
        5000
      );
    } else if (prog.honorRoll) {
      this.ui.showToast(
        `Sticky Note #${id} (${prog.codeChar}) added + ⭐ Honor Roll Star earned!`,
        'success',
        3400
      );
    } else {
      this.ui.showToast(
        `Sticky Note #${id} (${prog.codeChar}) added to your desk!`,
        'success',
        3000
      );
    }
  }

  private triggerPowerOutage(): void {
    this.powerOutage = true;
    this.audio.playPowerOutage();
    this.ui.setPowerOutageMode(true);
    if (this.sceneReady) {
      this.scene.setPowerOutage(true, true);
    }
    this.ui.showToast(
      '⚡ POWER OUTAGE! Move your flashlight beam to finish the remaining locks!',
      'alert',
      5200
    );
  }

  private handleKeypadSubmit(code: string): boolean {
    const expected = this.getEscapeCode();
    if (code.trim().toUpperCase() === expected) {
      this.screen = 'victory';
      this.doorUnlocked = true;
      this.audio.playDoorUnlock();
      const honor = this.getHonorCount();
      const triviaCount = this.getTriviaBonusCount();
      this.ui.setPowerOutageMode(false);
      this.ui.showToast('🔓 ACCESS GRANTED! The algebra lab door is unlocking...', 'success', 2600);

      const finishVictory = () => {
        this.audio.playVictory();
        saveEscapeRecord(this.timeRemaining, honor).then((rec) => {
          this.saveRecord = rec;
          this.ui.openVictoryModal(this.timeRemaining, TOTAL_TIME_SECONDS, honor, triviaCount, rec);
        });
      };

      // Let the keypad show ACCESS GRANTED briefly, then close it and animate the door swinging open!
      window.setTimeout(() => {
        if (this.screen !== 'victory') return;
        this.ui.closeModal(true);
        if (this.sceneReady) {
          this.scene.playDoorUnlockAnimation(finishVictory);
        } else {
          finishVictory();
        }
      }, 480);

      return true;
    }

    this.audio.playErrorPuff();
    if (this.sceneReady) {
      this.scene.triggerChalkDust();
    }
    return false;
  }

  private stepSimulation(dtSeconds: number): void {
    if (this.screen !== 'playing' || this.paused) return;
    if (dtSeconds <= 0) return;

    this.timeRemaining = Math.max(0, this.timeRemaining - dtSeconds);
    this.ui.updateHud(this.timeRemaining, this.progress);

    if (this.timeRemaining <= 0) {
      this.screen = 'gameover';
      this.audio.playErrorPuff();
      if (this.sceneReady) this.scene.setModalOpen(true);
      this.ui.openGameOverModal(this.getSolvedCount(), this.getHonorCount());
    }
  }

  private tick(ts: number): void {
    const dt = Math.min(0.1, Math.max(0, (ts - this.lastFrameTs) / 1000));
    this.lastFrameTs = ts;
    this.stepSimulation(dt);
    requestAnimationFrame((nextTs) => this.tick(nextTs));
  }

  private buildStateSnapshot(): GameHandleState {
    const pos = this.sceneReady ? this.scene.getFlashlightPosition() : { x: 640, y: 360 };
    const solvedCount = this.getSolvedCount();
    const honorCount = this.getHonorCount();
    const triviaBonusCount = this.getTriviaBonusCount();
    return {
      screen: this.screen,
      score: solvedCount * 100 + honorCount * 50 + triviaBonusCount * 25,
      lives: 1,
      timeRemaining: Math.round(this.timeRemaining),
      solvedCount,
      honorCount,
      triviaBonusCount,
      powerOutage: this.powerOutage,
      doorUnlocked: this.doorUnlocked,
      activeModal: this.ui?.getActiveModal() ?? null,
      escapeCode: this.getEscapeCode(),
      player: {
        x: pos.x,
        y: pos.y,
        flashlightActive: this.powerOutage,
      },
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    const handle: GameHandle = {
      get state(): GameHandleState {
        return self.buildStateSnapshot();
      },
      sim(seconds: number): void {
        const steps = Math.max(1, Math.ceil(seconds / 0.1));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(stepDt);
        }
      },
      pause(): void {
        self.paused = true;
      },
      resume(): void {
        self.paused = false;
      },
      openChallenge(id: ChallengeId): void {
        self.openChallenge(id);
      },
      openKeypad(): void {
        self.openKeypad();
      },
      openNotebook(): void {
        self.openNotebook();
      },
      closeModal(): void {
        self.ui.closeModal();
      },
    };
    window.game = handle;
  }
}

const app = new AlgebraLabGame();
app.boot().catch((err) => {
  console.error('Failed to boot Algebra Lab Escape:', err);
});
