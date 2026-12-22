# QuantumChuGame

朋友自用的联机小游戏，一个游戏一个文件夹，每个都能单独运行。

| 文件夹 | 游戏 | 人数 | 状态 |
| --- | --- | --- | --- |
| [monopoly2](./monopoly2/) | 环球地产棋（大富翁） | 2 到 8 人联机，可加电脑 | 可部署 |
| [spy/spy-online](./spy/spy-online/) | 间谍过家家（捉迷藏捣蛋） | 最多 8 人联机，可加电脑 | 可部署 |
| [club](./club/) | 掀盖俱乐部（德州扑克、大话骰、额头扑克） | 2 到 8 人联机，可加电脑 | 可部署 |
| [pixel](./pixel/) | 像素矿机（放置挖矿） | 单人 | 可部署（纯静态网页） |

## 给部署的人

需要 Node.js 20 或更高版本。三个游戏各开一个进程，端口不同，互不影响。

| | 大富翁 | 间谍过家家 | 掀盖俱乐部 |
| --- | --- | --- | --- |
| 进入目录 | `monopoly2` | `spy/spy-online` | `club` |
| 安装 | `npm ci --omit=dev` | `npm ci --omit=dev` | `npm ci --omit=dev` |
| 启动 | `npm start` | `npm start` | `npm start` |
| 默认端口 | 8080 | 8818 | 8820 |
| 默认监听 | 127.0.0.1 | 0.0.0.0 | 0.0.0.0 |
| 反向代理路径 | `/monopoly2/` | `/spy/` | `/club/` |

- 端口和监听地址用环境变量 `PORT`、`HOST` 修改。
- 反向代理保留末尾斜杠和原始 `Host`，放行 WebSocket。Nginx 配置示例在各自的 README 里。
- 每个游戏只启动一个进程。

## 更新

1. 在仓库目录 `git pull`。
2. 在对应游戏的目录运行 `npm ci --omit=dev`。
3. 重启这个游戏原来的那一个进程。

**大富翁**：对局会存盘，打到一半也能更新，玩家等几秒会自动回到原座位，当前回合重来。第一次从没有存档的旧版换过来时，正在打的局保不住，请等大家打完。存档默认放在 `monopoly2` 旁边的 `monopoly2-saves`，不要放进网站静态目录。

**间谍过家家、掀盖俱乐部**：对局只在内存里，更新前先确认没人在玩。

## 检查

- 大富翁：在 `monopoly2` 运行 `npm ci && npm test`。
- 间谍过家家：在 `spy/spy-online` 运行 `npm ci && npm test`。
- 掀盖俱乐部：在 `club` 运行 `npm ci && npm test`。

`spy/spy-demo` 是间谍过家家的源码和单机版，直接打开里面的 `index.html` 就能离线玩。部署联机版用不到它。声音和素材来源见 [spy/CREDITS.md](./spy/CREDITS.md)。
