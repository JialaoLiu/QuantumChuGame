# 音乐署名 / Music Credits

## 游戏自带圆舞曲

菜单、联机大厅和超市使用游戏原有的原创舞曲音序（`src/score.js` 的圆舞曲，以 `src/audio/players.mp3` 及音效采样库实时演奏）。它不属于下列外部录音，未作替换。

## 场景文件曲（可替换）

下列五首为音乐人发表的成品曲，依 **Creative Commons Attribution 4.0 International（CC BY 4.0）** 使用：
https://creativecommons.org/licenses/by/4.0/

以后换曲只需替换对应英文文件名的 MP3，并更新本文件中的曲名、作者、来源、许可和改动说明；游戏代码按文件名读取，不需要改动。游戏内“音乐”弹窗会在联网版读取本文件。

为适配游戏循环播放，下列成品做过编辑：裁去首尾静音、首尾约 50 毫秒等功率交叉淡化、响度归一并限幅（约 -18.4 LUFS，真峰值不超过 -1.5 dBTP）、重编码为 44.1 kHz 立体声 128 kb/s MP3。编辑不表示原作者认可本游戏或这些改动。游戏内播放时还会随剩余时间和角色状态变化音量及播放速度。

| 使用场合 | 曲名 | 作者 | 来源与许可 |
| --- | --- | --- | --- |
| 沙滩 | Chee Zee Beach | Kevin MacLeod | [Incompetech · USUAN1100686](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100686) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 教室 | Marty Gots a Plan | Kevin MacLeod | [Incompetech · USUAN1500015](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1500015) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 动物园 | Royal Banana | Kevin MacLeod | [Incompetech · USUAN1100091](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100091) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 西餐厅 | La Pompe Du Trompe | Shane Ivers | [Free Music Archive](https://freemusicarchive.org/music/shane-ivers/single/la-pompe-du-trompe/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 婚礼 | Life is Good | JMHBM (Johnathon M. Horner / Beat Mekanik) | [Free Music Archive](https://freemusicarchive.org/music/beat-mekanik/single/life-is-good/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

Kevin MacLeod 的授权说明见 Incompetech 官方许可页：https://incompetech.com/music/royalty-free/licenses/
