# 来源和许可

## 游戏本身

[A Dark Room](https://github.com/doublespeakgames/adarkroom)，doublespeak games / Michael Townsend 及贡献者，MPL 2.0，全文见 [LICENSE.md](./LICENSE.md)。用的是 commit 1fada46。

- 原版代码在 `adr/`，改过的地方列在 [adr/LOAD.md](./adr/LOAD.md)。
- 中文文案用原版自带的简体中文；原版没翻译的句子补在 `adr/lang/more.js`。
- 没有使用原版的音频和图片。画面、声音和界面是这个版本另做的，在 `src/`、`art/`、`tex/`、`snd/`。
- 这是玩家自己改编的版本，不是官方版本。

## 程序库

| 名字 | 许可 | 位置 |
| --- | --- | --- |
| [three.js](https://threejs.org/) | MIT | `vendor/three.LICENSE` |
| [Rapier](https://rapier.rs/) | Apache 2.0 | `vendor/rapier.LICENSE` |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) 解码器 | MIT | 文件开头 |
| [jQuery](https://jquery.com/) 1.10.1、[jQuery Color](https://github.com/jquery/jquery-color) 2.1.2 | MIT | 原版自带，`adr/lib/` |

`adr/lib/base64.js`（[webtoolkit](http://www.webtoolkit.info/)）也是原版自带的，原样保留。

## 画面

房子、野兽、机器、物件、库存，以及人物的衣服和头发，是为这个游戏用 Blender 脚本做的。羊皮纸由代码画出。用到的底子：

| 用途 | 来源 | 许可 |
| --- | --- | --- |
| 人体底模、皮肤 | [MakeHuman / MPFB](http://www.makehumancommunity.org/) | CC0 |
| 人物动作 | [Quaternius](https://quaternius.com/) Universal Animation Library 1、2 | CC0 |
| 雪地、泥地、木板、石墙、锈铁、桌面、皮革、布料等贴图，冷杉、石头、老鼠等模型 | [Poly Haven](https://polyhaven.com/) | CC0 |

## 声音

配乐 7 首是为这个游戏写的，乐器采样来自 [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE)（CC0）。柴火声和风声由网页现场合成。

音效都剪在 `snd/fx.m4a` 里：

| 素材 | 许可 |
| --- | --- |
| [100 CC0 metal and wood SFX](https://opengameart.org/content/100-cc0-metal-and-wood-sfx) | CC0 |
| [100 CC0 SFX](https://opengameart.org/content/100-cc0-sfx) | CC0 |
| [50 RPG sound effects](https://opengameart.org/content/50-rpg-sound-effects)（Kenney） | CC0 |
| [75 CC0 breaking / falling / hit sfx](https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx) | CC0 |
| [80 CC0 creature SFX](https://opengameart.org/content/80-cc0-creature-sfx) | CC0 |
| [80 CC0 creture SFX #2](https://opengameart.org/content/80-cc0-creture-sfx-2) | CC0 |
| [Gunshot Sounds](https://opengameart.org/content/gunshot-sounds) | CC0 |
| [Monster snarls](https://opengameart.org/content/monster-snarls) | CC0 |
| [Blacksmith's Hammer](https://opengameart.org/content/blacksmiths-hammer) | CC0 |
| [Wolf Monster Sound](https://opengameart.org/content/wolf-monster-sound) | CC0 |
| [42 Snow and Gravel Footsteps](https://opengameart.org/content/42-snow-and-gravel-footsteps) | CC0 |
| [Wolf howls](https://commons.wikimedia.org/wiki/File:Wolf_howls.ogg)（Wikimedia Commons） | 公有领域 |
