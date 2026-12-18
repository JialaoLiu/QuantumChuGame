# 掀盖俱乐部 · CREDITS

## 牌桌音效（本次新增）

来源：**Casino Audio 1.1**，作者 **Kenney Vleugels（Kenney.nl）**。
许可：**Creative Commons Zero（CC0 1.0）**，可个人及商业使用，署名非强制，此处自愿署名。
官方页面：https://kenney.nl/assets/casino-audio

本项目直接使用素材包里的现成录音文件，没有合成、没有变调、没有剪成尖音；只把文件名改成牌桌动作名并在浏览器里调低音量：

| 游戏里的动作 | 交付文件 | 原素材包里的文件（未改内容） |
|---|---|---|
| 发牌 | public/audio/sfx/deal.ogg | Audio/card-slide-4.ogg |
| 筹码落桌 / 赢钱收筹码 | public/audio/sfx/chips.ogg | Audio/chip-lay-2.ogg |
| 摇骰盅（捧头摇骰） | public/audio/sfx/dice-shake.ogg | Audio/dice-shake-1.ogg |
| 开盅（桌上亮骰） | public/audio/sfx/dice-open.ogg | Audio/dice-throw-1.ogg |
| 掀盖（赢家脑袋开盖） | public/audio/sfx/lid.ogg | Audio/cards-pack-open-2.ogg |

原作者随包附带的许可原文保留在 [public/audio/licenses/Kenney-CasinoAudio-License.txt](public/audio/licenses/Kenney-CasinoAudio-License.txt)。

牌桌右上角“音效 / 静音”只管这五段音效；“音乐开 / 音乐关”只管背景爵士录音，两者独立。

## 背景音乐：拉斯维加斯酒廊（本轮已全部换新）

现役对局音乐已改为下列十二首自由授权的真人演奏／真乐器录音。旧八首 mp3 保留在目录中，但不再进入播放列表。风格以波萨诺瓦、拉丁爵士／轻拉丁、松弛的爵士放克与抒情吉他为主，不使用大富翁现役的任何一首，也不使用其旧上海大乐队录音。

### 分组、顺序与洗牌

- **大厅 / 选人**：`L01 → L02 → L03 → L04` 四首。`pick` 与 `lobby` 共用这一组，进入游戏后保留其播放进度。
- **牌桌**：`T01 → T02 → T03 → T04 → T05 → T06 → T07 → T08` 八首。开局仪式、对局中与结算画面沿用牌桌组；回到大厅才切回大厅组。
- 两组各自独立：首轮按表列顺序，整轮播完才重新洗牌；新轮第一首不会等于上一轮末首；组间切换立即换组并从该组接着轮到的一首播。只用 `table.js` 的音乐方法，场景、选人界面及其他脚本未改。
- 原牌桌音效（Kenney Casino Audio CC0，见上）与音乐开关独立保留；原项目没有单独的结算／赢大钱背景音乐，只有牌桌音效，故没有另设或删改。

### 十二首曲目与署名

| 编号 | 组别 | 游戏文件 | 作者《作品》 | 风格 / 气质 | 来源 | 授权 |
|---|---|---|---|---|---|---|
| L01 | 大厅 / 选人 | `cl-bossa-novocaine.mp3` | Ethos《Bossa Novocaine》 | Spanish bossa nova／独立摇滚吉他色彩 | [Free Music Archive](https://freemusicarchive.org/music/ethos/deserted/bossa-novocaine/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| L02 | 大厅 / 选人 | `cl-circles-round-the-sun.mp3` | Mr Smith《Circles Round the Sun》 | 吉他波萨诺瓦·暖色慢转 | [Free Music Archive](https://freemusicarchive.org/music/mr-smith/streamliner/circles-round-the-sun/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| L03 | 大厅 / 选人 | `cl-be-cool.mp3` | Mr Smith《Be Cool》 | 爵士蓝调·慢热小品 | [Free Music Archive](https://freemusicarchive.org/music/mr-smith/streamliner/be-cool/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| L04 | 大厅 / 选人 | `cl-been-here-before.mp3` | Jesse Spillane《Been Here Before》 | 原声爵士·松弛摇摆 | [Free Music Archive](https://freemusicarchive.org/music/Jesse_Spillane/the-meeting-place/been-here-before/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| T01 | 牌桌 | `cl-a-short-february.mp3` | Jesse Spillane《A Short February》 | 爵士摇滚·有起伏 | [Free Music Archive](https://freemusicarchive.org/music/Jesse_Spillane/the-meeting-place/a-short-february/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| T02 | 牌桌 | `cl-casino-blue.mp3` | Mr Smith《Casino Blue》 | 拉丁流行吉他·夜色蓝 | [Free Music Archive](https://freemusicarchive.org/music/mr-smith/guitarista/casino-blue/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| T03 | 牌桌 | `cl-que-chilero.mp3` | Victor Samalot《Que Chilero》 | 拉丁爵士吉他·轻快 | [Free Music Archive](https://freemusicarchive.org/music/victor-samalot/single/que-chilero/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| T04 | 牌桌 | `cl-mint-preserves.mp3` | Jesse Spillane《Mint Preserves》 | 爵士放克·复古键盘 | [Free Music Archive](https://freemusicarchive.org/music/Jesse_Spillane/the-meeting-place/mint-preserves/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| T05 | 牌桌 | `cl-desert-wind.mp3` | Mr Smith《Desert Wind》 | 拉丁摇滚吉他·慢拍 | [Free Music Archive](https://freemusicarchive.org/music/mr-smith/guitarista/desert-wind/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| T06 | 牌桌 | `cl-latin-groove.mp3` | Victor Samalot《Latin Groove》 | 拉丁爵士／Chill-out吉他 | [Free Music Archive](https://freemusicarchive.org/music/victor-samalot/single/latin-groove/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| T07 | 牌桌 | `cl-guitarista.mp3` | Mr Smith《Guitarista》 | Chill-out吉他·沙发区 | [Free Music Archive](https://freemusicarchive.org/music/mr-smith/guitarista/guitarista/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| T08 | 牌桌 | `cl-round-the-clock.mp3` | Jesse Spillane《Round the Clock》 | 爵士摇滚·律动渐暖 | [Free Music Archive](https://freemusicarchive.org/music/Jesse_Spillane/the-meeting-place/round-the-clock/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |

### 逐首来源、授权与处理

#### L01 · Ethos《Bossa Novocaine》
- 出处：https://freemusicarchive.org/music/ethos/deserted/bossa-novocaine/（Free Music Archive；风格标签：Indie-Rock; Spanish; Bossa Nova）。
- 作者与表演：Ethos。Ethos：把独立摇滚的吉他色彩揉进 Spanish bossa nova，带一点迷幻光泽；FMA 条目标注 Instrumental / AI No。
- 授权：**CC BY 4.0** — https://creativecommons.org/licenses/by/4.0。
- 文件：`public/audio/cl-bossa-novocaine.mp3`（从 `audio/` 引用同名）。处理：仅统一响度到约 −16 LUFS、首尾加极短淡入淡出并转码，保留原录音主体。游戏 192 kbps 与中台 128 kbps 为同一母带的两种码率；完整原件另行归档，不随游戏发布；仓库只收录上列母带转码的游戏版。
- 实测：-16.0 LUFS / -0.4 dBTP（游戏 192k）；-16.0 LUFS / -0.4 dBTP（试听 128k）。

#### L02 · Mr Smith《Circles Round the Sun》
- 出处：https://freemusicarchive.org/music/mr-smith/streamliner/circles-round-the-sun/（Free Music Archive；风格标签：Soundtrack; Instrumental; Bossa Nova）。
- 作者与表演：Mr Smith。Mr Smith（Robin Smith）：加拿大吉他手，FMA 专题介绍其吉他主导的 Latin/Jazz 器乐；FMA 条目标注 Instrumental / AI No。
- 授权：**CC BY 4.0** — https://creativecommons.org/licenses/by/4.0。
- 文件：`public/audio/cl-circles-round-the-sun.mp3`（从 `audio/` 引用同名）。处理：仅统一响度到约 −16 LUFS、首尾加极短淡入淡出并转码，保留原录音主体。游戏 192 kbps 与中台 128 kbps 为同一母带的两种码率；完整原件另行归档，不随游戏发布；仓库只收录上列母带转码的游戏版。
- 实测：-16.7 LUFS / -0.3 dBTP（游戏 192k）；-16.5 LUFS / -0.3 dBTP（试听 128k）。

#### L03 · Mr Smith《Be Cool》
- 出处：https://freemusicarchive.org/music/mr-smith/streamliner/be-cool/（Free Music Archive；风格标签：Blues; Jazz; Soundtrack; Instrumental）。
- 作者与表演：Mr Smith。Mr Smith（Robin Smith）：Blues/Jazz 慢热型吉他小品；FMA 条目标注 Instrumental / AI No。
- 授权：**CC BY 4.0** — https://creativecommons.org/licenses/by/4.0。
- 文件：`public/audio/cl-be-cool.mp3`（从 `audio/` 引用同名）。处理：仅统一响度到约 −16 LUFS、首尾加极短淡入淡出并转码，保留原录音主体。游戏 192 kbps 与中台 128 kbps 为同一母带的两种码率；完整原件另行归档，不随游戏发布；仓库只收录上列母带转码的游戏版。
- 实测：-16.0 LUFS / -2.5 dBTP（游戏 192k）；-16.0 LUFS / -2.4 dBTP（试听 128k）。

#### L04 · Jesse Spillane《Been Here Before》
- 出处：https://freemusicarchive.org/music/Jesse_Spillane/the-meeting-place/been-here-before/（Free Music Archive；风格标签：Jazz; Acoustic）。
- 作者与表演：Jesse Spillane。Jesse Spillane：美国宾州键盘手／作曲人，The Meeting Place 原声爵士器乐；FMA 条目标注 Instrumental / AI No。
- 授权：**CC BY 4.0** — https://creativecommons.org/licenses/by/4.0。
- 文件：`public/audio/cl-been-here-before.mp3`（从 `audio/` 引用同名）。处理：仅统一响度到约 −16 LUFS、首尾加极短淡入淡出并转码，保留原录音主体。游戏 192 kbps 与中台 128 kbps 为同一母带的两种码率；完整原件另行归档，不随游戏发布；仓库只收录上列母带转码的游戏版。
- 实测：-16.0 LUFS / -0.4 dBTP（游戏 192k）；-16.0 LUFS / -0.2 dBTP（试听 128k）。

#### T01 · Jesse Spillane《A Short February》
- 出处：https://freemusicarchive.org/music/Jesse_Spillane/the-meeting-place/a-short-february/（Free Music Archive；风格标签：Jazz; Rock）。
- 作者与表演：Jesse Spillane。Jesse Spillane：The Meeting Place 的 Jazz/Rock 器乐，键盘与乐队对话；FMA 条目标注 Instrumental / AI No。
- 授权：**CC BY 4.0** — https://creativecommons.org/licenses/by/4.0。
- 文件：`public/audio/cl-a-short-february.mp3`（从 `audio/` 引用同名）。处理：仅统一响度到约 −16 LUFS、首尾加极短淡入淡出并转码，保留原录音主体。游戏 192 kbps 与中台 128 kbps 为同一母带的两种码率；完整原件另行归档，不随游戏发布；仓库只收录上列母带转码的游戏版。
- 实测：-16.4 LUFS / -0.3 dBTP（游戏 192k）；-16.5 LUFS / -0.3 dBTP（试听 128k）。

#### T02 · Mr Smith《Casino Blue》
- 出处：https://freemusicarchive.org/music/mr-smith/guitarista/casino-blue/（Free Music Archive；风格标签：Soundtrack; Instrumental; Latin Pop）。
- 作者与表演：Mr Smith。Mr Smith（Robin Smith）：Latin Pop 音色的吉他器乐，标题正合适吧台夜色；FMA 条目标注 Instrumental / AI No。
- 授权：**CC BY 4.0** — https://creativecommons.org/licenses/by/4.0。
- 文件：`public/audio/cl-casino-blue.mp3`（从 `audio/` 引用同名）。处理：仅统一响度到约 −16 LUFS、首尾加极短淡入淡出并转码，保留原录音主体。游戏 192 kbps 与中台 128 kbps 为同一母带的两种码率；完整原件另行归档，不随游戏发布；仓库只收录上列母带转码的游戏版。
- 实测：-16.0 LUFS / -3.6 dBTP（游戏 192k）；-16.0 LUFS / -3.8 dBTP（试听 128k）。

#### T03 · Victor Samalot《Que Chilero》
- 出处：https://freemusicarchive.org/music/victor-samalot/single/que-chilero/（Free Music Archive；风格标签：Jazz; Latin America; Latin）。
- 作者与表演：Victor Samalot。Victor Samalot：克利夫兰出道三十余年的拉丁爵士吉他手（All About Jazz），真吉他主奏；FMA 条目标注 Instrumental / AI No。
- 授权：**CC0 1.0** — https://creativecommons.org/publicdomain/zero/1.0/。
- 文件：`public/audio/cl-que-chilero.mp3`（从 `audio/` 引用同名）。处理：仅统一响度到约 −16 LUFS、首尾加极短淡入淡出并转码，保留原录音主体。游戏 192 kbps 与中台 128 kbps 为同一母带的两种码率；完整原件另行归档，不随游戏发布；仓库只收录上列母带转码的游戏版。
- 实测：-16.0 LUFS / -4.1 dBTP（游戏 192k）；-16.0 LUFS / -4.0 dBTP（试听 128k）。

#### T04 · Jesse Spillane《Mint Preserves》
- 出处：https://freemusicarchive.org/music/Jesse_Spillane/the-meeting-place/mint-preserves/（Free Music Archive；风格标签：Jazz; Rock; Funk）。
- 作者与表演：Jesse Spillane。Jesse Spillane：The Meeting Place 的 Jazz/Rock/Funk 器乐，复古键盘与乐队律动；FMA 条目标注 Instrumental / AI No。
- 授权：**CC BY 4.0** — https://creativecommons.org/licenses/by/4.0。
- 文件：`public/audio/cl-mint-preserves.mp3`（从 `audio/` 引用同名）。处理：仅统一响度到约 −16 LUFS、首尾加极短淡入淡出并转码，保留原录音主体。游戏 192 kbps 与中台 128 kbps 为同一母带的两种码率；完整原件另行归档，不随游戏发布；仓库只收录上列母带转码的游戏版。
- 实测：-16.0 LUFS / -1.5 dBTP（游戏 192k）；-16.0 LUFS / -1.3 dBTP（试听 128k）。

#### T05 · Mr Smith《Desert Wind》
- 出处：https://freemusicarchive.org/music/mr-smith/guitarista/desert-wind/（Free Music Archive；风格标签：Rock; Soundtrack; Latin America; Instrumental）。
- 作者与表演：Mr Smith。Mr Smith（Robin Smith）：较慢的 Latin America 摇滚吉他，低频温暖；FMA 条目标注 Instrumental / AI No。
- 授权：**CC BY 4.0** — https://creativecommons.org/licenses/by/4.0。
- 文件：`public/audio/cl-desert-wind.mp3`（从 `audio/` 引用同名）。处理：仅统一响度到约 −16 LUFS、首尾加极短淡入淡出并转码，保留原录音主体。游戏 192 kbps 与中台 128 kbps 为同一母带的两种码率；完整原件另行归档，不随游戏发布；仓库只收录上列母带转码的游戏版。
- 实测：-16.0 LUFS / -3.3 dBTP（游戏 192k）；-16.0 LUFS / -3.3 dBTP（试听 128k）。

#### T06 · Victor Samalot《Latin Groove》
- 出处：https://freemusicarchive.org/music/victor-samalot/single/latin-groove/（Free Music Archive；风格标签：Jazz; Chill-out; Latin）。
- 作者与表演：Victor Samalot。Victor Samalot：CC0 拉丁爵士／Chill-out 吉他，老练而轻快；FMA 条目标注 Instrumental / AI No。
- 授权：**CC0 1.0** — https://creativecommons.org/publicdomain/zero/1.0/。
- 文件：`public/audio/cl-latin-groove.mp3`（从 `audio/` 引用同名）。处理：仅统一响度到约 −16 LUFS、首尾加极短淡入淡出并转码，保留原录音主体。游戏 192 kbps 与中台 128 kbps 为同一母带的两种码率；完整原件另行归档，不随游戏发布；仓库只收录上列母带转码的游戏版。
- 实测：-16.0 LUFS / -4.0 dBTP（游戏 192k）；-16.0 LUFS / -4.7 dBTP（试听 128k）。

#### T07 · Mr Smith《Guitarista》
- 出处：https://freemusicarchive.org/music/mr-smith/guitarista/guitarista/（Free Music Archive；风格标签：Soundtrack; Chill-out; Instrumental）。
- 作者与表演：Mr Smith。Mr Smith（Robin Smith）：Guitarista 同名曲，Chill-out 吉他主奏；FMA 条目标注 Instrumental / AI No。
- 授权：**CC BY 4.0** — https://creativecommons.org/licenses/by/4.0。
- 文件：`public/audio/cl-guitarista.mp3`（从 `audio/` 引用同名）。处理：仅统一响度到约 −16 LUFS、首尾加极短淡入淡出并转码，保留原录音主体。游戏 192 kbps 与中台 128 kbps 为同一母带的两种码率；完整原件另行归档，不随游戏发布；仓库只收录上列母带转码的游戏版。
- 实测：-16.0 LUFS / -2.2 dBTP（游戏 192k）；-16.0 LUFS / -2.1 dBTP（试听 128k）。

#### T08 · Jesse Spillane《Round the Clock》
- 出处：https://freemusicarchive.org/music/Jesse_Spillane/the-meeting-place/round-the-clock/（Free Music Archive；风格标签：Jazz; Rock）。
- 作者与表演：Jesse Spillane。Jesse Spillane：The Meeting Place 的 Jazz/Rock 器乐，动态较丰富、越听越暖；FMA 条目标注 Instrumental / AI No。
- 授权：**CC BY 4.0** — https://creativecommons.org/licenses/by/4.0。
- 文件：`public/audio/cl-round-the-clock.mp3`（从 `audio/` 引用同名）。处理：仅统一响度到约 −16 LUFS、首尾加极短淡入淡出并转码，保留原录音主体。游戏 192 kbps 与中台 128 kbps 为同一母带的两种码率；完整原件另行归档，不随游戏发布；仓库只收录上列母带转码的游戏版。
- 实测：-16.0 LUFS / -1.1 dBTP（游戏 192k）；-16.0 LUFS / -1.0 dBTP（试听 128k）。

### 响度与播放设置

- 新十二首全部重新母带，目标 **−16.0 LUFS**；为保留原录音峰值，个别曲目在真峰值封顶后略低（实际 −16.0 至 −16.7 LUFS），真峰值均不高于 −0.2 dBTP，无削波。文件为 44.1 kHz 立体声：游戏 192 kbps MP3，中台试听 128 kbps MP3。逐首实测见上。
- 新音乐元素播放器音量从旧素材的 0.17 调整为 0.09（约 −5.5 dB）：新母带按需求比旧素材响约 5.5 dB，降低元素音量后吧台里听感与原来一样松弛，不轰头。音效音量未改。
- CC BY 4.0 曲目已写全作者、作品、来源和许可链接，并注明改动（统一响度、极短首尾淡入淡出、转码）。CC0 曲目自愿保留署名。

## 随目录保留的历史音频（不在现役歌单）

以下 8 个旧版文件仍随 `public/audio/` 分发但不进入新版播放列表，授权与旧版仓库说明一致：

- U.S. Army Blues 的六首 CC0 1.0 器乐现场录音（Blues Alley）：`velvet.mp3`《Dance Of The Stargazer》（[出处](https://commons.wikimedia.org/wiki/File:US_Army_Blues_-_03_-_Dance_Of_The_Stargazer.ogg)）、`lobby.mp3`《Oginiland》（[出处](https://commons.wikimedia.org/wiki/File:US_Army_Blues_-_06_-_Oginiland.ogg)）、`cafe.mp3`《Bayou Farewell》（[出处](https://commons.wikimedia.org/wiki/File:US_Army_Blues_-_07_-_Bayou_Farewell.ogg)）、`barbara.mp3`《Barbara》（[出处](https://commons.wikimedia.org/wiki/File:US_Army_Blues_-_09_-_Barbara.ogg)）、`blue.mp3`《BugaBlue》（[出处](https://commons.wikimedia.org/wiki/File:US_Army_Blues_-_10_-_BugaBlue.ogg)）、`walk.mp3`《Walk That Dog》（[出处](https://commons.wikimedia.org/wiki/File:US_Army_Blues_-_11_-_Walk_That_Dog.ogg)）。作者 U.S. Army Blues；授权 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。
- `finale.mp3`：贝多芬《第五交响曲》第一乐章开头约 6.8 秒，Skidmore College Orchestra 演奏、Musopen 录音；出处：[Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Ludwig_van_Beethoven_-_symphony_no._5_in_c_minor,_op._67_-_i._allegro_con_brio.ogg)，授权 Public domain。
- `table.mp3`：旧版牌桌音效素材库，各段为 CC0 录音剪辑；来源见 [大富翁公开仓库的逐项署名](https://github.com/JialaoLiu/QuantumChuGame/blob/main/monopoly2/README.md#声音来源)，授权 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。

## 字体与三维库

- **Smiley Sans（得意黑 / Smile）**：`public/fonts/smile.woff2`，Copyright (c) 2022–2024 atelierAnchor（https://atelier-anchor.com），Reserved Font Name Smiley、得意黑；**SIL Open Font License 1.1**，许可原文随文件保存在 `public/fonts/smile.txt`。
- **Noto Sans SC**：`public/fonts/noto.woff2`，Copyright 2014–2021 Adobe（http://www.adobe.com），Reserved Font Name Source；**SIL Open Font License 1.1**，许可原文随文件保存在 `public/fonts/noto.txt`。
- **three.js r180**：`public/vendor/three.module.min.js`、`public/vendor/three.core.min.js`，Copyright 2010–2025 three.js authors；**MIT License**，许可原文在 `public/vendor/THREE-LICENSE.txt`。以上字体与库均随游戏本地提供，无远程依赖。

## 美术

八位牌友、八哥、鹅总、牌桌与俱乐部场景全部由本项目的 Sculpt 面片脚本现场生成，无外链模型或贴图。
