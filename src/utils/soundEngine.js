/**
 * 《核能打工人》Phase 5 纯代码 Web Audio API 程序音效合成器
 * 零外部音频文件依赖，支持自动解锁浏览器音频上下文与静音状态持久化。
 */

const MUTE_STORAGE_KEY = 'nuclear_workers_muted_v1';

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = this._loadMute();
  }

  _loadMute() {
    try {
      return window.localStorage.getItem(MUTE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }

  isMuted() {
    return this.muted;
  }

  setMuted(nextMuted) {
    this.muted = Boolean(nextMuted);
    try {
      window.localStorage.setItem(MUTE_STORAGE_KEY, this.muted ? '1' : '0');
    } catch {
      // 忽略存储异常
    }
    return this.muted;
  }

  _ensureCtx() {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _tone({
    type = 'sine',
    freqStart = 440,
    freqEnd = 440,
    duration = 0.12,
    gain = 0.12,
    delay = 0,
  }) {
    const ctx = this._ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freqStart), now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
    }

    vol.gain.setValueAtTime(0.0001, now);
    vol.gain.linearRampToValueAtTime(gain, now + Math.min(0.015, duration * 0.2));
    vol.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(vol);
    vol.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // 手动核反应：沉稳机械拉杆声
  playReact(isCrit = false) {
    this._tone({
      type: 'triangle',
      freqStart: 130,
      freqEnd: 240,
      duration: 0.09,
      gain: 0.14,
    });
    if (isCrit) {
      this.playCrit();
    }
  }

  // 正规过滤处理：清脆净水双音
  playClean(isCrit = false) {
    this._tone({
      type: 'sine',
      freqStart: 520,
      freqEnd: 780,
      duration: 0.1,
      gain: 0.1,
    });
    this._tone({
      type: 'sine',
      freqStart: 780,
      freqEnd: 1040,
      duration: 0.09,
      gain: 0.08,
      delay: 0.05,
    });
    if (isCrit) this.playCrit();
  }

  // 趁夜偷偷排放：滑稽咕噜落水声
  playDump(isCrit = false) {
    this._tone({
      type: 'sawtooth',
      freqStart: 320,
      freqEnd: 110,
      duration: 0.11,
      gain: 0.08,
    });
    this._tone({
      type: 'sine',
      freqStart: 180,
      freqEnd: 380,
      duration: 0.07,
      gain: 0.07,
      delay: 0.06,
    });
    if (isCrit) this.playCrit();
  }

  // 主角亲自喝掉：吨吨吞咽泡泡音
  playDrink(isCrit = false) {
    this._tone({
      type: 'sine',
      freqStart: 240,
      freqEnd: 460,
      duration: 0.07,
      gain: 0.12,
    });
    this._tone({
      type: 'sine',
      freqStart: 300,
      freqEnd: 560,
      duration: 0.08,
      gain: 0.11,
      delay: 0.065,
    });
    if (isCrit) this.playCrit();
  }

  // 超频暴击：闪亮高音和弦
  playCrit() {
    this._tone({
      type: 'triangle',
      freqStart: 880,
      freqEnd: 1320,
      duration: 0.14,
      gain: 0.11,
      delay: 0.02,
    });
    this._tone({
      type: 'sine',
      freqStart: 1320,
      freqEnd: 1760,
      duration: 0.16,
      gain: 0.09,
      delay: 0.07,
    });
  }

  // 科技升级：上升三连音成就感
  playUpgrade() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this._tone({
        type: 'triangle',
        freqStart: freq,
        freqEnd: freq,
        duration: 0.1,
        gain: 0.09,
        delay: idx * 0.045,
      });
    });
  }

  // 公关发布会 / 环保奖状 / 环保补贴
  playPrAction() {
    this._tone({
      type: 'sine',
      freqStart: 660,
      freqEnd: 440,
      duration: 0.1,
      gain: 0.1,
    });
    this._tone({
      type: 'triangle',
      freqStart: 880,
      freqEnd: 990,
      duration: 0.12,
      gain: 0.08,
      delay: 0.07,
    });
  }

  // 爆仓泄漏警示音
  playOverflow() {
    this._tone({
      type: 'square',
      freqStart: 420,
      freqEnd: 310,
      duration: 0.12,
      gain: 0.06,
    });
    this._tone({
      type: 'square',
      freqStart: 310,
      freqEnd: 240,
      duration: 0.14,
      gain: 0.06,
      delay: 0.12,
    });
  }

  // 监管停产急促警笛
  playShutdown() {
    for (let i = 0; i < 3; i++) {
      this._tone({
        type: 'sawtooth',
        freqStart: 620,
        freqEnd: 880,
        duration: 0.14,
        gain: 0.07,
        delay: i * 0.18,
      });
    }
  }

  // 随机事件提示音
  playRandomEvent(isNegative = false) {
    if (isNegative) {
      this._tone({
        type: 'sawtooth',
        freqStart: 280,
        freqEnd: 170,
        duration: 0.22,
        gain: 0.07,
      });
    } else {
      this._tone({
        type: 'sine',
        freqStart: 587.33,
        freqEnd: 880,
        duration: 0.14,
        gain: 0.09,
      });
      this._tone({
        type: 'sine',
        freqStart: 880,
        freqEnd: 1174.66,
        duration: 0.18,
        gain: 0.09,
        delay: 0.09,
      });
    }
  }

  // 四大结局专属终章音效
  playEnding(endingId) {
    if (endingId === 'utopia_true') {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        this._tone({
          type: 'triangle',
          freqStart: f,
          freqEnd: f,
          duration: 0.35,
          gain: 0.1,
          delay: i * 0.11,
        });
      });
    } else if (endingId === 'ascension') {
      this._tone({
        type: 'sawtooth',
        freqStart: 120,
        freqEnd: 48,
        duration: 0.8,
        gain: 0.11,
      });
      this._tone({
        type: 'sine',
        freqStart: 440,
        freqEnd: 110,
        duration: 0.7,
        gain: 0.08,
        delay: 0.15,
      });
    } else {
      [440, 415.3, 392, 349.23].forEach((f, i) => {
        this._tone({
          type: 'triangle',
          freqStart: f,
          freqEnd: f * 0.96,
          duration: 0.26,
          gain: 0.09,
          delay: i * 0.13,
        });
      });
    }
  }
}

export const soundEngine = new SoundEngine();
