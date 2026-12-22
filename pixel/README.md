# 像素矿机

单人放置挖矿小游戏。飞机自己飞、自己打，玩家负责升级武器、点科技树、觉醒和重生。手机、平板、电脑都能玩。

## 运行

纯静态网页，没有依赖，不用安装也不用构建。把整个 `pixel` 文件夹放到任意静态网站目录就行，放在子路径下也可以。`tools` 只是检查用的脚本，不用部署。

本机试玩需要 Node.js 20 或更高版本，在 `pixel` 目录运行：

```bash
node tools/serve.mjs
```

存档在玩家自己的浏览器里，更新文件不会丢存档。

## 改数值

所有数值都在 `data.js`，改完可以跑：

- `node tools/play.mjs seed=7`：自动玩一遍，看通关时间
- `node tools/snap.mjs 7 snap.json`，再 `node tools/weigh.mjs snap.json 4,8,12`：在真实进度里比较同等级武器的强弱
- `node tools/stuck.mjs`：查会不会卡死
- `node tools/crack.mjs`：查存档和血量
- `node tools/ults.mjs seed=7`：看每个觉醒大招每次打碎几块
