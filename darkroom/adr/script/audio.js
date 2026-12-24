/**
 * Audio is intentionally omitted in this local edition.
 * The upstream repository does not provide explicit per-file audio attribution,
 * so no audio assets are copied and this module keeps the game silent.
 */
var AudioEngine = {
  init: function () {},
  loadAudioFile: function () { return Promise.resolve(null); },
  playBackgroundMusic: function () {},
  playEventMusic: function () {},
  stopEventMusic: function () {},
  playSound: function () {},
  setBackgroundMusicVolume: function () {},
  setMasterVolume: function () {},
  isAudioContextRunning: function () { return true; },
  tryResumingAudioContext: function () {}
};
