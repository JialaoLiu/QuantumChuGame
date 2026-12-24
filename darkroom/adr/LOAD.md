This folder holds the game code of A Dark Room (doublespeak games / Michael Townsend), MPL-2.0, see LICENSE.md.
Source: https://github.com/doublespeakgames/adarkroom (commit 1fada46) plus the edits listed here.

- script/engine.js: no longer starts by itself (src/bridge.js calls Engine.init()); save keys renamed to `darkroom-save` and
  `darkroom-lang`; deleteSave() only removes its own key; swipeElement declared with var.
- script/events.js: two delayed callbacks return early when the event has already closed.
- script/space.js: four ending texts go through the translator; the app store links after the ending are removed.
- script/audio.js, script/audioLibrary.js: replaced with empty stubs. The original audio is not included.
- lib/translate.js: translations can be loaded in several parts.
- lang/strings.js: the original Simplified Chinese texts. lang/more.js: added for this version, for texts without a Chinese translation.
- Left out: leaderboard, dropbox and swipe helper files, original audio, images and styles, other languages.
