// Модуль интеграции рекламы (AdMob / Yandex Games / Poki / CrazyGames)
// В режиме previewMode работает как безопасная SDK-заглушка с поддержкой UI-превью (3с таймер).

export const REWARDED_TYPES = {
  DOUBLE_COINS: 'double_coins',
  EXTRA_RAID: 'extra_raid'
};

export class AdManager {
  constructor(options = {}) {
    this.config = {
      interstitialEveryNRounds: Math.max(1, Math.floor(options.interstitialEveryNRounds || 2)),
      minLevelForInterstitial: Math.max(1, Math.floor(options.minLevelForInterstitial || 30)),
      previewMode: options.previewMode !== undefined ? Boolean(options.previewMode) : true,
      previewDurationSec: Math.max(1, Number(options.previewDurationSec) || 3)
    };
    this._adapter = null;
    this._previewHandler = null;
    this._roundsSinceAd = 0;
    this._lastSave = null;
    this._isShowing = false;
  }

  get roundsSinceAd() {
    return this._roundsSinceAd;
  }

  set roundsSinceAd(value) {
    const num = Number(value);
    this._roundsSinceAd = Number.isFinite(num) && num >= 0 ? Math.floor(num) : 0;
  }

  setConfig(partial = {}) {
    if (partial.interstitialEveryNRounds !== undefined) {
      const n = Math.floor(Number(partial.interstitialEveryNRounds));
      if (Number.isFinite(n) && n >= 1) {
        this.config.interstitialEveryNRounds = n;
      }
    }
    if (partial.minLevelForInterstitial !== undefined) {
      const lvl = Math.floor(Number(partial.minLevelForInterstitial));
      if (Number.isFinite(lvl) && lvl >= 1) {
        this.config.minLevelForInterstitial = lvl;
      }
    }
    if (partial.previewMode !== undefined) {
      this.config.previewMode = Boolean(partial.previewMode);
    }
    if (partial.previewDurationSec !== undefined) {
      const sec = Number(partial.previewDurationSec);
      if (Number.isFinite(sec) && sec >= 1) {
        this.config.previewDurationSec = sec;
      }
    }
    return { ...this.config };
  }

  /**
   * Регистрация внешнего рекламного SDK-адаптера.
   * Ожидаемые методы: showInterstitial({ reason }) и showRewarded({ rewardType }).
   */
  setAdapter(adapter) {
    this._adapter = adapter && typeof adapter === 'object' ? adapter : null;
  }

  /**
   * Регистрация UI-обработчика превью рекламы (например, 3-секундный оверлей в previewMode).
   * Вызывается с ({ type, reason, rewardType, durationSec, onComplete, onCancel }).
   */
  setPreviewHandler(handler) {
    this._previewHandler = typeof handler === 'function' ? handler : null;
  }

  getRoundsSinceAd(save = null) {
    if (save && typeof save === 'object' && save.stats && typeof save.stats === 'object') {
      const val = Number(save.stats.roundsSinceAd);
      return Number.isFinite(val) && val >= 0 ? Math.floor(val) : 0;
    }
    return this._roundsSinceAd;
  }

  resetRoundCounter(save = null) {
    this._roundsSinceAd = 0;
    const targetSave = save && typeof save === 'object' ? save : this._lastSave;
    if (targetSave && typeof targetSave === 'object') {
      if (!targetSave.stats || typeof targetSave.stats !== 'object') {
        targetSave.stats = {};
      }
      targetSave.stats.roundsSinceAd = 0;
    }
  }

  isInterstitialUnlocked(save = null, levelId = null) {
    const targetSave = save && typeof save === 'object' ? save : this._lastSave;
    const bestLvl = Math.max(
      Number(targetSave?.bestLevel) || 1,
      Number(targetSave?.unlockedLevel) || 1,
      Number(levelId) || 1
    );
    return bestLvl >= this.config.minLevelForInterstitial;
  }

  recordRoundComplete(save = null, levelId = null) {
    const interval = this.config.interstitialEveryNRounds;

    if (save && typeof save === 'object') {
      this._lastSave = save;
      if (!save.stats || typeof save.stats !== 'object') {
        save.stats = {};
      }
    }

    if (!this.isInterstitialUnlocked(save, levelId)) {
      this.resetRoundCounter(save);
      return {
        shouldShowAd: false,
        roundsSinceAd: 0,
        interval,
        belowMinLevel: true
      };
    }

    let roundsSinceAd;
    if (save && typeof save === 'object') {
      const prev = Number(save.stats.roundsSinceAd);
      roundsSinceAd = (Number.isFinite(prev) && prev >= 0 ? Math.floor(prev) : 0) + 1;
      save.stats.roundsSinceAd = roundsSinceAd;
      this._roundsSinceAd = roundsSinceAd;
    } else {
      this._roundsSinceAd += 1;
      roundsSinceAd = this._roundsSinceAd;
    }

    return {
      shouldShowAd: roundsSinceAd >= interval,
      roundsSinceAd,
      interval,
      belowMinLevel: false
    };
  }

  showInterstitial({ onComplete, reason = 'round_complete', save = null, levelId = null } = {}) {
    const targetSave = save && typeof save === 'object' ? save : this._lastSave;
    if (!this.isInterstitialUnlocked(targetSave, levelId)) {
      this.resetRoundCounter(targetSave);
      const skipped = { shown: false, mode: 'below_min_level', reason };
      onComplete?.(skipped);
      return Promise.resolve(skipped);
    }
    if (this._isShowing) {
      const busyResult = { shown: false, mode: 'busy', reason };
      onComplete?.(busyResult);
      return Promise.resolve(busyResult);
    }

    this._isShowing = true;
    this.resetRoundCounter(targetSave);

    const finish = (result) => {
      this._isShowing = false;
      this.resetRoundCounter(targetSave);
      onComplete?.(result);
      return result;
    };

    // 1. Внешний SDK-адаптер (AdMob / Yandex Games / Poki / CrazyGames)
    if (this._adapter && typeof this._adapter.showInterstitial === 'function') {
      return Promise.resolve()
        .then(() => this._adapter.showInterstitial({ reason }))
        .then((sdkRes) => finish({ shown: true, mode: 'sdk', reason, sdkRes }))
        .catch((error) => finish({ shown: false, mode: 'sdk_error', reason, error }));
    }

    // 2. Режим превью с UI-колбэком (3-секундная заглушка)
    if (this.config.previewMode && this._previewHandler) {
      return new Promise((resolve) => {
        let settled = false;
        const done = (shown = true) => {
          if (settled) return;
          settled = true;
          resolve(finish({ shown: Boolean(shown), mode: 'preview', reason }));
        };
        try {
          this._previewHandler({
            type: 'interstitial',
            reason,
            durationSec: this.config.previewDurationSec,
            onComplete: () => done(true),
            onCancel: () => done(false)
          });
        } catch (error) {
          settled = true;
          resolve(finish({ shown: false, mode: 'preview_error', reason, error }));
        }
      });
    }

    // 3. Тихий фоллбэк без UI-обработчика
    return Promise.resolve(finish({ shown: false, mode: 'stub', reason }));
  }

  showRewarded({ rewardType = REWARDED_TYPES.DOUBLE_COINS, onReward, onCancel } = {}) {
    if (this._isShowing) {
      const busyResult = { rewarded: false, rewardType, mode: 'busy' };
      onCancel?.(busyResult);
      return Promise.resolve(busyResult);
    }

    this._isShowing = true;

    const finishReward = (mode, extra = {}) => {
      this._isShowing = false;
      const result = { rewarded: true, rewardType, mode, ...extra };
      onReward?.(result);
      return result;
    };

    const finishCancel = (mode, extra = {}) => {
      this._isShowing = false;
      const result = { rewarded: false, rewardType, mode, ...extra };
      onCancel?.(result);
      return result;
    };

    // 1. Внешний SDK-адаптер
    if (this._adapter && typeof this._adapter.showRewarded === 'function') {
      return Promise.resolve()
        .then(() => this._adapter.showRewarded({ rewardType }))
        .then((sdkRes) => {
          const granted = sdkRes === true || sdkRes?.rewarded === true;
          return granted
            ? finishReward('sdk', { sdkRes })
            : finishCancel('sdk', { sdkRes });
        })
        .catch((error) => finishCancel('sdk_error', { error }));
    }

    // 2. Режим превью с UI-колбэком (3-секундная заглушка)
    if (this.config.previewMode && this._previewHandler) {
      return new Promise((resolve) => {
        let settled = false;
        const grant = () => {
          if (settled) return;
          settled = true;
          resolve(finishReward('preview'));
        };
        const cancel = () => {
          if (settled) return;
          settled = true;
          resolve(finishCancel('preview'));
        };
        try {
          this._previewHandler({
            type: 'rewarded',
            rewardType,
            durationSec: this.config.previewDurationSec,
            onComplete: grant,
            onCancel: cancel
          });
        } catch (error) {
          settled = true;
          resolve(finishCancel('preview_error', { error }));
        }
      });
    }

    // 3. Тихий фоллбэк без UI-обработчика: в previewMode выдаём награду сразу
    if (this.config.previewMode) {
      return Promise.resolve(finishReward('stub'));
    }

    return Promise.resolve(finishCancel('unavailable'));
  }
}

export const adManager = new AdManager({
  interstitialEveryNRounds: 2,
  minLevelForInterstitial: 30,
  previewMode: true
});

export default adManager;
