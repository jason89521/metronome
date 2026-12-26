import { ChordCycleRunner } from '../lib/chordCycle';
import {
  areChordTrainerConfigsEqual,
  type BeatAccent,
  cloneTimerSettings,
  cloneTrainerSettings,
  getPomodoroSegmentLabel,
  getTimerTotalSeconds,
  type KeyMovement,
  MAX_BPM,
  type Subdivision,
  type TimerMode,
  type TimerSettings,
  type TrainerSettings,
} from '../types/metronome';
import { triggerMetronomeSound } from './soundSynth';

export interface EngineConfig {
  bpm: number;
  beatsPerBar: number;
  accents: BeatAccent[];
  subdivision: Subdivision;
  volume: number;
  muted: boolean;
  trainer: TrainerSettings;
  timer: TimerSettings;
}

export interface ChordCycleStatus {
  enabled: boolean;
  currentChords: string[];
  activeChordIndex: number;
  beatIndexInChord: number;
  totalBeatsInChord: number;
  countIn: boolean;
  currentMovement: KeyMovement;
}

export interface TimerStatus {
  mode: TimerMode;
  remainingSeconds?: number;
  currentBar?: number;
  totalBars?: number;
}

export type TrainerPhase =
  | 'off'
  | 'tempo-practice'
  | 'tempo-final'
  | 'tempo-rest'
  | 'tempo-countin'
  | 'tempo-done'
  | 'mute-play'
  | 'mute-silent'
  | 'pomodoro-practice'
  | 'pomodoro-rest'
  | 'pomodoro-countin';

export interface TrainerStatus {
  phase: TrainerPhase;
  remainingSeconds?: number;
  nextBpm?: number;
  targetBpm?: number;
  currentBar?: number;
  totalBars?: number;
  segmentIndex?: number;
  totalSegments?: number;
  roundIndex?: number;
  totalRounds?: number;
  segmentLabel?: string;
}

export interface BeatTickEvent {
  beatIndex: number | null; // null during silent mute bar or silent rest
  subBeatIndex: number;
}

export interface EngineCallbacks {
  onTick: (event: BeatTickEvent) => void;
  onBpmChange?: (bpm: number) => void;
  onTrainerStatus?: (status: TrainerStatus) => void;
  onTrainerComplete?: () => void;
  onTimerStatus?: (status: TimerStatus) => void;
  onTimerComplete?: () => void;
  onChordCycleStatus?: (status: ChordCycleStatus | null) => void;
}

interface ScheduledVisualEvent {
  time: number;
  beatIndex: number | null;
  subBeatIndex: number;
  bpmChange?: number;
  trainerPhase: TrainerPhase;
  phaseEndTime?: number;
  nextBpm?: number;
  targetBpm?: number;
  currentBar?: number;
  totalBars?: number;
  segmentIndex?: number;
  totalSegments?: number;
  roundIndex?: number;
  totalRounds?: number;
  segmentLabel?: string;
  timerMode: TimerMode;
  timerEndTime?: number;
  timerCurrentBar?: number;
  timerTotalBars?: number;
  chordStatus: ChordCycleStatus | null;
}

interface ActiveUiPhase {
  phase: TrainerPhase;
  phaseEndTime?: number;
  nextBpm?: number;
  targetBpm?: number;
  currentBar?: number;
  totalBars?: number;
  segmentIndex?: number;
  totalSegments?: number;
  roundIndex?: number;
  totalRounds?: number;
  segmentLabel?: string;
}

interface ActiveUiTimer {
  mode: TimerMode;
  endTime?: number;
  currentBar?: number;
  totalBars?: number;
}

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_SEC = 0.1;

function areStatusesEqual(a: TrainerStatus | null, b: TrainerStatus): boolean {
  if (!a) return false;
  return (
    a.phase === b.phase &&
    a.remainingSeconds === b.remainingSeconds &&
    a.nextBpm === b.nextBpm &&
    a.targetBpm === b.targetBpm &&
    a.currentBar === b.currentBar &&
    a.totalBars === b.totalBars &&
    a.segmentIndex === b.segmentIndex &&
    a.totalSegments === b.totalSegments &&
    a.roundIndex === b.roundIndex &&
    a.totalRounds === b.totalRounds &&
    a.segmentLabel === b.segmentLabel
  );
}

function areTimerStatusesEqual(a: TimerStatus | null, b: TimerStatus): boolean {
  if (!a) return false;
  return (
    a.mode === b.mode &&
    a.remainingSeconds === b.remainingSeconds &&
    a.currentBar === b.currentBar &&
    a.totalBars === b.totalBars
  );
}

function areStringArraysEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function areChordStatusesEqual(a: ChordCycleStatus | null, b: ChordCycleStatus | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.enabled === b.enabled &&
    a.activeChordIndex === b.activeChordIndex &&
    a.beatIndexInChord === b.beatIndexInChord &&
    a.totalBeatsInChord === b.totalBeatsInChord &&
    a.countIn === b.countIn &&
    a.currentMovement === b.currentMovement &&
    areStringArraysEqual(a.currentChords, b.currentChords)
  );
}

export class MetronomeEngine {
  private ctx: AudioContext | null = null;
  private isPlaying = false;
  private config: EngineConfig;
  private lastExternalBpm: number;
  private callbacks: EngineCallbacks;

  private currentBeat = 0;
  private currentSubBeat = 0;
  private nextNoteTime = 0;
  private timerId: number | null = null;
  private rafId: number | null = null;
  private visualQueue: ScheduledVisualEvent[] = [];

  // Tempo trainer runtime state
  private tempoPhase: 'practice' | 'rest' | 'countin' | 'done' = 'practice';
  private tempoPhaseStartTime = 0;
  private tempoPhaseEndTime = 0;
  private tempoCountInStartTime = 0;
  private tempoPendingNextBpm = 80;
  private pendingBpmChange: number | null = null;
  private trainerStopAtTime: number | null = null;

  // Mute trainer runtime state
  private mutePhase: 'play' | 'silent' = 'play';
  private muteBarIndex = 0;

  // Pomodoro trainer runtime state
  private pomodoroPhase: 'practice' | 'rest' | 'countin' = 'practice';
  private pomodoroPhaseStartTime = 0;
  private pomodoroPhaseEndTime = 0;
  private pomodoroSegmentIndex = 0;
  private pomodoroRoundIndex = 1;
  private pomodoroNextSegmentIndex = 0;
  private pomodoroNextRoundIndex = 1;

  // Timer runtime state
  private timerBarsCompleted = 0;
  private timerStartTime = 0;
  private timerEndTime = 0;
  private timerStopAtTime: number | null = null;

  // Chord cycle runtime state
  private chordRunner: ChordCycleRunner;
  private chordBeatsElapsed = 0;
  private chordHalfSlot: 0 | 1 = 0;
  private chordInCountIn = false;
  private lastEmittedChordStatus: ChordCycleStatus | null = null;

  // UI phase state for live countdowns without jitter
  private uiPhase: ActiveUiPhase = { phase: 'off' };
  private lastEmittedStatus: TrainerStatus | null = null;
  private uiTimer: ActiveUiTimer = { mode: 'off' };
  private lastEmittedTimerStatus: TimerStatus | null = null;

  constructor(config: EngineConfig, callbacks: EngineCallbacks) {
    this.config = {
      ...config,
      accents: [...config.accents],
      trainer: cloneTrainerSettings(config.trainer),
      timer: cloneTimerSettings(config.timer),
    };
    this.chordRunner = new ChordCycleRunner(this.config.trainer.chord);
    this.lastExternalBpm = config.bpm;
    this.callbacks = callbacks;
  }

  public updateConfig(next: EngineConfig): void {
    const prevBeats = this.config.beatsPerBar;
    const prevSub = this.config.subdivision;
    const prevMode = this.config.trainer.mode;
    const prevTimerMode = this.config.timer.mode;
    const prevChordConfig = this.config.trainer.chord;

    // Preserve engine's internal BPM bump during the lookahead window unless user changed BPM externally
    const bpmChangedExternally = next.bpm !== this.lastExternalBpm;
    const effectiveBpm = bpmChangedExternally ? next.bpm : this.config.bpm;
    this.lastExternalBpm = next.bpm;

    this.config = {
      ...next,
      bpm: effectiveBpm,
      accents: [...next.accents],
      trainer: cloneTrainerSettings(next.trainer),
      timer: cloneTimerSettings(next.timer),
    };

    if (this.currentBeat >= next.beatsPerBar || prevBeats !== next.beatsPerBar) {
      this.currentBeat = this.currentBeat % next.beatsPerBar;
    }
    if (this.currentSubBeat >= next.subdivision || prevSub !== next.subdivision) {
      this.currentSubBeat = 0;
    }

    const chordActiveChanged = (prevMode === 'chord') !== (this.config.trainer.mode === 'chord');
    const chordConfigChanged = !areChordTrainerConfigsEqual(
      prevChordConfig,
      this.config.trainer.chord,
    );

    if (!this.isPlaying || !this.ctx) {
      if (chordActiveChanged || chordConfigChanged) {
        this.initChordCycleState();
      }
      return;
    }

    const now = this.ctx.currentTime;

    // Handle live timer config changes without interrupting playback
    if (prevTimerMode !== next.timer.mode) {
      this.timerStopAtTime = null;
      this.initTimerState(now);
      if (
        next.timer.mode === 'time' &&
        next.trainer.mode === 'tempo' &&
        this.tempoPhase === 'rest' &&
        this.timerEndTime <= this.tempoCountInStartTime + 0.001
      ) {
        this.timerStopAtTime = Math.max(now, this.timerEndTime);
      }
      this.emitTimerStatus(this.buildTimerStatus(now));
    } else if (next.timer.mode === 'time') {
      this.timerEndTime = this.timerStartTime + getTimerTotalSeconds(next.timer);
      this.uiTimer = {
        mode: 'time',
        endTime: this.timerEndTime,
      };
      if (next.trainer.mode === 'tempo' && this.tempoPhase === 'rest') {
        if (this.timerEndTime <= this.tempoCountInStartTime + 0.001) {
          this.timerStopAtTime = Math.max(now, this.timerEndTime);
        } else {
          this.timerStopAtTime = null;
        }
      } else if (
        this.timerStopAtTime !== null &&
        this.timerEndTime > this.timerStopAtTime + 0.001
      ) {
        this.timerStopAtTime = null;
      }
      this.emitTimerStatus(this.buildTimerStatus(now));
    } else if (next.timer.mode === 'bars') {
      this.uiTimer = {
        mode: 'bars',
        currentBar: Math.min(this.timerBarsCompleted + 1, next.timer.bars),
        totalBars: next.timer.bars,
      };
      if (this.timerStopAtTime !== null && this.timerBarsCompleted < next.timer.bars) {
        this.timerStopAtTime = null;
      }
      this.emitTimerStatus(this.buildTimerStatus(now));
    }

    if (prevMode !== next.trainer.mode) {
      // If we were waiting in a long silent rest, pull scheduling back immediately
      if (this.nextNoteTime > now + 0.2) {
        this.nextNoteTime = now + 0.04;
        this.currentBeat = 0;
        this.currentSubBeat = 0;
        this.visualQueue = [];
      }
      this.initTrainerState(this.nextNoteTime);
      this.initChordCycleState();
      this.emitTrainerStatus(this.buildStatusFromUiPhase(now));
      const nextChordStatus = this.buildScheduledChordStatus();
      for (const ev of this.visualQueue) {
        ev.chordStatus = nextChordStatus;
      }
      this.emitChordCycleStatus(nextChordStatus);
      return;
    }

    if (this.config.trainer.mode === 'chord') {
      if (chordConfigChanged) {
        this.initChordCycleState();
        const nextChordStatus = this.buildScheduledChordStatus();
        for (const ev of this.visualQueue) {
          ev.chordStatus = nextChordStatus;
        }
        this.emitChordCycleStatus(nextChordStatus);
      } else if (prevBeats !== next.beatsPerBar) {
        const total = this.getCurrentChordTotalBeats();
        if (this.chordBeatsElapsed >= total) {
          this.chordBeatsElapsed = 0;
        }
      }
      return;
    }

    if (next.trainer.mode === 'tempo') {
      if (this.tempoPhase === 'practice') {
        if (this.isAtTargetBpm() && !next.trainer.tempo.stopAtTarget) {
          this.tempoPhase = 'done';
          this.trainerStopAtTime = null;
          this.uiPhase = {
            phase: 'tempo-done',
            targetBpm: next.trainer.tempo.targetBpm,
          };
          this.emitTrainerStatus(this.buildStatusFromUiPhase(now));
        } else {
          this.tempoPhaseEndTime = this.tempoPhaseStartTime + this.getPracticeSeconds();
          if (
            this.trainerStopAtTime !== null &&
            (!next.trainer.tempo.stopAtTarget ||
              !this.isAtTargetBpm() ||
              this.tempoPhaseEndTime > this.trainerStopAtTime + 0.001)
          ) {
            this.trainerStopAtTime = null;
          }
          const isFinal = this.isAtTargetBpm() && next.trainer.tempo.stopAtTarget;
          this.uiPhase = {
            phase: isFinal ? 'tempo-final' : 'tempo-practice',
            phaseEndTime: this.tempoPhaseEndTime,
            nextBpm: isFinal ? undefined : this.computeNextBpm(),
            targetBpm: next.trainer.tempo.targetBpm,
          };
          this.emitTrainerStatus(this.buildStatusFromUiPhase(now));
        }
      } else if (
        this.tempoPhase === 'done' &&
        (!this.isAtTargetBpm() || next.trainer.tempo.stopAtTarget)
      ) {
        this.tempoPhase = 'practice';
        this.tempoPhaseStartTime = now;
        this.tempoPhaseEndTime = now + this.getPracticeSeconds();
        const isFinal = this.isAtTargetBpm() && next.trainer.tempo.stopAtTarget;
        this.uiPhase = {
          phase: isFinal ? 'tempo-final' : 'tempo-practice',
          phaseEndTime: this.tempoPhaseEndTime,
          nextBpm: isFinal ? undefined : this.computeNextBpm(),
          targetBpm: next.trainer.tempo.targetBpm,
        };
        this.emitTrainerStatus(this.buildStatusFromUiPhase(now));
      }
    } else if (next.trainer.mode === 'mute') {
      if (this.mutePhase === 'play' && this.muteBarIndex >= next.trainer.mute.playBars) {
        this.mutePhase = 'silent';
        this.muteBarIndex = 0;
      } else if (this.mutePhase === 'silent' && this.muteBarIndex >= next.trainer.mute.muteBars) {
        this.mutePhase = 'play';
        this.muteBarIndex = 0;
      }
    } else if (next.trainer.mode === 'pomodoro') {
      const pomo = next.trainer.pomodoro;
      const totalSegments = Math.max(1, pomo.labels.length);
      this.pomodoroSegmentIndex = Math.min(this.pomodoroSegmentIndex, totalSegments - 1);
      this.pomodoroNextSegmentIndex = Math.min(this.pomodoroNextSegmentIndex, totalSegments - 1);
      if (!pomo.infinite && this.pomodoroRoundIndex > pomo.rounds) {
        this.pomodoroRoundIndex = pomo.rounds;
      }
      if (!pomo.infinite && this.pomodoroNextRoundIndex > pomo.rounds) {
        this.pomodoroNextRoundIndex = pomo.rounds;
      }

      if (this.pomodoroPhase === 'practice') {
        this.pomodoroPhaseEndTime = this.pomodoroPhaseStartTime + this.getPomodoroPracticeSeconds();
        if (
          this.trainerStopAtTime !== null &&
          (this.computeNextPomodoroStep() !== null ||
            this.pomodoroPhaseEndTime > this.trainerStopAtTime + 0.001)
        ) {
          this.trainerStopAtTime = null;
        }
        const label = getPomodoroSegmentLabel(pomo.labels, this.pomodoroSegmentIndex);
        const totalRounds = pomo.infinite ? undefined : pomo.rounds;
        for (const ev of this.visualQueue) {
          if (ev.trainerPhase === 'pomodoro-practice') {
            ev.phaseEndTime = this.pomodoroPhaseEndTime;
            ev.segmentIndex = this.pomodoroSegmentIndex;
            ev.totalSegments = totalSegments;
            ev.roundIndex = this.pomodoroRoundIndex;
            ev.totalRounds = totalRounds;
            ev.segmentLabel = label;
          }
        }
        this.uiPhase = this.buildPomodoroUiPhase();
        this.emitTrainerStatus(this.buildStatusFromUiPhase(now));
      } else if (this.pomodoroPhase === 'rest') {
        const restSec = this.getPomodoroRestSeconds();
        if (restSec <= 0) {
          // Rest removed while resting: jump straight to next practice segment without stopping
          this.pomodoroPhase = 'practice';
          this.pomodoroSegmentIndex = this.pomodoroNextSegmentIndex;
          this.pomodoroRoundIndex = this.pomodoroNextRoundIndex;
          this.nextNoteTime = now + 0.04;
          this.currentBeat = 0;
          this.currentSubBeat = 0;
          this.visualQueue = [];
          this.pomodoroPhaseStartTime = this.nextNoteTime;
          this.pomodoroPhaseEndTime = this.nextNoteTime + this.getPomodoroPracticeSeconds();
        } else {
          const oneBarSec = (60.0 / this.config.bpm) * this.config.beatsPerBar;
          const newRestEnd = this.pomodoroPhaseStartTime + Math.max(restSec, oneBarSec);
          const newCountInStart = Math.max(now + 0.04, newRestEnd - oneBarSec);
          this.nextNoteTime = newCountInStart;
          this.pomodoroPhaseEndTime = newCountInStart + oneBarSec;
        }
        this.uiPhase = this.buildPomodoroUiPhase();
        this.emitTrainerStatus(this.buildStatusFromUiPhase(now));
      } else if (this.pomodoroPhase === 'countin') {
        const label = getPomodoroSegmentLabel(pomo.labels, this.pomodoroSegmentIndex);
        const totalRounds = pomo.infinite ? undefined : pomo.rounds;
        for (const ev of this.visualQueue) {
          if (ev.trainerPhase === 'pomodoro-countin') {
            ev.segmentIndex = this.pomodoroSegmentIndex;
            ev.totalSegments = totalSegments;
            ev.roundIndex = this.pomodoroRoundIndex;
            ev.totalRounds = totalRounds;
            ev.segmentLabel = label;
          }
        }
        this.uiPhase = this.buildPomodoroUiPhase();
        this.emitTrainerStatus(this.buildStatusFromUiPhase(now));
      }
    }
  }

  private getPracticeSeconds(): number {
    const { practiceDuration, practiceUnit } = this.config.trainer.tempo;
    return practiceDuration * (practiceUnit === 'min' ? 60 : 1);
  }

  private getRestSeconds(): number {
    const { restDuration, restUnit } = this.config.trainer.tempo;
    return restDuration * (restUnit === 'min' ? 60 : 1);
  }

  private getPomodoroPracticeSeconds(): number {
    const { practiceDuration, practiceUnit } = this.config.trainer.pomodoro;
    return practiceDuration * (practiceUnit === 'min' ? 60 : 1);
  }

  private getPomodoroRestSeconds(): number {
    const { restDuration, restUnit } = this.config.trainer.pomodoro;
    return restDuration * (restUnit === 'min' ? 60 : 1);
  }

  private computeNextPomodoroStep(): { segmentIndex: number; roundIndex: number } | null {
    const pomo = this.config.trainer.pomodoro;
    const totalSegments = Math.max(1, pomo.labels.length);
    if (this.pomodoroSegmentIndex + 1 < totalSegments) {
      return {
        segmentIndex: this.pomodoroSegmentIndex + 1,
        roundIndex: this.pomodoroRoundIndex,
      };
    }
    if (pomo.infinite || this.pomodoroRoundIndex < pomo.rounds) {
      return {
        segmentIndex: 0,
        roundIndex: this.pomodoroRoundIndex + 1,
      };
    }
    return null;
  }

  private buildPomodoroUiPhase(): ActiveUiPhase {
    const pomo = this.config.trainer.pomodoro;
    const totalSegments = Math.max(1, pomo.labels.length);
    const totalRounds = pomo.infinite ? undefined : pomo.rounds;

    if (this.pomodoroPhase === 'rest') {
      const idx = Math.min(this.pomodoroNextSegmentIndex, totalSegments - 1);
      return {
        phase: 'pomodoro-rest',
        phaseEndTime: this.pomodoroPhaseEndTime,
        segmentIndex: idx,
        totalSegments,
        roundIndex: this.pomodoroNextRoundIndex,
        totalRounds,
        segmentLabel: getPomodoroSegmentLabel(pomo.labels, idx),
      };
    }

    const idx = Math.min(this.pomodoroSegmentIndex, totalSegments - 1);
    if (this.pomodoroPhase === 'countin') {
      return {
        phase: 'pomodoro-countin',
        segmentIndex: idx,
        totalSegments,
        roundIndex: this.pomodoroRoundIndex,
        totalRounds,
        segmentLabel: getPomodoroSegmentLabel(pomo.labels, idx),
      };
    }

    return {
      phase: 'pomodoro-practice',
      phaseEndTime: this.pomodoroPhaseEndTime,
      segmentIndex: idx,
      totalSegments,
      roundIndex: this.pomodoroRoundIndex,
      totalRounds,
      segmentLabel: getPomodoroSegmentLabel(pomo.labels, idx),
    };
  }

  private isAtTargetBpm(): boolean {
    const cap = Math.min(MAX_BPM, this.config.trainer.tempo.targetBpm);
    return this.config.bpm >= cap;
  }

  private computeNextBpm(): number {
    const { bpmStep, targetBpm } = this.config.trainer.tempo;
    const cap = Math.min(MAX_BPM, targetBpm);
    if (this.config.bpm >= cap) return this.config.bpm;
    return Math.min(cap, this.config.bpm + bpmStep);
  }

  private getPendingAutoStop(): { time: number; reason: 'timer' | 'trainer' } | null {
    if (this.timerStopAtTime === null && this.trainerStopAtTime === null) return null;
    if (this.timerStopAtTime !== null && this.trainerStopAtTime !== null) {
      return this.timerStopAtTime <= this.trainerStopAtTime
        ? { time: this.timerStopAtTime, reason: 'timer' }
        : { time: this.trainerStopAtTime, reason: 'trainer' };
    }
    if (this.timerStopAtTime !== null) {
      return { time: this.timerStopAtTime, reason: 'timer' };
    }
    return { time: this.trainerStopAtTime as number, reason: 'trainer' };
  }

  private initTrainerState(startTime: number): void {
    this.pendingBpmChange = null;
    this.trainerStopAtTime = null;
    this.mutePhase = 'play';
    this.muteBarIndex = 0;

    if (this.config.trainer.mode === 'tempo') {
      if (this.isAtTargetBpm() && !this.config.trainer.tempo.stopAtTarget) {
        this.tempoPhase = 'done';
        this.uiPhase = {
          phase: 'tempo-done',
          targetBpm: this.config.trainer.tempo.targetBpm,
        };
      } else {
        this.tempoPhase = 'practice';
        this.tempoPhaseStartTime = startTime;
        this.tempoPhaseEndTime = startTime + this.getPracticeSeconds();
        const isFinal = this.isAtTargetBpm() && this.config.trainer.tempo.stopAtTarget;
        this.uiPhase = {
          phase: isFinal ? 'tempo-final' : 'tempo-practice',
          phaseEndTime: this.tempoPhaseEndTime,
          nextBpm: isFinal ? undefined : this.computeNextBpm(),
          targetBpm: this.config.trainer.tempo.targetBpm,
        };
      }
    } else if (this.config.trainer.mode === 'mute') {
      this.uiPhase = {
        phase: 'mute-play',
        currentBar: 1,
        totalBars: this.config.trainer.mute.playBars,
      };
    } else if (this.config.trainer.mode === 'pomodoro') {
      this.pomodoroPhase = 'practice';
      this.pomodoroSegmentIndex = 0;
      this.pomodoroRoundIndex = 1;
      this.pomodoroNextSegmentIndex = 0;
      this.pomodoroNextRoundIndex = 1;
      this.pomodoroPhaseStartTime = startTime;
      this.pomodoroPhaseEndTime = startTime + this.getPomodoroPracticeSeconds();
      this.uiPhase = this.buildPomodoroUiPhase();
    } else {
      this.uiPhase = { phase: 'off' };
    }
  }

  private initChordCycleState(): void {
    this.chordBeatsElapsed = 0;
    this.chordHalfSlot = 0;
    this.chordInCountIn =
      this.config.trainer.mode === 'chord' && this.config.trainer.chord.countInBar;
    this.chordRunner.reset(this.config.trainer.chord);
  }

  private getCurrentChordTotalBeats(): number {
    const beatsPerBar = Math.max(1, this.config.beatsPerBar);
    const barsPerChord = this.config.trainer.chord.barsPerChord;
    if (barsPerChord === 0.5) {
      if (beatsPerBar <= 1) return 1;
      const firstHalf = Math.ceil(beatsPerBar / 2);
      const secondHalf = Math.max(1, beatsPerBar - firstHalf);
      return this.chordHalfSlot === 0 ? firstHalf : secondHalf;
    }
    return Math.max(1, Math.round(barsPerChord) * beatsPerBar);
  }

  private buildScheduledChordStatus(beatIndex = this.currentBeat): ChordCycleStatus | null {
    if (this.config.trainer.mode !== 'chord') return null;
    const countIn = this.chordInCountIn;
    const totalBeatsInChord = countIn
      ? Math.max(1, this.config.beatsPerBar)
      : this.getCurrentChordTotalBeats();
    const beatIndexInChord = countIn ? beatIndex : this.chordBeatsElapsed;
    return {
      enabled: true,
      currentChords: this.chordRunner.getCurrentChords(),
      activeChordIndex: this.chordRunner.getActiveChordIndex(),
      beatIndexInChord,
      totalBeatsInChord,
      countIn,
      currentMovement: this.chordRunner.getCurrentMovement(),
    };
  }

  private emitChordCycleStatus(status: ChordCycleStatus | null): void {
    if (areChordStatusesEqual(this.lastEmittedChordStatus, status)) return;
    this.lastEmittedChordStatus = status;
    this.callbacks.onChordCycleStatus?.(status);
  }

  private initTimerState(startTime: number): void {
    this.timerBarsCompleted = 0;
    this.timerStartTime = startTime;
    this.timerStopAtTime = null;

    if (this.config.timer.mode === 'time') {
      this.timerEndTime = startTime + getTimerTotalSeconds(this.config.timer);
      this.uiTimer = {
        mode: 'time',
        endTime: this.timerEndTime,
      };
    } else if (this.config.timer.mode === 'bars') {
      this.timerEndTime = 0;
      this.uiTimer = {
        mode: 'bars',
        currentBar: 1,
        totalBars: this.config.timer.bars,
      };
    } else {
      this.timerEndTime = 0;
      this.uiTimer = { mode: 'off' };
    }
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public start(): void {
    if (this.isPlaying) return;
    const ctx = this.ensureContext();
    this.isPlaying = true;
    this.currentBeat = 0;
    this.currentSubBeat = 0;
    this.visualQueue = [];
    this.lastEmittedStatus = null;
    this.lastEmittedTimerStatus = null;
    this.lastEmittedChordStatus = null;
    this.nextNoteTime = ctx.currentTime + 0.04;

    this.initTrainerState(this.nextNoteTime);
    this.initTimerState(this.nextNoteTime);
    this.initChordCycleState();
    this.emitTrainerStatus(this.buildStatusFromUiPhase(ctx.currentTime));
    this.emitTimerStatus(this.buildTimerStatus(ctx.currentTime));
    this.emitChordCycleStatus(this.buildScheduledChordStatus());

    this.scheduler();
    this.timerId = window.setInterval(() => this.scheduler(), LOOKAHEAD_MS);
    this.rafId = window.requestAnimationFrame(() => this.drawLoop());
  }

  public stop(): void {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.visualQueue = [];
    this.pendingBpmChange = null;
    this.timerStopAtTime = null;
    this.trainerStopAtTime = null;
    this.uiPhase = { phase: 'off' };
    this.lastEmittedStatus = null;
    this.uiTimer = { mode: 'off' };
    this.lastEmittedTimerStatus = null;
    this.lastEmittedChordStatus = null;
    this.callbacks.onTrainerStatus?.({ phase: 'off' });
    this.callbacks.onTimerStatus?.({ mode: 'off' });
    this.callbacks.onChordCycleStatus?.(null);
  }

  private completeTimer(): void {
    if (!this.isPlaying) return;
    this.stop();
    this.callbacks.onTimerComplete?.();
  }

  private completeTrainer(): void {
    if (!this.isPlaying) return;
    this.stop();
    this.callbacks.onTrainerComplete?.();
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }

  private scheduler(): void {
    if (!this.ctx || !this.isPlaying) return;

    const pendingStop = this.getPendingAutoStop();
    if (pendingStop !== null) {
      if (this.ctx.currentTime >= pendingStop.time) {
        if (pendingStop.reason === 'timer') {
          this.completeTimer();
        } else {
          this.completeTrainer();
        }
      }
      return;
    }

    while (this.nextNoteTime < this.ctx.currentTime + SCHEDULE_AHEAD_SEC) {
      if (this.getPendingAutoStop() !== null) break;

      if (this.config.trainer.mode === 'tempo' && this.tempoPhase === 'rest') {
        // Silent rest window finished; begin 1-bar count-in at the new BPM
        this.tempoPhase = 'countin';
        this.config.bpm = this.tempoPendingNextBpm;
        this.currentBeat = 0;
        this.currentSubBeat = 0;
        this.pendingBpmChange = this.tempoPendingNextBpm;
      } else if (this.config.trainer.mode === 'pomodoro' && this.pomodoroPhase === 'rest') {
        // Silent rest window finished; begin 1-bar count-in for the next Pomodoro segment
        this.pomodoroPhase = 'countin';
        this.pomodoroSegmentIndex = this.pomodoroNextSegmentIndex;
        this.pomodoroRoundIndex = this.pomodoroNextRoundIndex;
        this.currentBeat = 0;
        this.currentSubBeat = 0;
      }

      this.scheduleNote(this.currentBeat, this.currentSubBeat, this.nextNoteTime);
      this.advanceNote();
    }
  }

  private advanceNote(): void {
    const secondsPerBeat = 60.0 / this.config.bpm;
    const secondsPerSub = secondsPerBeat / this.config.subdivision;
    this.nextNoteTime += secondsPerSub;

    this.currentSubBeat += 1;
    if (this.currentSubBeat >= this.config.subdivision) {
      this.currentSubBeat = 0;

      const nextBeat = (this.currentBeat + 1) % this.config.beatsPerBar;
      const reachedBarBoundary = nextBeat === 0;

      // Advance chord progression on active beats when in chord trainer mode
      if (this.config.trainer.mode === 'chord') {
        const chordConfig = this.config.trainer.chord;
        if (this.chordInCountIn) {
          if (reachedBarBoundary) {
            this.chordInCountIn = false;
          }
        } else {
          this.chordBeatsElapsed += 1;
          if (this.chordBeatsElapsed >= this.getCurrentChordTotalBeats()) {
            const keyChanged = this.chordRunner.advance();
            this.chordBeatsElapsed = 0;
            if (keyChanged && chordConfig.countInBar) {
              this.chordInCountIn = true;
              this.chordHalfSlot = 0;
            } else if (chordConfig.barsPerChord === 0.5 && this.config.beatsPerBar > 1) {
              this.chordHalfSlot = this.chordHalfSlot === 0 ? 1 : 0;
            } else {
              this.chordHalfSlot = 0;
            }
          }
        }
      }

      this.currentBeat = nextBeat;

      // Completed a full bar
      if (reachedBarBoundary) {
        this.onBarBoundary();
      }
    }
  }

  private onBarBoundary(): void {
    // Check timer completion at bar boundary first
    if (this.config.timer.mode === 'bars') {
      this.timerBarsCompleted += 1;
      if (this.timerBarsCompleted >= this.config.timer.bars) {
        this.timerStopAtTime = this.nextNoteTime;
        return;
      }
    } else if (
      this.config.timer.mode === 'time' &&
      this.nextNoteTime >= this.timerEndTime - 0.001
    ) {
      this.timerStopAtTime = this.nextNoteTime;
      return;
    }

    const mode = this.config.trainer.mode;

    if (mode === 'mute') {
      this.muteBarIndex += 1;
      if (this.mutePhase === 'play' && this.muteBarIndex >= this.config.trainer.mute.playBars) {
        this.mutePhase = 'silent';
        this.muteBarIndex = 0;
      } else if (
        this.mutePhase === 'silent' &&
        this.muteBarIndex >= this.config.trainer.mute.muteBars
      ) {
        this.mutePhase = 'play';
        this.muteBarIndex = 0;
      }
      return;
    }

    if (mode === 'tempo') {
      if (this.tempoPhase === 'countin') {
        // Finished the 1-bar count-in; start next practice round (or done if target reached and keep playing)
        if (this.isAtTargetBpm() && !this.config.trainer.tempo.stopAtTarget) {
          this.tempoPhase = 'done';
        } else {
          this.tempoPhase = 'practice';
          this.tempoPhaseStartTime = this.nextNoteTime;
          this.tempoPhaseEndTime = this.nextNoteTime + this.getPracticeSeconds();
        }
        return;
      }

      if (this.tempoPhase === 'practice' && this.nextNoteTime >= this.tempoPhaseEndTime - 0.001) {
        const nextBpm = this.computeNextBpm();
        if (nextBpm <= this.config.bpm) {
          if (this.config.trainer.tempo.stopAtTarget) {
            this.trainerStopAtTime = this.nextNoteTime;
          } else {
            this.tempoPhase = 'done';
          }
          return;
        }

        const restSec = this.getRestSeconds();
        if (restSec <= 0) {
          // Seamless step-up without rest or count-in
          this.config.bpm = nextBpm;
          this.pendingBpmChange = nextBpm;
          if (this.isAtTargetBpm() && !this.config.trainer.tempo.stopAtTarget) {
            this.tempoPhase = 'done';
          } else {
            this.tempoPhase = 'practice';
            this.tempoPhaseStartTime = this.nextNoteTime;
            this.tempoPhaseEndTime = this.nextNoteTime + this.getPracticeSeconds();
          }
          return;
        }

        // Rest with last 1 bar (at new BPM) as audible/visual count-in
        const oneBarAtNewBpm = (60.0 / nextBpm) * this.config.beatsPerBar;
        const silentRestSec = Math.max(0, restSec - oneBarAtNewBpm);

        if (silentRestSec <= 0.001) {
          // Rest duration is <= 1 bar at new BPM: give full 1-bar count-in immediately
          this.tempoPhase = 'countin';
          this.config.bpm = nextBpm;
          this.pendingBpmChange = nextBpm;
          return;
        }

        const restStartTime = this.nextNoteTime;
        this.tempoCountInStartTime = restStartTime + silentRestSec;
        this.tempoPhaseEndTime = this.tempoCountInStartTime + oneBarAtNewBpm;
        this.tempoPendingNextBpm = nextBpm;
        this.tempoPhase = 'rest';
        this.nextNoteTime = this.tempoCountInStartTime;

        // If time-based timer expires during silent rest, stop directly when it hits 0 (skip count-in)
        if (
          this.config.timer.mode === 'time' &&
          this.timerEndTime <= this.tempoCountInStartTime + 0.001
        ) {
          this.timerStopAtTime = Math.max(restStartTime, this.timerEndTime);
        }

        // Queue a visual event at restStartTime to clear active beat & start rest countdown
        this.visualQueue.push({
          time: restStartTime,
          beatIndex: null,
          subBeatIndex: 0,
          trainerPhase: 'tempo-rest',
          phaseEndTime: this.tempoPhaseEndTime,
          nextBpm,
          targetBpm: this.config.trainer.tempo.targetBpm,
          timerMode: this.config.timer.mode,
          timerEndTime: this.config.timer.mode === 'time' ? this.timerEndTime : undefined,
          timerCurrentBar:
            this.config.timer.mode === 'bars'
              ? Math.min(this.timerBarsCompleted + 1, this.config.timer.bars)
              : undefined,
          timerTotalBars: this.config.timer.mode === 'bars' ? this.config.timer.bars : undefined,
          chordStatus: null,
        });
      }
      return;
    }

    if (mode === 'pomodoro') {
      if (this.pomodoroPhase === 'countin') {
        this.pomodoroPhase = 'practice';
        this.pomodoroPhaseStartTime = this.nextNoteTime;
        this.pomodoroPhaseEndTime = this.nextNoteTime + this.getPomodoroPracticeSeconds();
        return;
      }

      if (
        this.pomodoroPhase === 'practice' &&
        this.nextNoteTime >= this.pomodoroPhaseEndTime - 0.001
      ) {
        const nextStep = this.computeNextPomodoroStep();
        if (!nextStep) {
          this.trainerStopAtTime = this.nextNoteTime;
          return;
        }

        const restSec = this.getPomodoroRestSeconds();
        if (restSec <= 0) {
          this.pomodoroSegmentIndex = nextStep.segmentIndex;
          this.pomodoroRoundIndex = nextStep.roundIndex;
          this.pomodoroPhase = 'practice';
          this.pomodoroPhaseStartTime = this.nextNoteTime;
          this.pomodoroPhaseEndTime = this.nextNoteTime + this.getPomodoroPracticeSeconds();
          return;
        }

        const oneBarSec = (60.0 / this.config.bpm) * this.config.beatsPerBar;
        const silentRestSec = Math.max(0, restSec - oneBarSec);

        if (silentRestSec <= 0.001) {
          this.pomodoroSegmentIndex = nextStep.segmentIndex;
          this.pomodoroRoundIndex = nextStep.roundIndex;
          this.pomodoroPhase = 'countin';
          return;
        }

        const restStartTime = this.nextNoteTime;
        const countInStartTime = restStartTime + silentRestSec;
        this.pomodoroPhaseStartTime = restStartTime;
        this.pomodoroPhaseEndTime = countInStartTime + oneBarSec;
        this.pomodoroNextSegmentIndex = nextStep.segmentIndex;
        this.pomodoroNextRoundIndex = nextStep.roundIndex;
        this.pomodoroPhase = 'rest';
        this.nextNoteTime = countInStartTime;

        const pomo = this.config.trainer.pomodoro;
        const totalSegments = Math.max(1, pomo.labels.length);
        this.visualQueue.push({
          time: restStartTime,
          beatIndex: null,
          subBeatIndex: 0,
          trainerPhase: 'pomodoro-rest',
          phaseEndTime: this.pomodoroPhaseEndTime,
          segmentIndex: nextStep.segmentIndex,
          totalSegments,
          roundIndex: nextStep.roundIndex,
          totalRounds: pomo.infinite ? undefined : pomo.rounds,
          segmentLabel: getPomodoroSegmentLabel(pomo.labels, nextStep.segmentIndex),
          timerMode: this.config.timer.mode,
          chordStatus: null,
        });
      }
    }
  }

  private scheduleNote(beatIndex: number, subBeatIndex: number, time: number): void {
    if (!this.ctx) return;

    const mode = this.config.trainer.mode;
    const isSilentMuteBar = mode === 'mute' && this.mutePhase === 'silent';

    const visualEvent: ScheduledVisualEvent = {
      time,
      beatIndex: isSilentMuteBar ? null : beatIndex,
      subBeatIndex,
      trainerPhase: this.getCurrentTrainerPhase(),
      timerMode: this.config.timer.mode,
      timerEndTime: this.config.timer.mode === 'time' ? this.timerEndTime : undefined,
      timerCurrentBar:
        this.config.timer.mode === 'bars'
          ? Math.min(this.timerBarsCompleted + 1, this.config.timer.bars)
          : undefined,
      timerTotalBars: this.config.timer.mode === 'bars' ? this.config.timer.bars : undefined,
      chordStatus: this.buildScheduledChordStatus(beatIndex),
    };

    if (this.pendingBpmChange !== null) {
      visualEvent.bpmChange = this.pendingBpmChange;
      this.pendingBpmChange = null;
    }

    if (mode === 'tempo') {
      visualEvent.targetBpm = this.config.trainer.tempo.targetBpm;
      if (this.tempoPhase === 'practice') {
        visualEvent.phaseEndTime = this.tempoPhaseEndTime;
        if (!(this.isAtTargetBpm() && this.config.trainer.tempo.stopAtTarget)) {
          visualEvent.nextBpm = this.computeNextBpm();
        }
      } else if (this.tempoPhase === 'countin') {
        visualEvent.nextBpm = this.config.bpm;
      }
    } else if (mode === 'mute') {
      visualEvent.currentBar = this.muteBarIndex + 1;
      visualEvent.totalBars =
        this.mutePhase === 'play'
          ? this.config.trainer.mute.playBars
          : this.config.trainer.mute.muteBars;
    } else if (mode === 'pomodoro') {
      const pomo = this.config.trainer.pomodoro;
      const totalSegments = Math.max(1, pomo.labels.length);
      const idx = Math.min(this.pomodoroSegmentIndex, totalSegments - 1);
      visualEvent.segmentIndex = idx;
      visualEvent.totalSegments = totalSegments;
      visualEvent.roundIndex = this.pomodoroRoundIndex;
      visualEvent.totalRounds = pomo.infinite ? undefined : pomo.rounds;
      visualEvent.segmentLabel = getPomodoroSegmentLabel(pomo.labels, idx);
      if (this.pomodoroPhase === 'practice') {
        visualEvent.phaseEndTime = this.pomodoroPhaseEndTime;
      }
    }

    this.visualQueue.push(visualEvent);

    if (isSilentMuteBar) return;

    const accent: BeatAccent = this.config.accents[beatIndex] ?? 'normal';
    if (accent === 'mute') return;
    if (this.config.muted || this.config.volume <= 0.001) return;

    const isSubdivision = subBeatIndex > 0;
    triggerMetronomeSound({
      ctx: this.ctx,
      time,
      accent,
      isSubdivision,
      volume: this.config.volume,
    });
  }

  private getCurrentTrainerPhase(): TrainerPhase {
    const mode = this.config.trainer.mode;
    if (mode === 'tempo') {
      if (this.tempoPhase === 'practice') {
        return this.isAtTargetBpm() && this.config.trainer.tempo.stopAtTarget
          ? 'tempo-final'
          : 'tempo-practice';
      }
      if (this.tempoPhase === 'rest') return 'tempo-rest';
      if (this.tempoPhase === 'countin') return 'tempo-countin';
      return 'tempo-done';
    }
    if (mode === 'mute') {
      return this.mutePhase === 'play' ? 'mute-play' : 'mute-silent';
    }
    if (mode === 'pomodoro') {
      if (this.pomodoroPhase === 'rest') return 'pomodoro-rest';
      if (this.pomodoroPhase === 'countin') return 'pomodoro-countin';
      return 'pomodoro-practice';
    }
    return 'off';
  }

  private buildStatusFromUiPhase(now: number): TrainerStatus {
    const status: TrainerStatus = {
      phase: this.uiPhase.phase,
      nextBpm: this.uiPhase.nextBpm,
      targetBpm: this.uiPhase.targetBpm,
      currentBar: this.uiPhase.currentBar,
      totalBars: this.uiPhase.totalBars,
      segmentIndex: this.uiPhase.segmentIndex,
      totalSegments: this.uiPhase.totalSegments,
      roundIndex: this.uiPhase.roundIndex,
      totalRounds: this.uiPhase.totalRounds,
      segmentLabel: this.uiPhase.segmentLabel,
    };

    if (
      (this.uiPhase.phase === 'tempo-practice' ||
        this.uiPhase.phase === 'tempo-final' ||
        this.uiPhase.phase === 'tempo-rest' ||
        this.uiPhase.phase === 'pomodoro-practice' ||
        this.uiPhase.phase === 'pomodoro-rest') &&
      this.uiPhase.phaseEndTime !== undefined
    ) {
      status.remainingSeconds = Math.max(0, Math.ceil(this.uiPhase.phaseEndTime - now));
    }

    return status;
  }

  private emitTrainerStatus(status: TrainerStatus): void {
    if (areStatusesEqual(this.lastEmittedStatus, status)) return;
    this.lastEmittedStatus = status;
    this.callbacks.onTrainerStatus?.(status);
  }

  private buildTimerStatus(now: number): TimerStatus {
    if (this.uiTimer.mode === 'time') {
      const endTime = this.uiTimer.endTime ?? this.timerEndTime;
      return {
        mode: 'time',
        remainingSeconds: Math.max(0, Math.ceil(endTime - now)),
      };
    }
    if (this.uiTimer.mode === 'bars') {
      return {
        mode: 'bars',
        currentBar: this.uiTimer.currentBar ?? 1,
        totalBars: this.uiTimer.totalBars ?? this.config.timer.bars,
      };
    }
    return { mode: 'off' };
  }

  private emitTimerStatus(status: TimerStatus): void {
    if (areTimerStatusesEqual(this.lastEmittedTimerStatus, status)) return;
    this.lastEmittedTimerStatus = status;
    this.callbacks.onTimerStatus?.(status);
  }

  private drawLoop(): void {
    if (!this.isPlaying || !this.ctx) return;
    const now = this.ctx.currentTime;

    const pendingStop = this.getPendingAutoStop();
    if (pendingStop !== null && now >= pendingStop.time) {
      if (pendingStop.reason === 'timer') {
        this.completeTimer();
      } else {
        this.completeTrainer();
      }
      return;
    }

    let latest: ScheduledVisualEvent | null = null;
    let pendingBpm: number | null = null;

    while (this.visualQueue.length > 0 && this.visualQueue[0].time <= now) {
      const ev = this.visualQueue.shift() ?? null;
      if (!ev) continue;
      latest = ev;
      if (ev.bpmChange !== undefined) {
        pendingBpm = ev.bpmChange;
      }
    }

    if (pendingBpm !== null) {
      this.callbacks.onBpmChange?.(pendingBpm);
    }

    if (latest) {
      this.uiPhase = {
        phase: latest.trainerPhase,
        phaseEndTime: latest.phaseEndTime,
        nextBpm: latest.nextBpm,
        targetBpm: latest.targetBpm,
        currentBar: latest.currentBar,
        totalBars: latest.totalBars,
        segmentIndex: latest.segmentIndex,
        totalSegments: latest.totalSegments,
        roundIndex: latest.roundIndex,
        totalRounds: latest.totalRounds,
        segmentLabel: latest.segmentLabel,
      };
      if (this.config.timer.mode === 'bars') {
        this.uiTimer = {
          mode: 'bars',
          currentBar: Math.min(
            latest.timerCurrentBar ?? this.uiTimer.currentBar ?? 1,
            this.config.timer.bars,
          ),
          totalBars: this.config.timer.bars,
        };
      } else if (this.config.timer.mode === 'time') {
        this.uiTimer = {
          mode: 'time',
          endTime: this.timerEndTime,
        };
      } else {
        this.uiTimer = { mode: 'off' };
      }
      this.callbacks.onTick({
        beatIndex: latest.beatIndex,
        subBeatIndex: latest.subBeatIndex,
      });
      this.emitChordCycleStatus(latest.chordStatus);
    }

    this.emitTrainerStatus(this.buildStatusFromUiPhase(now));
    this.emitTimerStatus(this.buildTimerStatus(now));
    this.rafId = window.requestAnimationFrame(() => this.drawLoop());
  }
}
