# 大富翁 · 对局音乐 CREDITS

本文件记录四张地图的对局轮播、决战号角与牌桌音效的作者、出处与授权。

## 轮播规则

- `public/lounge.js` 按 `mode` 读取各图歌单，首轮严格按表列顺序；一首播完接下一首，整轮播完后对下一轮洗牌，且新轮第一首不会与上一轮末首同名。整局不会单曲循环。
- **上海 `std`（12 首）**：现役六首全部保留，与新六首交错排列，避免同队录音扎堆。
- **快速 `fast`（11 首）**：与上海共用六首现役 + 五首新曲，顺序更紧凑；一轮名义时长 27:31，计入 3.5 秒交叉重叠后墙钟约 26:53。上海一轮名义 29:51，实际墙钟约 29:09；两者在 60–80 分钟一局里都约播 2–3 轮。
- **迪拜 `dubai`（9 首）**：只播放 `db-` 开头的九首新母带，不包含任何上海曲目或旧曲。首轮顺序：`db-footsteps-sand → db-coffee-hookah → db-desert-sands → db-mystic-crayon → db-desert-winds → db-celestial-sands → db-goldfinch → db-low-whistle → db-eastern-wind`。
- **威尼斯 `venice`（9 首）**：只播放 `vn-` 开头的九首新母带，不包含任何上海曲目或旧曲。首轮顺序：`vn-spring-strings → vn-two-mandolins → vn-autumn-strings → vn-spring-accordion → vn-polka → vn-autumn-accordion → vn-boat-song-1 → vn-boat-song-2 → vn-gondola-song`。
- **衔接**：每首曲目末尾 3.5 秒与下一首开头做等功率交叉淡化（正弦/余弦曲线），旧曲淡出、新曲同时淡入，没有硬切或静音空档。正常轮换、大厅换地图都使用同一 3.5 秒曲线；首次起播、暂停恢复另按 WebAudio 时钟处理。
- **决战/结算**：上海、快速图保持原来的贝多芬第五交响曲号角 `finale.mp3`；迪拜、威尼斯不请求也不播放 `finale.mp3`，宣布决战时用同一 3.5 秒等功率交叉切到本图收尾曲（迪拜 `db-eastern-wind`，威尼斯 `vn-gondola-song`），之后继续本图九首的轮播。牌桌音效独立保留。

### 上海 `std` 顺序（12 首）

| 顺位 | 文件 | 作者 / 演奏《作品》 | 授权 | 说明 |
|---|---|---|---|---|
| 1 | `velvet.mp3` | U.S. Army Blues《Dance Of The Stargazer》 | CC0 1.0 | 现役原文件，未重录未改文件 |
| 2 | `sh-sheridan-square.mp3` | U.S. Air Force Band, Airmen of Note（作曲/编曲 SMSgt Kevin Cerovich）《Sheridan Square》 | Public domain | 新曲；适合走路｜亮晶晶的摇摆 |
| 3 | `lobby.mp3` | U.S. Army Blues《Oginiland》 | CC0 1.0 | 现役原文件，未重录未改文件 |
| 4 | `sh-kellis-number.mp3` | U.S. Army Blues（作曲 Regan Brough）《Kelli’s Number》 | CC0 1.0 | 新曲；适合大厅｜带点俏皮的暖场 |
| 5 | `cafe.mp3` | U.S. Army Blues《Bayou Farewell》 | CC0 1.0 | 现役原文件，未重录未改文件 |
| 6 | `sh-not-on-the-bus.mp3` | U.S. Army Blues（作曲 Matt Niess；长号 Matt Niess、小号 Graham Breedlove 等）《Not On The Bus》 | CC0 1.0 | 新曲；适合走路｜大乐队开路的劲头 |
| 7 | `barbara.mp3` | U.S. Army Blues《Barbara》 | CC0 1.0 | 现役原文件，未重录未改文件 |
| 8 | `sh-sakura.mp3` | U.S. Air Force Band, Airmen of Note（传统曲调《樱花》；编曲 Master Sgt. Jeff Martin）《Sakura》 | Public domain | 新曲；适合大厅｜热闹、有精神的迎客曲 |
| 9 | `blue.mp3` | U.S. Army Blues《BugaBlue》 | CC0 1.0 | 现役原文件，未重录未改文件 |
| 10 | `sh-reunion-dues.mp3` | U.S. Air Force Band, Airmen of Note（作曲 SMSgt Mike Crotty）《Reunion Dues》 | Public domain | 新曲；适合对局｜不抢思路的舒展铜管 |
| 11 | `walk.mp3` | U.S. Army Blues《Walk That Dog》 | CC0 1.0 | 现役原文件，未重录未改文件 |
| 12 | `sh-uno-mas.mp3` | U.S. Air Force Band, Airmen of Note（作曲 Roger Hogan）《Uno Mas》 | Public domain | 新曲；适合大厅｜换换口味的拉丁风味 |

### 快速 `fast` 顺序（11 首）

`velvet → sh-sheridan-square → lobby → sh-not-on-the-bus → cafe → sh-sakura → barbara → sh-reunion-dues → walk → sh-uno-mas → blue`

现役六首沿用 `public/audio/` 的原文件；五首新曲映射：`sh-sheridan-square`=S03、`sh-not-on-the-bus`=S01、`sh-sakura`=S06、`sh-reunion-dues`=S05、`sh-uno-mas`=S04。快速图没有编入《Kelli’s Number》。

## 现役六首（未改动）

U.S. Army Blues 在美国华盛顿 Blues Alley 的现场器乐录音；Wikimedia Commons 标注 **CC0 1.0**，项目原有资料已逐首核对来源。原文件、原响度均未改。

| 文件 | 原曲 | 来源 | 授权 |
|---|---|---|---|
| `velvet.mp3` | Dance Of The Stargazer | [US Army Blues – 03 - Dance Of The Stargazer](https://commons.wikimedia.org/wiki/File:US_Army_Blues_-_03_-_Dance_Of_The_Stargazer.ogg) | CC0 1.0 |
| `lobby.mp3` | Oginiland | [US Army Blues – 06 - Oginiland](https://commons.wikimedia.org/wiki/File:US_Army_Blues_-_06_-_Oginiland.ogg) | CC0 1.0 |
| `cafe.mp3` | Bayou Farewell | [US Army Blues – 07 - Bayou Farewell](https://commons.wikimedia.org/wiki/File:US_Army_Blues_-_07_-_Bayou_Farewell.ogg) | CC0 1.0 |
| `barbara.mp3` | Barbara | [US Army Blues – 09 - Barbara](https://commons.wikimedia.org/wiki/File:US_Army_Blues_-_09_-_Barbara.ogg) | CC0 1.0 |
| `blue.mp3` | BugaBlue | [US Army Blues – 10 - BugaBlue](https://commons.wikimedia.org/wiki/File:US_Army_Blues_-_10_-_BugaBlue.ogg) | CC0 1.0 |
| `walk.mp3` | Walk That Dog | [US Army Blues – 11 - Walk That Dog](https://commons.wikimedia.org/wiki/File:US_Army_Blues_-_11_-_Walk_That_Dog.ogg) | CC0 1.0 |

新曲均另行查找、母带后以新文件名加入；旧文件未覆盖。

## 新增六首：作者、出处、授权与制作说明

### S01 · Not On The Bus — U.S. Army Blues
- 游戏文件：`public/audio/sh-not-on-the-bus.mp3`
- 作者 / 演奏：U.S. Army Blues（作曲 Matt Niess；长号 Matt Niess、小号 Graham Breedlove 等）
- 出处：https://commons.wikimedia.org/wiki/File:US_Army_Blues_-_04_-_Not_On_The_Bus.ogg
- 来源曲库：Live at Blues Alley（2010 现场）；官方公开资源（美国空军 Public Domain Music / Wikimedia Commons），真人乐队编制现场或录音室录制。
- 授权：**CC0 1.0** — https://creativecommons.org/publicdomain/zero/1.0/
- 剪辑：游戏版取 2:40–5:00 的器乐段（2:20），首尾加短淡入淡出；原件为全场 8:20 现场录音，已完整归档。美国陆军布鲁斯乐团（U.S. Army Blues）在 Blues Alley 的现场真人乐队录音；Wikimedia Commons 标注 CC0 1.0。
- 实测响度：-16.0 LUFS / -4.1 dBTP（游戏 192k）；-16.0 LUFS / -3.7 dBTP（试听 128k）
- 原件：完整未剪的母带另行归档，不随游戏发布；仓库只收录上列游戏版。

### S02 · Kelli’s Number — U.S. Army Blues
- 游戏文件：`public/audio/sh-kellis-number.mp3`
- 作者 / 演奏：U.S. Army Blues（作曲 Regan Brough）
- 出处：https://commons.wikimedia.org/wiki/File:US_Army_Blues_-_08_-_Kellis_Number.ogg
- 来源曲库：Live at Blues Alley（2010 现场）；官方公开资源（美国空军 Public Domain Music / Wikimedia Commons），真人乐队编制现场或录音室录制。
- 授权：**CC0 1.0** — https://creativecommons.org/publicdomain/zero/1.0/
- 剪辑：游戏版取 0:55–3:15 的器乐段（2:20），首尾加短淡入淡出；原件为全场 6:05 现场录音，已完整归档。美国陆军布鲁斯乐团（U.S. Army Blues）在 Blues Alley 的现场真人乐队录音；Wikimedia Commons 标注 CC0 1.0。
- 实测响度：-16.0 LUFS / -4.7 dBTP（游戏 192k）；-16.0 LUFS / -4.3 dBTP（试听 128k）
- 原件：完整未剪的母带另行归档，不随游戏发布；仓库只收录上列游戏版。

### S03 · Sheridan Square — Airmen of Note
- 游戏文件：`public/audio/sh-sheridan-square.mp3`
- 作者 / 演奏：U.S. Air Force Band, Airmen of Note（作曲/编曲 SMSgt Kevin Cerovich）
- 出处：https://commons.wikimedia.org/wiki/File:Sheridan_Square_-_Airmen_of_Note_-_United_States_Air_Force_Band.mp3
- 来源曲库：Air Power!（2019）；官方公开资源（美国空军 Public Domain Music / Wikimedia Commons），真人乐队编制现场或录音室录制。
- 授权：**Public domain** — https://www.music.af.mil/Multimedia/Music/Public-Domain-Music/
- 剪辑：游戏版取 0:12–2:32 的摇摆段（2:20），尾段顺势淡出；原件 4:07 已完整归档。美国空军乐队 Airmen of Note 的真人乐队编制录音；美国空军 Public Domain Music 官方公开曲库，Wikimedia Commons 标注 Public domain。
- 实测响度：-16.0 LUFS / -4.7 dBTP（游戏 192k）；-16.0 LUFS / -4.4 dBTP（试听 128k）
- 原件：完整未剪的母带另行归档，不随游戏发布；仓库只收录上列游戏版。

### S04 · Uno Mas — Airmen of Note
- 游戏文件：`public/audio/sh-uno-mas.mp3`
- 作者 / 演奏：U.S. Air Force Band, Airmen of Note（作曲 Roger Hogan）
- 出处：https://commons.wikimedia.org/wiki/File:Uno_Mas_-_Airmen_of_Note_-_United_States_Air_Force_Band.mp3
- 来源曲库：60 Years of the Airmen of Note（原录 1972）；官方公开资源（美国空军 Public Domain Music / Wikimedia Commons），真人乐队编制现场或录音室录制。
- 授权：**Public domain** — https://www.music.af.mil/Multimedia/Music/Public-Domain-Music/
- 剪辑：游戏版取 0:12–2:42（2:30），首尾加短淡入淡出；原件 3:51 已完整归档。美国空军乐队 Airmen of Note 的真人乐队编制录音；美国空军 Public Domain Music 官方公开曲库，Wikimedia Commons 标注 Public domain。
- 实测响度：-16.0 LUFS / -2.3 dBTP（游戏 192k）；-16.0 LUFS / -1.6 dBTP（试听 128k）
- 原件：完整未剪的母带另行归档，不随游戏发布；仓库只收录上列游戏版。

### S05 · Reunion Dues — Airmen of Note
- 游戏文件：`public/audio/sh-reunion-dues.mp3`
- 作者 / 演奏：U.S. Air Force Band, Airmen of Note（作曲 SMSgt Mike Crotty）
- 出处：https://commons.wikimedia.org/wiki/File:USAF_Band_Reunion_Dues.ogg
- 来源曲库：USAF Band Airmen of Note；官方公开资源（美国空军 Public Domain Music / Wikimedia Commons），真人乐队编制现场或录音室录制。
- 授权：**Public domain** — https://www.music.af.mil/Multimedia/Music/Public-Domain-Music/
- 剪辑：游戏版取 1:30–4:00（2:30），首尾加较柔淡入淡出；原件 6:51 已完整归档。美国空军乐队 Airmen of Note 的真人乐队编制录音；美国空军 Public Domain Music 官方公开曲库，Wikimedia Commons 标注 Public domain。
- 实测响度：-16.0 LUFS / -0.3 dBTP（游戏 192k）；-16.0 LUFS / -0.4 dBTP（试听 128k）
- 原件：完整未剪的母带另行归档，不随游戏发布；仓库只收录上列游戏版。

### S06 · Sakura — Airmen of Note
- 游戏文件：`public/audio/sh-sakura.mp3`
- 作者 / 演奏：U.S. Air Force Band, Airmen of Note（传统曲调《樱花》；编曲 Master Sgt. Jeff Martin）
- 出处：https://commons.wikimedia.org/wiki/File:Sakura_-_Airmen_of_Note_-_United_States_Air_Force_Band.mp3
- 来源曲库：Global Reach（2018）；官方公开资源（美国空军 Public Domain Music / Wikimedia Commons），真人乐队编制现场或录音室录制。
- 授权：**Public domain** — https://www.music.af.mil/Multimedia/Music/Public-Domain-Music/
- 剪辑：游戏版取 1:40–4:10 的器乐段（2:30），首尾加短淡入淡出；原件 5:53 已完整归档。美国空军乐队 Airmen of Note 的真人乐队编制录音；美国空军 Public Domain Music 官方公开曲库，Wikimedia Commons 标注 Public domain。
- 实测响度：-16.0 LUFS / -3.4 dBTP（游戏 192k）；-16.0 LUFS / -2.6 dBTP（试听 128k）
- 原件：完整未剪的母带另行归档，不随游戏发布；仓库只收录上列游戏版。

## 迪拜、威尼斯新增：作者、出处、授权与制作说明

### 迪拜 `dubai`（9 首）

- **D1-01 · Mid-Air Machine《Only Our Footsteps in the Sand》 → `public/audio/db-footsteps-sand.mp3`**
  - 出处：https://freemusicarchive.org/music/Ask%20Again/everywhere-outside-world-fusion-1/only-our-footsteps-in-the-sand/
  - 授权：**CC BY 4.0** — https://creativecommons.org/licenses/by/4.0/
  - 制作（已修改原录音）：原文件为-14.89 LUFS 的MP3原件；解码后截取 0.70–131.52 秒区间，裁掉首尾长静音/硬尾，去开头长静音（从0.08s淡入）、尾0.30s淡出；线性增益 -1.11 dB；转 44.1 kHz / 192 kbps 立体声 MP3。实测 **-16.3 LUFS / -1.20 dBTP**（2.18 分钟）。
- **D1-02 · Tommaso Croce《Coffee & Hookah》 → `public/audio/db-coffee-hookah.mp3`**
  - 出处：https://freemusicarchive.org/music/Dilating_Times/closed-gates/coffee-hookah/
  - 授权：**CC BY 4.0** — https://creativecommons.org/licenses/by/4.0/
  - 制作（已修改原录音）：原文件为-17.04 LUFS 的MP3原件；解码后截取 0.00–274.76 秒区间，裁掉首尾长静音/硬尾，首0.08s淡入、尾0.30s淡出；两遍 EBU R128 后动态响度归一（峰值保护）；转 44.1 kHz / 192 kbps 立体声 MP3。实测 **-16.3 LUFS / -1.16 dBTP**（4.58 分钟）。
- **D1-03 · Art Flower《Desert Sands》 → `public/audio/db-desert-sands.mp3`**
  - 出处：https://freemusicarchive.org/music/art-flower/port-of-call/art-flower-desert-sands/
  - 授权：**CC0 1.0** — https://creativecommons.org/publicdomain/zero/1.0/
  - 制作（已修改原录音）：原文件为-21.05 LUFS 的MP3原件；解码后截取 1.55–247.70 秒区间，裁掉首尾长静音/硬尾，去开头长静音（从0.08s淡入）、尾0.30s淡出；两遍 EBU R128 后动态响度归一（峰值保护）；转 44.1 kHz / 192 kbps 立体声 MP3。实测 **-16.3 LUFS / -1.52 dBTP**（4.10 分钟）。
- **D2-01 · Tommaso Croce《Mystic Crayon》 → `public/audio/db-mystic-crayon.mp3`**
  - 出处：https://freemusicarchive.org/music/Dilating_Times/novo-dia/mystic-crayon/
  - 授权：**CC BY 4.0** — https://creativecommons.org/licenses/by/4.0/
  - 制作（已修改原录音）：原文件为-22.81 LUFS 的MP3原件；解码后截取 0.00–318.70 秒区间，裁掉首尾长静音/硬尾，首0.08s淡入、尾0.30s淡出；两遍 EBU R128 后动态响度归一（峰值保护）；转 44.1 kHz / 192 kbps 立体声 MP3。实测 **-16.3 LUFS / -0.91 dBTP**（5.31 分钟）。
- **D2-02 · Ketsa《Desert Winds》 → `public/audio/db-desert-winds.mp3`**
  - 出处：https://freemusicarchive.org/music/Ketsa/concrete-flowers/desert-winds-1/
  - 授权：**CC BY 4.0** — https://creativecommons.org/licenses/by/4.0/
  - 制作（已修改原录音）：原文件为-10.13 LUFS 的MP3原件；解码后截取 0.00–223.45 秒区间，裁掉首尾长静音/硬尾，首0.08s淡入、尾0.50s淡出；线性增益 -5.87 dB；转 44.1 kHz / 192 kbps 立体声 MP3。实测 **-16.3 LUFS / -6.02 dBTP**（3.72 分钟）。
- **D2-03 · Purrple Cat《Celestial Sands》 → `public/audio/db-celestial-sands.mp3`**
  - 出处：https://freemusicarchive.org/music/purrple-cat/sea-of-stars-2/celestial-sands/
  - 授权：**CC BY 4.0** — https://creativecommons.org/licenses/by/4.0/
  - 制作（已修改原录音）：原文件为-13.56 LUFS 的MP3原件；解码后截取 0.00–170.39 秒区间，裁掉首尾长静音/硬尾，首0.08s淡入、尾0.30s淡出；线性增益 -2.44 dB；转 44.1 kHz / 192 kbps 立体声 MP3。实测 **-16.3 LUFS / -2.82 dBTP**（2.84 分钟）。
- **D3-01 · Axletree《Goldfinch: Flight to the North》 → `public/audio/db-goldfinch.mp3`**
  - 出处：https://freemusicarchive.org/music/Axletree/erthe/goldfinch-flight-to-the-north/
  - 授权：**CC BY 4.0** — https://creativecommons.org/licenses/by/4.0/
  - 制作（已修改原录音）：原文件为-16.59 LUFS 的MP3原件；解码后截取 3.37–189.02 秒区间，裁掉首尾长静音/硬尾，去开头长静音（从0.08s淡入）、尾0.30s淡出；线性增益 +0.59 dB；转 44.1 kHz / 192 kbps 立体声 MP3。实测 **-16.3 LUFS / -1.28 dBTP**（3.09 分钟）。
- **D3-02 · Axletree《Fath Mo Bhuartha》 → `public/audio/db-low-whistle.mp3`**
  - 出处：https://freemusicarchive.org/music/Axletree/meditations-on-a-low-whistle-atmospheric-flute-ongoing-project/fath-mo-bhuartha-1/
  - 授权：**CC BY 4.0** — https://creativecommons.org/licenses/by/4.0/
  - 制作（已修改原录音）：原文件为-18.08 LUFS 的MP3原件；解码后截取 8.80–262.98 秒区间，裁掉首尾长静音/硬尾，去开头长静音（从0.08s淡入）、尾0.35s淡出；线性增益 +2.08 dB；转 44.1 kHz / 192 kbps 立体声 MP3。实测 **-16.3 LUFS / -2.98 dBTP**（4.24 分钟）。
- **D3-03 · Matthew C. Wright《Dreamy Royalty Free Acoustic Guitar - “Eastern Wind”》 → `public/audio/db-eastern-wind.mp3`**
  - 出处：https://freemusicarchive.org/music/matthew-c-wright/gentle-acoustic-guitar-lakevale-drive/dreamy-royalty-free-acoustic-guitar-eastern-wind/
  - 授权：**CC BY 4.0** — https://creativecommons.org/licenses/by/4.0/
  - 制作（已修改原录音）：原文件为-18.02 LUFS 的MP3原件；解码后截取 0.00–125.50 秒区间，裁掉首尾长静音/硬尾，首0.08s淡入、尾0.25s淡出；两遍 EBU R128 后动态响度归一（峰值保护）；转 44.1 kHz / 192 kbps 立体声 MP3。实测 **-16.4 LUFS / -1.26 dBTP**（2.09 分钟）。

### 威尼斯 `venice`（9 首）

- **V1-01 · The Modena Chamber Orchestra《Vivaldi: The Four Seasons, Spring RV 269 — I. Allegro》 → `public/audio/vn-spring-strings.mp3`**
  - 出处：https://commons.wikimedia.org/wiki/File:The_Modena_Chamber_Orchestra_-_Vivaldi%27s_Spring,_RV_269_-_I._Allegro.ogg
  - 授权：**Public domain**（Wikimedia Commons 标注 PDM-owner（版权人放弃权利）；演奏来自 Musopen） — https://commons.wikimedia.org/wiki/File:The_Modena_Chamber_Orchestra_-_Vivaldi%27s_Spring,_RV_269_-_I._Allegro.ogg
  - 制作（已修改原录音）：原文件为-20.38 LUFS 的Ogg Vorbis原件；解码后截取 0.00–214.01 秒区间，裁掉首尾长静音/硬尾，首0.08s淡入、尾0.25s淡出；两遍 EBU R128 后动态响度归一（峰值保护）；转 44.1 kHz / 192 kbps 立体声 MP3。实测 **-16.3 LUFS / -1.12 dBTP**（3.57 分钟）。
- **V1-02 · The Modena Chamber Orchestra《Vivaldi: Concerto for 2 Mandolins in G major RV 532 — I. Allegro》 → `public/audio/vn-two-mandolins.mp3`**
  - 出处：https://commons.wikimedia.org/wiki/File:The_Modena_Chamber_Orchestra_-_Vivaldi%27s_Concerto_for_2_Mandolins_in_G_major,_RV_532_-_I._Allegro.ogg
  - 授权：**Public domain**（Wikimedia Commons 标注 PDM-owner（版权人放弃权利）；演奏来自 Musopen） — https://commons.wikimedia.org/wiki/File:The_Modena_Chamber_Orchestra_-_Vivaldi%27s_Concerto_for_2_Mandolins_in_G_major,_RV_532_-_I._Allegro.ogg
  - 制作（已修改原录音）：原文件为-17.17 LUFS 的Ogg Vorbis原件；解码后截取 0.38–302.19 秒区间，裁掉首尾长静音/硬尾，去开头长静音（从0.08s淡入）、尾0.30s淡出；两遍 EBU R128 后动态响度归一（峰值保护）；转 44.1 kHz / 192 kbps 立体声 MP3。实测 **-16.3 LUFS / -1.12 dBTP**（5.03 分钟）。
- **V1-03 · The Modena Chamber Orchestra《Vivaldi: The Four Seasons, Autumn RV 293 — I. Allegro》 → `public/audio/vn-autumn-strings.mp3`**
  - 出处：https://commons.wikimedia.org/wiki/File:The_Modena_Chamber_Orchestra_-_Vivaldi%27s_Autumn,_RV_293_-_I._Allegro.ogg
  - 授权：**Public domain**（Wikimedia Commons 标注 PDM-owner（版权人放弃权利）；演奏来自 Musopen） — https://commons.wikimedia.org/wiki/File:The_Modena_Chamber_Orchestra_-_Vivaldi%27s_Autumn,_RV_293_-_I._Allegro.ogg
  - 制作（已修改原录音）：原文件为-20.47 LUFS 的Ogg Vorbis原件；解码后截取 0.00–329.34 秒区间，裁掉首尾长静音/硬尾，首0.08s淡入、尾0.25s淡出；两遍 EBU R128 后动态响度归一（峰值保护）；转 44.1 kHz / 192 kbps 立体声 MP3。实测 **-16.4 LUFS / -1.03 dBTP**（5.49 分钟）。
- **V2-01 · Paul De Bra（手风琴乐团改编）《Vivaldi: Spring RV 269 — I. Allegro（Accordion Orchestra）》 → `public/audio/vn-spring-accordion.mp3`**
  - 出处：https://commons.wikimedia.org/wiki/File:Paul_De_Bra_-_Vivaldi%27s_Spring,_RV_269_-_I._Allegro_(Accordion_Orchestra).ogg
  - 授权：**CC BY 4.0** — https://creativecommons.org/licenses/by/4.0/
  - 制作（已修改原录音）：原文件为-17.61 LUFS 的Ogg Vorbis原件；解码后截取 1.23–188.99 秒区间，裁掉首尾长静音/硬尾，去开头长静音（从0.08s淡入）、尾0.30s淡出；两遍 EBU R128 后动态响度归一（峰值保护）；转 44.1 kHz / 192 kbps 立体声 MP3。实测 **-16.3 LUFS / -1.16 dBTP**（3.13 分钟）。
- **V2-02 · Akkordeonorchester Hof（指挥 Torsten Petzold）／作曲 Johann Strauss Sohn《Tritsch-Tratsch Polka（手风琴乐团现场）》 → `public/audio/vn-polka.mp3`**
  - 出处：https://commons.wikimedia.org/wiki/File:Akkordeonorchester_Hof_-_Tritsch-Tratsch_Polka_-_audio.ogg
  - 授权：**Public domain**（Wikimedia Commons 标注 Public domain，表演者释出） — https://commons.wikimedia.org/wiki/File:Akkordeonorchester_Hof_-_Tritsch-Tratsch_Polka_-_audio.ogg
  - 制作（已修改原录音）：原文件为-17.88 LUFS 的Ogg Vorbis原件；解码后截取 0.00–156.86 秒区间，裁掉首尾长静音/硬尾，首0.08s淡入、尾0.25s淡出；两遍 EBU R128 后动态响度归一（峰值保护）；转 44.1 kHz / 192 kbps 立体声 MP3。实测 **-16.1 LUFS / -0.94 dBTP**（2.61 分钟）。
- **V2-03 · Paul De Bra（手风琴乐团改编）《Vivaldi: Autumn RV 293 — III. Allegro（Accordion Orchestra）》 → `public/audio/vn-autumn-accordion.mp3`**
  - 出处：https://commons.wikimedia.org/wiki/File:Paul_De_Bra_-_Vivaldi%27s_Autumn,_RV_293_-_III._Allegro_(Accordion_Orchestra).ogg
  - 授权：**CC BY 4.0** — https://creativecommons.org/licenses/by/4.0/
  - 制作（已修改原录音）：原文件为-16.86 LUFS 的Ogg Vorbis原件；解码后截取 1.36–196.95 秒区间，裁掉首尾长静音/硬尾，去开头长静音（从0.08s淡入）、尾0.30s淡出；两遍 EBU R128 后动态响度归一（峰值保护）；转 44.1 kHz / 192 kbps 立体声 MP3。实测 **-16.3 LUFS / -1.11 dBTP**（3.26 分钟）。
- **V3-01 · FAE Piano cafe《Mendelssohn: Songs Without Words, Op. 19b No. 6 — Venetian Boat Song No. 1》 → `public/audio/vn-boat-song-1.mp3`**
  - 出处：https://commons.wikimedia.org/wiki/File:FAE_Piano_cafe_-_Mendelssohn%27s_Songs_Without_Words,_Book_1,_Op._19b,_No._6,_Andante_sostenuto_(Venetian_Boat_Song_No._1),_MWV_U_78.ogg
  - 授权：**CC BY 3.0** — https://creativecommons.org/licenses/by/3.0/
  - 制作（已修改原录音）：原文件为-20.04 LUFS 的Ogg Vorbis原件；解码后截取 0.00–124.03 秒区间，裁掉首尾长静音/硬尾，首0.08s淡入、尾0.25s淡出；两遍 EBU R128 后动态响度归一（峰值保护）；转 44.1 kHz / 192 kbps 立体声 MP3。实测 **-16.3 LUFS / -1.24 dBTP**（2.07 分钟）。
- **V3-02 · FAE Piano cafe《Mendelssohn: Songs Without Words, Op. 30 No. 6 — Venetian Boat Song No. 2》 → `public/audio/vn-boat-song-2.mp3`**
  - 出处：https://commons.wikimedia.org/wiki/File:FAE_Piano_cafe_-_Mendelssohn%27s_Songs_Without_Words,_Book_2,_Op._30,_No._6,_Allegretto_tranquillo_(Venetian_Boat_Song_No._2),_MWV_U_110.ogg
  - 授权：**CC BY 3.0** — https://creativecommons.org/licenses/by/3.0/
  - 制作（已修改原录音）：原文件为-17.77 LUFS 的Ogg Vorbis原件；解码后截取 0.00–128.09 秒区间，裁掉首尾长静音/硬尾，首0.08s淡入、尾0.25s淡出；两遍 EBU R128 后动态响度归一（峰值保护）；转 44.1 kHz / 192 kbps 立体声 MP3。实测 **-16.2 LUFS / -1.24 dBTP**（2.13 分钟）。
- **V3-03 · Membeth（钢琴）／作曲 Felix Mendelssohn《Mendelssohn: Venetian Gondola Song No. 2, Op. 30 No. 6》 → `public/audio/vn-gondola-song.mp3`**
  - 出处：https://commons.wikimedia.org/wiki/File:Mendelssohn.Venetianisches.Gondellied.opus.30.6.ogg
  - 授权：**CC0 1.0** — https://creativecommons.org/publicdomain/zero/1.0/
  - 制作（已修改原录音）：原文件为-20.06 LUFS 的Ogg Vorbis原件；解码后截取 0.00–181.35 秒区间，裁掉首尾长静音/硬尾，首0.08s淡入、尾0.30s淡出；两遍 EBU R128 后动态响度归一（峰值保护）；转 44.1 kHz / 192 kbps 立体声 MP3。实测 **-16.4 LUFS / -1.22 dBTP**（3.02 分钟）。

## 决战号角与牌桌音效（非轮播曲目）

- `finale.mp3`：路德维希·范·贝多芬《C 小调第五交响曲》作品 67 第一乐章（Allegro con brio），由 **Skidmore College Orchestra** 演奏、Musopen 录音。出处：[Wikimedia Commons 音频页](https://commons.wikimedia.org/wiki/File:Ludwig_van_Beethoven_-_symphony_no._5_in_c_minor,_op._67_-_i._allegro_con_brio.ogg)（原始录音页见页面来源 Musopen）。授权：**Public domain**（Wikimedia Commons 标注 Public domain；演奏录音由乐团释出）。游戏只在宣布决战时取开头约 6.8 秒并用淡出接回轮播曲，文件为 `finale.mp3`。
- `table.mp3` 是牌桌与程序音效素材库，不是轮播歌曲；各段均为 **CC0** 录音剪辑，作者和 Freesound／OpenGameArt 来源逐项列在根目录 `README.md` 的「声音来源」。

## 软件响度与文件处理

- 上海/快速新增六首、迪拜九首、威尼斯九首的母带目标均为 **约 −16 LUFS**、真峰值不高于 −0.3 dBTP；游戏文件统一为 44.1 kHz / 192 kbps 立体声 MP3。实测结果逐首列在上文（城市新曲为 −16.1 至 −16.4 LUFS、真峰值 −0.91 至 −6.02 dBTP）。
- 上海/快速新六首（`sh-`）在旧曲混排时于 `lounge.js` 的独立混音节点设为 0.53 倍增益（约 −5.5 dB），与未改动的旧六首相称。迪拜、威尼斯的新曲也统一使用 0.53 倍播放增益：同图所有曲目同增益等响，跨地图切换时与上海新曲的实际输出电平一致，不突然变响。旧六首原文件的响度未改。
- 旧六首响度原本约为 −19.9 至 −22.7 LUFS，属游戏现役混合基准；上海和快速图继续按原六首与新曲混排。迪拜、威尼斯的 18 首新文件都以各自 EBU R128 实测重新定标，不依赖上海或旧六首的文件。

