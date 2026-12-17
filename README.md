# QuantumChuGame

朋友自用的联机小游戏，一个游戏一个文件夹，每个都能单独运行。

| 文件夹 | 游戏 | 人数 | 状态 |
| --- | --- | --- | --- |
| [monopoly2](./monopoly2/) | 环球地产棋（大富翁） | 2 到 8 人联机，可加电脑 | 可部署 |

## 给部署的人

以大富翁为例，其他游戏看各自文件夹里的 README。

1. 需要 Node.js 20 或更高版本。
2. 在 `monopoly2` 里运行 `npm ci --omit=dev`，再运行 `npm start`。
3. 用环境变量设置端口和监听地址：`PORT`（默认 8080）、`HOST`（默认 127.0.0.1）。
4. 反向代理挂到 `/monopoly2/`，保留末尾斜杠和原始 `Host`，放行 WebSocket（地址是 `/monopoly2/socket`）。Nginx 配置示例见 [monopoly2/README.md](./monopoly2/README.md)。
5. 只启动一个进程。对局存在内存里，重启会丢掉正在打的局，更新前先确认没人在玩。

所有打开同一网址的人在同一桌。需要接入现有大厅、房间或玩家名字时，从 `monopoly2/server.js` 的入座和消息处理改起，规则在 `game.js`，不用动。

检查：`npm ci && npm test`，应全部通过。
