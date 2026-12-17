import {
  ChallengeDefinition,
  ChallengeId,
  ChallengePayload,
  ChallengeProgress,
  InequalityRule,
  MistakeChallengeData,
  MultipleChoiceChallengeData,
  NumberLineChallengeData,
  OneStepChallengeData,
  SaveRecord,
  SolutionSetChallengeData,
  TileSide,
  TilesChallengeData,
  TypeInChallengeData,
  VocabChallengeData,
} from './types';

export interface UICallbacks {
  onStartGame: () => void;
  onRestartGame: () => void;
  onToggleAudio: () => void;
  onCloseModal: () => void;
  onQuestionProgress: (id: ChallengeId, nextQuestionIndex: number) => void;
  onAttemptSuccess: (id: ChallengeId) => void;
  onAttemptMistake: (id: ChallengeId) => void;
  onTriviaResult: (id: ChallengeId, correct: boolean) => void;
  onKeypadSubmit: (code: string) => boolean;
  onPlayClick: () => void;
  onPlayKeypadBeep: () => void;
}

const PIZZAZZ_CHEERS = [
  '🎉 BRILLIANT!',
  '⚡ ALGEBRA ACE!',
  '🌟 SPOT ON!',
  '🔥 NAILED IT!',
  '🚀 MATH WIZARD!',
  '✨ AWESOME WORK!',
];

export class GameUI {
  private root: HTMLElement;
  private callbacks: UICallbacks;

  private titleOverlay!: HTMLElement;
  private hudBar!: HTMLElement;
  private timerEl!: HTMLElement;
  private progressEl!: HTMLElement;
  private cluesStripEl!: HTMLElement;
  private honorEl!: HTMLElement;
  private audioBtn!: HTMLButtonElement;
  private flashlightBadge!: HTMLElement;
  private toastEl!: HTMLElement;
  private modalBackdrop!: HTMLElement;
  private modalBox!: HTMLElement;
  private chalkFlashEl!: HTMLElement;
  private confettiLayerEl!: HTMLElement;

  private toastTimer: number | null = null;
  private powerOutage = false;
  private activeModalName: string | null = null;
  private keypadBuffer = '';
  private keypadKeyHandler: ((e: KeyboardEvent) => void) | null = null;
  private cheerIndex = 0;

  constructor(root: HTMLElement, callbacks: UICallbacks) {
    this.root = root;
    this.callbacks = callbacks;
    this.buildShell();
  }

  public getActiveModal(): string | null {
    return this.activeModalName;
  }

  private buildShell(): void {
    this.root.innerHTML = `
      <div class="hud-bar hidden" id="hud-bar">
        <div class="hud-left">
          <div class="hud-pill hud-timer" id="hud-timer" aria-label="Time Remaining">⏱ 12:00</div>
          <div class="hud-pill hud-progress" id="hud-progress">0/6 Clues</div>
          <div class="hud-clues-strip" id="hud-clues-strip"></div>
        </div>
        <div class="hud-right">
          <div class="hud-pill hud-flashlight hidden" id="hud-flashlight">🔦 Flashlight ON</div>
          <div class="hud-pill hud-honor" id="hud-honor">★ 0/6</div>
          <button class="hud-btn" id="hud-audio-btn" type="button" aria-label="Toggle Sound">🔊 Sound</button>
        </div>
      </div>

      <div class="toast-banner hidden" id="toast-banner"></div>
      <div class="chalk-puff-overlay hidden" id="chalk-puff-overlay"></div>
      <div class="confetti-layer" id="confetti-layer"></div>

      <div class="title-overlay" id="title-overlay">
        <div class="title-plaque">
          <div class="title-badge">VA SOL 6.PFA.3 &amp; 6.PFA.4</div>
          <h1 class="game-title">ALGEBRA LAB ESCAPE</h1>
          <p class="title-sub">
            The lab door locked after class! Solve all 6 chalkboard algebra locks (3 challenges each) in any order to collect the 6-character escape code before the bell rings.
          </p>
          <div class="title-highlights">
            <span>📝 6 Locks × 3 Questions</span>
            <span>💡 Bonus Math Trivia</span>
            <span>🔦 Power Outage Twist</span>
          </div>
          <button class="primary-btn start-btn" id="start-btn" type="button">ENTER THE LAB</button>
        </div>
      </div>

      <div class="modal-backdrop hidden" id="modal-backdrop">
        <div class="modal-card" id="modal-box" role="dialog" aria-modal="true"></div>
      </div>
    `;

    this.titleOverlay = this.root.querySelector('#title-overlay') as HTMLElement;
    this.hudBar = this.root.querySelector('#hud-bar') as HTMLElement;
    this.timerEl = this.root.querySelector('#hud-timer') as HTMLElement;
    this.progressEl = this.root.querySelector('#hud-progress') as HTMLElement;
    this.cluesStripEl = this.root.querySelector('#hud-clues-strip') as HTMLElement;
    this.honorEl = this.root.querySelector('#hud-honor') as HTMLElement;
    this.audioBtn = this.root.querySelector('#hud-audio-btn') as HTMLButtonElement;
    this.flashlightBadge = this.root.querySelector('#hud-flashlight') as HTMLElement;
    this.toastEl = this.root.querySelector('#toast-banner') as HTMLElement;
    this.modalBackdrop = this.root.querySelector('#modal-backdrop') as HTMLElement;
    this.modalBox = this.root.querySelector('#modal-box') as HTMLElement;
    this.chalkFlashEl = this.root.querySelector('#chalk-puff-overlay') as HTMLElement;
    this.confettiLayerEl = this.root.querySelector('#confetti-layer') as HTMLElement;

    const startBtn = this.root.querySelector('#start-btn') as HTMLButtonElement;
    startBtn.addEventListener('click', () => {
      this.callbacks.onStartGame();
    });

    this.audioBtn.addEventListener('click', () => {
      this.callbacks.onToggleAudio();
    });

    this.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === this.modalBackdrop && this.activeModalName !== 'victory' && this.activeModalName !== 'gameover') {
        this.closeModal();
      }
    });
  }

  public showTitle(): void {
    this.closeModal(true);
    this.titleOverlay.classList.remove('hidden');
    this.hudBar.classList.add('hidden');
  }

  public showGameplay(): void {
    this.titleOverlay.classList.add('hidden');
    this.hudBar.classList.remove('hidden');
  }

  public setPowerOutageMode(active: boolean): void {
    this.powerOutage = active;
    this.root.classList.toggle('power-outage', active);
    this.flashlightBadge.classList.toggle('hidden', !active);
  }

  public updateAudioButton(muted: boolean): void {
    this.audioBtn.textContent = muted ? '🔇 Muted' : '🔊 Sound';
    this.audioBtn.classList.toggle('muted', muted);
  }

  public updateHud(
    timeRemaining: number,
    progress: Map<ChallengeId, ChallengeProgress>
  ): void {
    const mins = Math.floor(Math.max(0, timeRemaining) / 60);
    const secs = Math.floor(Math.max(0, timeRemaining) % 60);
    this.timerEl.textContent = `⏱ ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    this.timerEl.classList.toggle('warn', timeRemaining <= 120 && timeRemaining > 60);
    this.timerEl.classList.toggle('danger', timeRemaining <= 60);

    const list = Array.from(progress.values()).sort((a, b) => a.id - b.id);
    const solved = list.filter((p) => p.solved).length;
    const honor = list.filter((p) => p.honorRoll).length;

    this.progressEl.textContent = `${solved}/6 Clues`;
    this.honorEl.textContent = `★ ${honor}/6`;

    this.cluesStripEl.innerHTML = list
      .map(
        (p) =>
          `<span class="clue-slot ${p.solved ? 'unlocked' : ''}" title="Lock #${p.id}">${p.solved ? p.codeChar : '·'}</span>`
      )
      .join('');
  }

  public showToast(message: string, tone: 'info' | 'success' | 'alert' = 'info', durationMs = 3400): void {
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastEl.textContent = message;
    this.toastEl.className = `toast-banner toast-${tone}`;
    this.toastEl.classList.remove('hidden');
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.add('hidden');
      this.toastTimer = null;
    }, durationMs);
  }

  public triggerChalkMistOverlay(): void {
    this.chalkFlashEl.classList.remove('hidden');
    this.chalkFlashEl.classList.remove('animate');
    void this.chalkFlashEl.offsetWidth;
    this.chalkFlashEl.classList.add('animate');
    window.setTimeout(() => {
      this.chalkFlashEl.classList.add('hidden');
    }, 780);
  }

  public triggerConfettiBurst(count = 32): void {
    const colors = ['#ffe566', '#3ce87b', '#ff7ea8', '#6fd0ff', '#ffb347', '#d4a5ff'];
    const shapes = ['rect', 'star', 'circle'];
    const frag = document.createDocumentFragment();
    const created: HTMLElement[] = [];

    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      const shape = shapes[i % shapes.length];
      el.className = `confetti-piece confetti-${shape}`;
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const dist = 90 + Math.random() * 210;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist - 45;
      const rot = Math.round((Math.random() - 0.5) * 540);
      const dur = 680 + Math.round(Math.random() * 440);
      el.style.setProperty('--dx', `${dx.toFixed(1)}px`);
      el.style.setProperty('--dy', `${dy.toFixed(1)}px`);
      el.style.setProperty('--rot', `${rot}deg`);
      el.style.setProperty('--dur', `${dur}ms`);
      el.style.background = colors[i % colors.length];
      if (shape === 'star') {
        el.textContent = '★';
        el.style.background = 'transparent';
        el.style.color = colors[i % colors.length];
      }
      frag.appendChild(el);
      created.push(el);
    }

    this.confettiLayerEl.appendChild(frag);
    window.setTimeout(() => {
      created.forEach((el) => el.remove());
    }, 1250);
  }

  private pulseModalPizzazz(): void {
    this.modalBox.classList.remove('pizzazz-glow');
    void this.modalBox.offsetWidth;
    this.modalBox.classList.add('pizzazz-glow');
    window.setTimeout(() => {
      this.modalBox.classList.remove('pizzazz-glow');
    }, 750);
  }

  private nextCheer(): string {
    const cheer = PIZZAZZ_CHEERS[this.cheerIndex % PIZZAZZ_CHEERS.length];
    this.cheerIndex++;
    return cheer;
  }

  public closeModal(silent = false): void {
    if (this.keypadKeyHandler) {
      window.removeEventListener('keydown', this.keypadKeyHandler);
      this.keypadKeyHandler = null;
    }
    const wasOpen = this.activeModalName !== null;
    this.activeModalName = null;
    this.modalBackdrop.classList.add('hidden');
    this.modalBox.innerHTML = '';
    if (wasOpen && !silent) {
      this.callbacks.onCloseModal();
    }
  }

  private openModalShell(name: string, html: string, extraClass = ''): void {
    if (this.keypadKeyHandler) {
      window.removeEventListener('keydown', this.keypadKeyHandler);
      this.keypadKeyHandler = null;
    }
    this.activeModalName = name;
    this.modalBox.className = `modal-card ${this.powerOutage ? 'dark-lab' : ''} ${extraClass}`.trim();
    this.modalBox.innerHTML = html;
    this.modalBackdrop.classList.remove('hidden');
  }

  public openChallengeModal(challenge: ChallengeDefinition, progress: ChallengeProgress): void {
    const totalQuestions = challenge.questions.length;
    let qIndex = progress.solved ? totalQuestions : Math.min(progress.currentQuestionIndex, totalQuestions - 1);
    let attemptsOnCurrent = 0;
    let revealedOnCurrent = false;
    let answeredCorrectlyOnCurrent = false;

    const renderShell = () => {
      const isCompleteView = progress.solved || qIndex >= totalQuestions;
      const dotsHtml = challenge.questions
        .map((_, idx) => {
          const done = progress.solved || idx < qIndex;
          const active = !isCompleteView && idx === qIndex;
          return `<span class="q-step-dot ${done ? 'done' : ''} ${active ? 'active' : ''}">${done ? '✓' : idx + 1}</span>`;
        })
        .join('');

      const stepperHtml = !isCompleteView
        ? `
          <div class="q-stepper">
            <span class="q-step-label">Question ${qIndex + 1} of ${totalQuestions}</span>
            <div class="q-step-dots">${dotsHtml}</div>
          </div>
        `
        : '';

      const headerHtml = `
        <div class="modal-header">
          <div>
            <span class="sol-chip">${challenge.solTag}</span>
            <h2 class="modal-title">${challenge.fullTitle}</h2>
          </div>
          <button class="close-btn" id="modal-close-btn" type="button" aria-label="Close">✕</button>
        </div>
        ${stepperHtml}
        <div class="pizzazz-banner hidden" id="pizzazz-banner"></div>
        <div class="modal-body" id="challenge-body"></div>
        <div class="feedback-line hidden" id="challenge-feedback"></div>
      `;

      this.openModalShell(`challenge_${challenge.id}`, headerHtml, 'challenge-modal');
      this.modalBox.querySelector('#modal-close-btn')?.addEventListener('click', () => {
        this.callbacks.onPlayClick();
        this.closeModal();
      });

      const bodyEl = this.modalBox.querySelector('#challenge-body') as HTMLElement;
      const feedbackEl = this.modalBox.querySelector('#challenge-feedback') as HTMLElement;
      const pizzazzEl = this.modalBox.querySelector('#pizzazz-banner') as HTMLElement;

      if (isCompleteView) {
        this.renderLockCompleteAndTrivia(bodyEl, challenge, progress);
        return;
      }

      const currentQuestion = challenge.questions[qIndex];
      attemptsOnCurrent = 0;
      revealedOnCurrent = false;
      answeredCorrectlyOnCurrent = false;

      const showFeedback = (htmlMsg: string, tone: 'err' | 'ok' | 'reveal') => {
        feedbackEl.innerHTML = htmlMsg;
        feedbackEl.className = `feedback-line ${tone}`;
        feedbackEl.classList.remove('hidden');
      };

      const advanceToNext = () => {
        qIndex++;
        if (qIndex < totalQuestions) {
          renderShell();
        } else {
          this.callbacks.onAttemptSuccess(challenge.id);
          renderShell();
        }
      };

      const handleMistake = (question: ChallengePayload) => {
        if (answeredCorrectlyOnCurrent || revealedOnCurrent) return;
        attemptsOnCurrent++;
        this.triggerChalkMistOverlay();
        this.callbacks.onAttemptMistake(challenge.id);

        if (attemptsOnCurrent === 1) {
          // 1st wrong attempt: show helpful hint WITHOUT giving away the answer
          showFeedback(
            `<strong>Chalk dust! (Attempt 1 of 2)</strong> — Try again! <em>Hint:</em> ${question.hint}`,
            'err'
          );
        } else {
          // 2nd wrong attempt: now reveal the answer with brief explanation + Continue button
          revealedOnCurrent = true;
          const nextLabel = qIndex < totalQuestions - 1 ? 'Got It — Next Question →' : 'Got It — Unlock Clue →';
          showFeedback(
            `
              <div class="reveal-box">
                <div class="reveal-tag">💡 Answer Revealed (after 2 attempts)</div>
                <div class="reveal-text">${question.revealAnswer}</div>
                <button type="button" class="primary-btn reveal-continue-btn" id="reveal-continue-btn">${nextLabel}</button>
              </div>
            `,
            'reveal'
          );
          feedbackEl.querySelector('#reveal-continue-btn')?.addEventListener('click', () => {
            this.callbacks.onPlayClick();
            if (qIndex < totalQuestions - 1) {
              this.callbacks.onQuestionProgress(challenge.id, qIndex + 1);
            }
            advanceToNext();
          });
        }
      };

      const handleQuestionSuccess = () => {
        if (answeredCorrectlyOnCurrent || revealedOnCurrent) return;
        answeredCorrectlyOnCurrent = true;

        this.triggerConfettiBurst(qIndex === totalQuestions - 1 ? 42 : 26);
        this.pulseModalPizzazz();

        const cheer = this.nextCheer();
        pizzazzEl.innerHTML = `<span class="pizzazz-badge">${cheer}</span>`;
        pizzazzEl.classList.remove('hidden');

        if (qIndex < totalQuestions - 1) {
          this.callbacks.onQuestionProgress(challenge.id, qIndex + 1);
          showFeedback(
            `
              <div class="ok-next-row">
                <span>Awesome! Ready for Question ${qIndex + 2} of ${totalQuestions}!</span>
                <button type="button" class="primary-btn next-q-btn" id="next-q-btn">Next Question →</button>
              </div>
            `,
            'ok'
          );
          let advanced = false;
          const go = () => {
            if (advanced || this.activeModalName !== `challenge_${challenge.id}`) return;
            advanced = true;
            advanceToNext();
          };
          feedbackEl.querySelector('#next-q-btn')?.addEventListener('click', () => {
            this.callbacks.onPlayClick();
            go();
          });
          window.setTimeout(go, 1250);
        } else {
          showFeedback(
            `<strong>Lock #${challenge.id} Complete!</strong> Unlocking Sticky Note Clue "${challenge.codeChar}"...`,
            'ok'
          );
          window.setTimeout(() => {
            if (this.activeModalName !== `challenge_${challenge.id}`) return;
            advanceToNext();
          }, 900);
        }
      };

      this.renderQuestionPayload(
        bodyEl,
        currentQuestion,
        () => handleQuestionSuccess(),
        () => handleMistake(currentQuestion),
        () => answeredCorrectlyOnCurrent || revealedOnCurrent
      );
    };

    renderShell();
  }

  private renderLockCompleteAndTrivia(
    bodyEl: HTMLElement,
    challenge: ChallengeDefinition,
    progress: ChallengeProgress
  ): void {
    const trivia = challenge.bonusTrivia;
    let selectedTriviaId: string | null = progress.triviaAnswered ? trivia.correctOptionId : null;

    const renderView = () => {
      const honorHtml = progress.honorRoll
        ? `<div class="honor-earned-pill">⭐ Flawless Solve — Honor Roll Badge Earned!</div>`
        : '';

      const triviaOptionsHtml = trivia.options
        .map((opt) => {
          let stateClass = '';
          if (progress.triviaAnswered) {
            if (opt.id === trivia.correctOptionId) stateClass = 'trivia-right';
            else if (opt.id === selectedTriviaId) stateClass = 'trivia-wrong';
          }
          return `
            <button type="button" class="trivia-opt-btn ${stateClass}" data-trivia="${opt.id}" ${
              progress.triviaAnswered ? 'disabled' : ''
            }>
              ${opt.text}
            </button>
          `;
        })
        .join('');

      const triviaResultHtml = progress.triviaAnswered
        ? `
          <div class="trivia-fact-box ${progress.triviaCorrect ? 'correct' : ''}">
            <div class="trivia-fact-head">
              ${progress.triviaCorrect ? '🎊 BONUS +25! Trivia Genius!' : '💡 Cool Math Fact!'}
            </div>
            <p>${trivia.funFact}</p>
          </div>
        `
        : '';

      bodyEl.innerHTML = `
        <div class="lock-unlocked-hero">
          <div class="sticky-preview-badge" style="background:${challenge.stickyColor}">
            <span class="sticky-preview-num">CLUE #${challenge.id}</span>
            <span class="sticky-preview-char">${challenge.codeChar}</span>
          </div>
          <div class="lock-unlocked-copy">
            <h3>Lock #${challenge.id} Unlocked!</h3>
            <p>Sticky note <strong>"${challenge.codeChar}"</strong> has been added to your desk.</p>
            ${honorHtml}
          </div>
        </div>

        <div class="trivia-card">
          <div class="trivia-header-row">
            <span class="trivia-chip">✨ BONUS MATH TRIVIA</span>
            <span class="trivia-sub-tag">${progress.triviaAnswered ? 'Completed' : 'Optional +25 pts'}</span>
          </div>
          <p class="trivia-question">${trivia.question}</p>
          <div class="trivia-options">${triviaOptionsHtml}</div>
          ${triviaResultHtml}
        </div>

        <div class="modal-actions center">
          <button type="button" class="primary-btn" id="back-to-lab-btn">Back to Lab →</button>
        </div>
      `;

      bodyEl.querySelectorAll<HTMLButtonElement>('.trivia-opt-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (progress.triviaAnswered) return;
          const picked = btn.dataset.trivia || '';
          selectedTriviaId = picked;
          const isCorrect = picked === trivia.correctOptionId;
          this.callbacks.onTriviaResult(challenge.id, isCorrect);
          if (isCorrect) {
            this.triggerConfettiBurst(34);
            this.pulseModalPizzazz();
          }
          renderView();
        });
      });

      bodyEl.querySelector('#back-to-lab-btn')?.addEventListener('click', () => {
        this.callbacks.onPlayClick();
        this.closeModal();
      });
    };

    renderView();
  }

  private renderQuestionPayload(
    bodyEl: HTMLElement,
    payload: ChallengePayload,
    onSuccess: () => void,
    onMistake: () => void,
    isLocked: () => boolean
  ): void {
    switch (payload.kind) {
      case 'vocab':
        this.renderVocabChallenge(bodyEl, payload, onSuccess, onMistake, isLocked);
        break;
      case 'tiles':
        this.renderTilesChallenge(bodyEl, payload, onSuccess, onMistake, isLocked);
        break;
      case 'onestep':
        this.renderOneStepChallenge(bodyEl, payload, onSuccess, onMistake, isLocked);
        break;
      case 'mistake':
        this.renderMistakeChallenge(bodyEl, payload, onSuccess, onMistake, isLocked);
        break;
      case 'numberline':
        this.renderNumberLineChallenge(bodyEl, payload, onSuccess, onMistake, isLocked);
        break;
      case 'solutionset':
        this.renderSolutionSetChallenge(bodyEl, payload, onSuccess, onMistake, isLocked);
        break;
      case 'typein':
        this.renderTypeInChallenge(bodyEl, payload, onSuccess, onMistake, isLocked);
        break;
      case 'mcq':
        this.renderMcqChallenge(bodyEl, payload, onSuccess, onMistake, isLocked);
        break;
    }
  }

  private evaluateInequalityRule(raw: string, rule: InequalityRule): boolean {
    const cleaned = raw.trim();
    if (!cleaned) return false;
    const val = Number(cleaned);
    if (!Number.isFinite(val)) return false;
    if (rule.integerOnly && !Number.isInteger(val)) return false;
    switch (rule.op) {
      case '>':
        return val > rule.boundary;
      case '>=':
        return val >= rule.boundary;
      case '<':
        return val < rule.boundary;
      case '<=':
        return val <= rule.boundary;
    }
  }

  private renderTypeInChallenge(
    bodyEl: HTMLElement,
    data: TypeInChallengeData,
    onSuccess: () => void,
    onMistake: () => void,
    isLocked: () => boolean
  ): void {
    bodyEl.innerHTML = `
      <p class="prompt-text">${data.prompt}</p>
      ${data.displayMath ? `<div class="chalk-display">${data.displayMath}</div>` : ''}
      <div class="typein-card">
        <div class="typein-badge">⌨️ TYPE YOUR ANSWER</div>
        <div class="onestep-input-row">
          ${data.inputPrefix ? `<label class="onestep-label" for="typein-input">${data.inputPrefix}</label>` : ''}
          <input
            id="typein-input"
            class="chalk-input typein-input"
            type="text"
            inputmode="${data.inputMode === 'numeric' ? 'decimal' : 'text'}"
            autocomplete="off"
            spellcheck="false"
            placeholder="${data.placeholder ?? 'Type answer...'}"
          />
        </div>
        <div class="typein-hint-tip">Press Enter or tap Submit Answer</div>
      </div>
      <div class="modal-actions">
        <button type="button" class="primary-btn" id="typein-submit">Submit Answer</button>
      </div>
    `;

    const inputEl = bodyEl.querySelector('#typein-input') as HTMLInputElement;
    window.setTimeout(() => {
      inputEl?.focus();
    }, 40);

    const submit = () => {
      if (isLocked()) return;
      const raw = inputEl.value.trim();
      if (!raw) {
        onMistake();
        return;
      }

      let isRight = false;
      if (data.inequalityRule) {
        isRight = this.evaluateInequalityRule(raw, data.inequalityRule);
      } else if (data.acceptedAnswers && data.acceptedAnswers.length > 0) {
        const normalized = raw.toLowerCase().replace(/\s+/g, '');
        isRight = data.acceptedAnswers.some((ans) => ans.toLowerCase().replace(/\s+/g, '') === normalized);
      }

      if (isRight) {
        inputEl.disabled = true;
        onSuccess();
      } else {
        onMistake();
        inputEl.select();
      }
    };

    bodyEl.querySelector('#typein-submit')?.addEventListener('click', submit);
    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submit();
      }
    });
  }

  private renderMcqChallenge(
    bodyEl: HTMLElement,
    data: MultipleChoiceChallengeData,
    onSuccess: () => void,
    onMistake: () => void,
    isLocked: () => boolean
  ): void {
    let selectedId: string | null = null;

    const render = () => {
      bodyEl.innerHTML = `
        <p class="prompt-text">${data.prompt}</p>
        ${data.displayMath ? `<div class="chalk-display">${data.displayMath}</div>` : ''}
        <div class="mcq-list">
          ${data.options
            .map(
              (opt, idx) => `
              <button type="button" class="exp-card mcq-opt ${selectedId === opt.id ? 'selected' : ''}" data-opt="${opt.id}">
                <span class="step-tag">${String.fromCharCode(65 + idx)}</span>
                <span>${opt.text}</span>
              </button>
            `
            )
            .join('')}
        </div>
        <div class="modal-actions">
          <button type="button" class="primary-btn" id="mcq-check">Submit Answer</button>
        </div>
      `;

      bodyEl.querySelectorAll<HTMLButtonElement>('.mcq-opt').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isLocked()) return;
          this.callbacks.onPlayClick();
          selectedId = btn.dataset.opt || null;
          render();
        });
      });

      bodyEl.querySelector('#mcq-check')?.addEventListener('click', () => {
        if (isLocked()) return;
        if (selectedId === data.correctOptionId) {
          onSuccess();
        } else {
          onMistake();
        }
      });
    };

    render();
  }

  private renderVocabChallenge(
    bodyEl: HTMLElement,
    data: VocabChallengeData,
    onSuccess: () => void,
    onMistake: () => void,
    isLocked: () => boolean
  ): void {
    const slots: { key: keyof VocabChallengeData['answers']; label: string }[] = [
      { key: 'variable', label: 'Variable' },
      { key: 'coefficient', label: 'Coefficient' },
      { key: 'constant', label: 'Constant Term' },
      { key: 'expression', label: 'Expression' },
    ];

    const assigned: Record<string, string | null> = {
      variable: null,
      coefficient: null,
      constant: null,
      expression: null,
    };
    let selectedChip: string | null = null;

    const render = () => {
      const usedChips = new Set(Object.values(assigned).filter(Boolean) as string[]);
      bodyEl.innerHTML = `
        <p class="prompt-text">${data.prompt}</p>
        <div class="chalk-display">${data.expression}</div>
        <div class="vocab-bank-label">1. Tap a piece below, then tap its matching label:</div>
        <div class="chip-bank">
          ${data.chips
            .map((chip) => {
              const isUsed = usedChips.has(chip);
              const isSel = selectedChip === chip;
              return `<button type="button" class="math-chip ${isSel ? 'selected' : ''} ${isUsed ? 'used' : ''}" data-chip="${chip}">${chip}</button>`;
            })
            .join('')}
        </div>
        <div class="vocab-grid">
          ${slots
            .map((s) => {
              const val = assigned[s.key];
              return `
                <button type="button" class="vocab-slot ${val ? 'filled' : ''}" data-slot="${s.key}">
                  <span class="vocab-slot-label">${s.label}</span>
                  <span class="vocab-slot-val">${val ?? 'Tap to place'}</span>
                </button>
              `;
            })
            .join('')}
        </div>
        <div class="modal-actions">
          <button type="button" class="secondary-btn" id="vocab-clear">Clear</button>
          <button type="button" class="primary-btn" id="vocab-check">Check Answer</button>
        </div>
      `;

      bodyEl.querySelectorAll<HTMLButtonElement>('.math-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isLocked()) return;
          this.callbacks.onPlayClick();
          const chip = btn.dataset.chip || '';
          selectedChip = selectedChip === chip ? null : chip;
          render();
        });
      });

      bodyEl.querySelectorAll<HTMLButtonElement>('.vocab-slot').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isLocked()) return;
          this.callbacks.onPlayClick();
          const slotKey = btn.dataset.slot || '';
          if (selectedChip) {
            Object.keys(assigned).forEach((k) => {
              if (assigned[k] === selectedChip) assigned[k] = null;
            });
            assigned[slotKey] = selectedChip;
            selectedChip = null;
            render();
          } else if (assigned[slotKey]) {
            assigned[slotKey] = null;
            render();
          }
        });
      });

      bodyEl.querySelector('#vocab-clear')?.addEventListener('click', () => {
        if (isLocked()) return;
        this.callbacks.onPlayClick();
        Object.keys(assigned).forEach((k) => (assigned[k] = null));
        selectedChip = null;
        render();
      });

      bodyEl.querySelector('#vocab-check')?.addEventListener('click', () => {
        if (isLocked()) return;
        const ok =
          assigned.variable === data.answers.variable &&
          assigned.coefficient === data.answers.coefficient &&
          assigned.constant === data.answers.constant &&
          assigned.expression === data.answers.expression;
        if (ok) {
          onSuccess();
        } else {
          onMistake();
        }
      });
    };

    render();
  }

  private renderTileSideSvg(side: TileSide): string {
    const rects: string[] = [];
    let x = 6;
    for (let i = 0; i < side.posX; i++) {
      rects.push(
        `<rect x="${x}" y="8" width="16" height="44" rx="3" fill="#3bb273" stroke="#185c39" stroke-width="1.5"/>
         <text x="${x + 8}" y="34" text-anchor="middle" fill="#fff" font-size="11" font-family="SpaceMono, monospace">x</text>`
      );
      x += 20;
    }
    for (let i = 0; i < side.negX; i++) {
      rects.push(
        `<rect x="${x}" y="8" width="16" height="44" rx="3" fill="#e05252" stroke="#7d1f1f" stroke-width="1.5"/>
         <text x="${x + 8}" y="34" text-anchor="middle" fill="#fff" font-size="10" font-family="SpaceMono, monospace">-x</text>`
      );
      x += 20;
    }
    const unitStartX = x + (x > 6 ? 4 : 0);
    let idx = 0;
    const drawUnit = (pos: boolean) => {
      const col = Math.floor(idx / 3);
      const row = idx % 3;
      const ux = unitStartX + col * 17;
      const uy = 8 + row * 16;
      const fill = pos ? '#f6c844' : '#e05252';
      const stroke = pos ? '#8a6810' : '#7d1f1f';
      const label = pos ? '+1' : '-1';
      rects.push(
        `<rect x="${ux}" y="${uy}" width="14" height="14" rx="2.5" fill="${fill}" stroke="${stroke}" stroke-width="1.3"/>
         <text x="${ux + 7}" y="${uy + 10}" text-anchor="middle" fill="${pos ? '#382905' : '#fff'}" font-size="7.5" font-family="SpaceMono, monospace">${label}</text>`
      );
      idx++;
    };
    for (let i = 0; i < side.posOne; i++) drawUnit(true);
    for (let i = 0; i < side.negOne; i++) drawUnit(false);
    return rects.join('');
  }

  private renderTilesChallenge(
    bodyEl: HTMLElement,
    data: TilesChallengeData,
    onSuccess: () => void,
    onMistake: () => void,
    isLocked: () => boolean
  ): void {
    let selectedId: string | null = null;

    const render = () => {
      bodyEl.innerHTML = `
        <p class="prompt-text">${data.prompt}</p>
        <div class="chalk-display">${data.equation}</div>
        <div class="tile-legend">
          <span><i class="swatch swatch-x"></i> Green bar = +x</span>
          <span><i class="swatch swatch-one"></i> Yellow square = +1</span>
          <span><i class="swatch swatch-neg"></i> Red tile = negative (-1)</span>
        </div>
        <div class="tiles-grid">
          ${data.options
            .map(
              (opt) => `
              <button type="button" class="tile-option-card ${selectedId === opt.id ? 'selected' : ''}" data-opt="${opt.id}">
                <div class="tile-option-title">${opt.label}</div>
                <svg viewBox="0 0 250 62" class="tile-mat-svg" aria-label="${opt.label}">
                  <rect x="2" y="2" width="114" height="58" rx="6" fill="#204235" stroke="#85a898" stroke-width="1.5"/>
                  <text x="125" y="37" text-anchor="middle" fill="#ffe566" font-size="20" font-family="SpaceMono, monospace">=</text>
                  <rect x="134" y="2" width="114" height="58" rx="6" fill="#204235" stroke="#85a898" stroke-width="1.5"/>
                  <g transform="translate(2, 0)">${this.renderTileSideSvg(opt.left)}</g>
                  <g transform="translate(134, 0)">${this.renderTileSideSvg(opt.right)}</g>
                </svg>
              </button>
            `
            )
            .join('')}
        </div>
        <div class="modal-actions">
          <button type="button" class="primary-btn" id="tiles-check">Check Model</button>
        </div>
      `;

      bodyEl.querySelectorAll<HTMLButtonElement>('.tile-option-card').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isLocked()) return;
          this.callbacks.onPlayClick();
          selectedId = btn.dataset.opt || null;
          render();
        });
      });

      bodyEl.querySelector('#tiles-check')?.addEventListener('click', () => {
        if (isLocked()) return;
        if (selectedId === data.correctOptionId) {
          onSuccess();
        } else {
          onMistake();
        }
      });
    };

    render();
  }

  private renderOneStepChallenge(
    bodyEl: HTMLElement,
    data: OneStepChallengeData,
    onSuccess: () => void,
    onMistake: () => void,
    isLocked: () => boolean
  ): void {
    bodyEl.innerHTML = `
      <div class="story-card">🏀 ${data.story}</div>
      <div class="chalk-display">${data.equation}</div>
      <div class="onestep-input-row">
        <label class="onestep-label" for="onestep-input">${data.variable} =</label>
        <input id="onestep-input" class="chalk-input" type="text" inputmode="numeric" autocomplete="off" placeholder="?" />
      </div>
      <div class="quick-pick-label">Type your answer above or tap a quick-pick value:</div>
      <div class="quick-pick-row">
        ${data.quickChoices
          .map((val) => `<button type="button" class="quick-btn" data-val="${val}">${data.variable} = ${val}</button>`)
          .join('')}
      </div>
      <div class="modal-actions">
        <button type="button" class="primary-btn" id="onestep-check">Check Solution</button>
      </div>
    `;

    const inputEl = bodyEl.querySelector('#onestep-input') as HTMLInputElement;
    window.setTimeout(() => inputEl?.focus(), 40);

    bodyEl.querySelectorAll<HTMLButtonElement>('.quick-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (isLocked()) return;
        this.callbacks.onPlayClick();
        inputEl.value = btn.dataset.val || '';
        bodyEl.querySelectorAll('.quick-btn').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
      });
    });

    const submit = () => {
      if (isLocked()) return;
      const raw = inputEl.value.trim();
      const parsed = Number(raw);
      if (raw !== '' && Number.isFinite(parsed) && parsed === data.answer) {
        inputEl.disabled = true;
        onSuccess();
      } else {
        onMistake();
      }
    };

    bodyEl.querySelector('#onestep-check')?.addEventListener('click', submit);
    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submit();
      }
    });
  }

  private renderMistakeChallenge(
    bodyEl: HTMLElement,
    data: MistakeChallengeData,
    onSuccess: () => void,
    onMistake: () => void,
    isLocked: () => boolean
  ): void {
    let selectedStep: number | null = null;
    let selectedExp: string | null = null;

    const render = () => {
      bodyEl.innerHTML = `
        <p class="prompt-text">${data.studentName} tried to solve <strong>${data.equation}</strong>, but made an error. Tap the wrong step AND explain the mistake.</p>
        <div class="mistake-section-label">1. Which step has the mistake?</div>
        <div class="steps-list">
          ${data.steps
            .map(
              (s) => `
              <button type="button" class="step-card ${selectedStep === s.stepNumber ? 'selected' : ''}" data-step="${s.stepNumber}">
                <span class="step-tag">${s.label}</span>
                <span class="step-math">${s.math}</span>
              </button>
            `
            )
            .join('')}
        </div>
        <div class="mistake-section-label">2. What went wrong?</div>
        <div class="exp-list">
          ${data.explanations
            .map(
              (exp) => `
              <button type="button" class="exp-card ${selectedExp === exp.id ? 'selected' : ''}" data-exp="${exp.id}">
                ${exp.text}
              </button>
            `
            )
            .join('')}
        </div>
        <div class="modal-actions">
          <button type="button" class="primary-btn" id="mistake-check">Submit Diagnosis</button>
        </div>
      `;

      bodyEl.querySelectorAll<HTMLButtonElement>('.step-card').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isLocked()) return;
          this.callbacks.onPlayClick();
          selectedStep = Number(btn.dataset.step);
          render();
        });
      });

      bodyEl.querySelectorAll<HTMLButtonElement>('.exp-card').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isLocked()) return;
          this.callbacks.onPlayClick();
          selectedExp = btn.dataset.exp || null;
          render();
        });
      });

      bodyEl.querySelector('#mistake-check')?.addEventListener('click', () => {
        if (isLocked()) return;
        if (selectedStep === data.wrongStepNumber && selectedExp === data.correctExplanationId) {
          onSuccess();
        } else {
          onMistake();
        }
      });
    };

    render();
  }

  private renderNumberLineSvg(data: NumberLineChallengeData): string {
    const padX = 28;
    const width = 460;
    const lineY = 44;
    const span = data.max - data.min;
    const toX = (val: number) => padX + ((val - data.min) / span) * (width - padX * 2);

    const ticks: string[] = [];
    for (let v = data.min; v <= data.max; v++) {
      const tx = toX(v);
      ticks.push(`
        <line x1="${tx}" y1="${lineY - 7}" x2="${tx}" y2="${lineY + 7}" stroke="#dceae3" stroke-width="2"/>
        <text x="${tx}" y="${lineY + 24}" text-anchor="middle" fill="#f2f7f4" font-size="13" font-family="SpaceMono, monospace">${v}</text>
      `);
    }

    const bx = toX(data.boundary);
    const rayEnd = data.direction === 'right' ? width - 10 : 10;
    const arrowHead =
      data.direction === 'right'
        ? `<polygon points="${width - 4},${lineY} ${width - 18},${lineY - 8} ${width - 18},${lineY + 8}" fill="#ffd24c"/>`
        : `<polygon points="4,${lineY} 18,${lineY - 8} 18,${lineY + 8}" fill="#ffd24c"/>`;

    const circleSvg = data.closedCircle
      ? `<circle cx="${bx}" cy="${lineY}" r="8" fill="#ffd24c" stroke="#18362a" stroke-width="2.5"/>`
      : `<circle cx="${bx}" cy="${lineY}" r="8" fill="#18362a" stroke="#ffd24c" stroke-width="3.5"/>`;

    return `
      <svg viewBox="0 0 ${width} 84" class="numberline-svg" aria-label="Inequality number line">
        <line x1="12" y1="${lineY}" x2="${width - 12}" y2="${lineY}" stroke="#9dbab0" stroke-width="3"/>
        ${ticks.join('')}
        <line x1="${bx}" y1="${lineY}" x2="${rayEnd}" y2="${lineY}" stroke="#ffd24c" stroke-width="6" stroke-linecap="round"/>
        ${arrowHead}
        ${circleSvg}
      </svg>
    `;
  }

  private renderNumberLineChallenge(
    bodyEl: HTMLElement,
    data: NumberLineChallengeData,
    onSuccess: () => void,
    onMistake: () => void,
    isLocked: () => boolean
  ): void {
    let selectedId: string | null = null;

    const render = () => {
      bodyEl.innerHTML = `
        <p class="prompt-text">Which inequality matches the number line graph shown on the chalkboard?</p>
        <div class="numberline-frame">
          ${this.renderNumberLineSvg(data)}
        </div>
        <div class="choice-grid-2x2">
          ${data.options
            .map(
              (opt) =>
                `<button type="button" class="ineq-choice ${selectedId === opt.id ? 'selected' : ''}" data-opt="${opt.id}">${opt.text}</button>`
            )
            .join('')}
        </div>
        <div class="modal-actions">
          <button type="button" class="primary-btn" id="nl-check">Check Graph</button>
        </div>
      `;

      bodyEl.querySelectorAll<HTMLButtonElement>('.ineq-choice').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isLocked()) return;
          this.callbacks.onPlayClick();
          selectedId = btn.dataset.opt || null;
          render();
        });
      });

      bodyEl.querySelector('#nl-check')?.addEventListener('click', () => {
        if (isLocked()) return;
        if (selectedId === data.correctOptionId) {
          onSuccess();
        } else {
          onMistake();
        }
      });
    };

    render();
  }

  private renderSolutionSetChallenge(
    bodyEl: HTMLElement,
    data: SolutionSetChallengeData,
    onSuccess: () => void,
    onMistake: () => void,
    isLocked: () => boolean
  ): void {
    const selected = new Set<number>();

    const render = () => {
      bodyEl.innerHTML = `
        <p class="prompt-text">${data.prompt}</p>
        <div class="chalk-display">${data.inequality}</div>
        <div class="solset-grid">
          ${data.candidates
            .map((num) => {
              const checked = selected.has(num);
              return `
                <button type="button" class="solset-tile ${checked ? 'checked' : ''}" data-val="${num}">
                  <span class="solset-check">${checked ? '☑' : '☐'}</span>
                  <span class="solset-num">${num}</span>
                </button>
              `;
            })
            .join('')}
        </div>
        <div class="modal-actions">
          <button type="button" class="primary-btn" id="solset-check">Check Solution Set</button>
        </div>
      `;

      bodyEl.querySelectorAll<HTMLButtonElement>('.solset-tile').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isLocked()) return;
          this.callbacks.onPlayClick();
          const val = Number(btn.dataset.val);
          if (selected.has(val)) selected.delete(val);
          else selected.add(val);
          render();
        });
      });

      bodyEl.querySelector('#solset-check')?.addEventListener('click', () => {
        if (isLocked()) return;
        const chosen = Array.from(selected).sort((a, b) => a - b);
        const expected = [...data.correctValues].sort((a, b) => a - b);
        const match =
          chosen.length === expected.length && chosen.every((v, i) => v === expected[i]);
        if (match) {
          onSuccess();
        } else {
          onMistake();
        }
      });
    };

    render();
  }

  public openNotebookModal(
    challenges: ChallengeDefinition[],
    progress: Map<ChallengeId, ChallengeProgress>
  ): void {
    const honorTotal = Array.from(progress.values()).filter((p) => p.honorRoll).length;
    const triviaTotal = Array.from(progress.values()).filter((p) => p.triviaCorrect).length;

    const rowsHtml = challenges
      .map((ch) => {
        const p = progress.get(ch.id);
        const solved = Boolean(p?.solved);
        const honor = Boolean(p?.honorRoll);
        const qDone = p?.currentQuestionIndex ?? 0;
        const qTotal = ch.questions.length;
        return `
          <div class="nb-row ${solved ? 'solved' : ''}">
            <div class="nb-row-left">
              <span class="nb-lock-num">#${ch.id}</span>
              <div>
                <div class="nb-lock-name">${ch.shortTitle}</div>
                <div class="nb-lock-sol">${ch.solTag} • ${solved ? '3/3 Done' : `${qDone}/${qTotal} Done`}</div>
              </div>
            </div>
            <div class="nb-row-right">
              <span class="nb-clue-pill" style="background:${solved ? ch.stickyColor : '#e5dfd2'}">
                ${solved ? `Clue: ${ch.codeChar}` : 'Locked'}
              </span>
              <span class="nb-star-slot" title="${honor ? 'Honor Roll Flawless Solve!' : 'Solve all 3 questions with 0 mistakes for a star'}">
                ${honor ? '<img src="assets/sprites/honor_star.png" alt="Honor Roll Star" class="nb-star-img" />' : '☆'}
              </span>
            </div>
          </div>
        `;
      })
      .join('');

    this.openModalShell(
      'notebook',
      `
        <div class="modal-header">
          <div>
            <span class="sol-chip">STUDENT LOGBOOK</span>
            <h2 class="modal-title">Honor Roll Notebook (${honorTotal}/6 Stars • ${triviaTotal}/6 Trivia)</h2>
          </div>
          <button class="close-btn" id="modal-close-btn" type="button" aria-label="Close">✕</button>
        </div>
        <p class="prompt-text">Solve all 3 questions in a lock with zero mistakes to earn a shiny Honor Roll gold star sticker!</p>
        <div class="nb-list">${rowsHtml}</div>
      `,
      'notebook-modal'
    );

    this.modalBox.querySelector('#modal-close-btn')?.addEventListener('click', () => {
      this.callbacks.onPlayClick();
      this.closeModal();
    });
  }

  public openKeypadModal(
    challenges: ChallengeDefinition[],
    progress: Map<ChallengeId, ChallengeProgress>
  ): void {
    this.keypadBuffer = '';
    let granted = false;
    const solvedCount = Array.from(progress.values()).filter((p) => p.solved).length;

    const letters = Array.from(
      new Set(
        challenges
          .map((c) => c.codeChar.toUpperCase())
          .filter((ch) => /[A-Z]/.test(ch))
          .concat(['A', 'B', 'L', 'M'])
      )
    ).slice(0, 6);

    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', ...letters];

    const renderKeypad = (feedbackMsg = '', isErr = false) => {
      const slotsHtml = [0, 1, 2, 3, 4, 5]
        .map(
          (i) =>
            `<span class="kp-slot ${this.keypadBuffer[i] ? 'filled' : ''} ${granted ? 'granted' : ''}">${
              this.keypadBuffer[i] ?? '_'
            }</span>`
        )
        .join('');

      const notesHtml = challenges
        .map((ch) => {
          const p = progress.get(ch.id);
          return `
            <span class="kp-note" style="background:${p?.solved ? ch.stickyColor : '#3a4654'}; color:${p?.solved ? '#23180c' : '#9fb0c4'}">
              #${ch.id}: <strong>${p?.solved ? ch.codeChar : '?'}</strong>
            </span>
          `;
        })
        .join('');

      this.openModalShell(
        'keypad',
        `
          <div class="modal-header">
            <div>
              <span class="sol-chip">LAB EXIT DOOR</span>
              <h2 class="modal-title">Enter 6-Character Escape Code</h2>
            </div>
            <button class="close-btn" id="modal-close-btn" type="button" aria-label="Close">✕</button>
          </div>
          <div class="kp-notes-strip">${notesHtml}</div>
          ${
            solvedCount < 6
              ? `<p class="prompt-text">You have ${solvedCount}/6 sticky-note clues. Finish the remaining chalkboard locks or enter the code in order (#1 to #6).</p>`
              : `<p class="prompt-text">All 6 clues collected! Enter clues #1 through #6 in order to unlock the door.</p>`
          }
          <div class="kp-screen ${granted ? 'granted' : ''}">${slotsHtml}</div>
          <div class="kp-grid">
            ${keys
              .map((k) => `<button type="button" class="kp-key" data-key="${k}" ${granted ? 'disabled' : ''}>${k}</button>`)
              .join('')}
          </div>
          <div class="modal-actions">
            <button type="button" class="secondary-btn" id="kp-clear" ${granted ? 'disabled' : ''}>Clear</button>
            <button type="button" class="secondary-btn" id="kp-back" ${granted ? 'disabled' : ''}>⌫ Back</button>
            <button type="button" class="primary-btn" id="kp-submit" ${granted ? 'disabled' : ''}>${
              granted ? 'UNLOCKING...' : 'UNLOCK DOOR'
            }</button>
          </div>
          <div class="feedback-line ${feedbackMsg ? (isErr ? 'err' : 'ok') : 'hidden'}" id="kp-feedback">${feedbackMsg}</div>
        `,
        'keypad-modal'
      );

      this.modalBox.querySelector('#modal-close-btn')?.addEventListener('click', () => {
        if (granted) return;
        this.callbacks.onPlayClick();
        this.closeModal();
      });

      this.modalBox.querySelectorAll<HTMLButtonElement>('.kp-key').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (granted) return;
          const k = btn.dataset.key || '';
          if (this.keypadBuffer.length < 6) {
            this.keypadBuffer += k;
            this.callbacks.onPlayKeypadBeep();
            renderKeypad();
          }
        });
      });

      this.modalBox.querySelector('#kp-clear')?.addEventListener('click', () => {
        if (granted) return;
        this.callbacks.onPlayClick();
        this.keypadBuffer = '';
        renderKeypad();
      });

      this.modalBox.querySelector('#kp-back')?.addEventListener('click', () => {
        if (granted) return;
        this.callbacks.onPlayClick();
        this.keypadBuffer = this.keypadBuffer.slice(0, -1);
        renderKeypad();
      });

      const attemptUnlock = () => {
        if (granted) return;
        if (this.keypadBuffer.length < 6) {
          renderKeypad('Enter all 6 characters (#1 through #6)!', true);
          return;
        }
        const ok = this.callbacks.onKeypadSubmit(this.keypadBuffer);
        if (ok) {
          granted = true;
          this.triggerConfettiBurst(36);
          renderKeypad('🔓 ACCESS GRANTED! Door latch opening...', false);
        } else {
          this.triggerChalkMistOverlay();
          renderKeypad('Incorrect code! Check your sticky notes from #1 to #6.', true);
        }
      };

      this.modalBox.querySelector('#kp-submit')?.addEventListener('click', attemptUnlock);

      this.keypadKeyHandler = (e: KeyboardEvent) => {
        if (this.activeModalName !== 'keypad' || granted) return;
        if (/^[a-zA-Z0-9]$/.test(e.key)) {
          if (this.keypadBuffer.length < 6) {
            this.keypadBuffer += e.key.toUpperCase();
            this.callbacks.onPlayKeypadBeep();
            renderKeypad();
          }
        } else if (e.key === 'Backspace') {
          this.keypadBuffer = this.keypadBuffer.slice(0, -1);
          renderKeypad();
        } else if (e.key === 'Enter') {
          attemptUnlock();
        }
      };
      window.addEventListener('keydown', this.keypadKeyHandler);
    };

    renderKeypad();
  }

  public openVictoryModal(
    timeRemaining: number,
    totalDuration: number,
    honorCount: number,
    triviaCount: number,
    record: SaveRecord
  ): void {
    const elapsed = Math.max(0, totalDuration - timeRemaining);
    const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

    const starsHtml = Array.from({ length: 6 }, (_, i) =>
      i < honorCount
        ? `<img src="assets/sprites/honor_star.png" alt="Star" class="victory-star" />`
        : `<span class="victory-star-empty">☆</span>`
    ).join('');

    this.triggerConfettiBurst(48);

    this.openModalShell(
      'victory',
      `
        <div class="victory-header">
          <div class="sol-chip">DOOR UNLOCKED!</div>
          <h2 class="victory-title">YOU ESCAPED THE ALGEBRA LAB!</h2>
          <p class="prompt-text">Brilliant math teamwork! You cracked all 18 algebra challenges and unlocked the door!</p>
        </div>
        <div class="victory-stars-row">${starsHtml}</div>
        <div class="victory-stats">
          <div class="v-stat"><span>Escape Time</span><strong>${fmt(elapsed)}</strong></div>
          <div class="v-stat"><span>Time Left</span><strong>${fmt(timeRemaining)}</strong></div>
          <div class="v-stat"><span>Honor Badges</span><strong>${honorCount} / 6</strong></div>
          <div class="v-stat"><span>Bonus Trivia</span><strong>${triviaCount} / 6</strong></div>
          <div class="v-stat full-span"><span>Total Escapes</span><strong>${Math.max(1, record.escapesCount)}</strong></div>
        </div>
        <div class="modal-actions center">
          <button type="button" class="primary-btn start-btn" id="play-again-btn">PLAY AGAIN</button>
        </div>
      `,
      'victory-modal'
    );

    this.modalBox.querySelector('#play-again-btn')?.addEventListener('click', () => {
      this.callbacks.onRestartGame();
    });
  }

  public openGameOverModal(solvedCount: number, honorCount: number): void {
    this.openModalShell(
      'gameover',
      `
        <div class="victory-header">
          <div class="sol-chip">TIME'S UP</div>
          <h2 class="victory-title">THE SCHOOL BELL RANG!</h2>
          <p class="prompt-text">You solved ${solvedCount} of 6 locks and earned ${honorCount} Honor Roll stars. Ready for another try?</p>
        </div>
        <div class="modal-actions center">
          <button type="button" class="primary-btn start-btn" id="retry-btn">TRY AGAIN</button>
        </div>
      `,
      'victory-modal'
    );

    this.modalBox.querySelector('#retry-btn')?.addEventListener('click', () => {
      this.callbacks.onRestartGame();
    });
  }
}
