# 小黑屋

单人网页游戏，[A Dark Room](https://github.com/doublespeakgames/adarkroom) 的可视化版：规则、数值、冷却时间和原版一样，文字之外的一切都画了出来。从生一堆火开始，一直玩到结局。电脑、平板、手机都能玩。

## 运行

纯静态网页，没有依赖，不用安装也不用构建。把整个 `darkroom` 文件夹放到任意静态网站目录就行，放在子路径（比如 `/darkroom/`）下也可以。`tools` 只是本机试玩用的，不用部署。

静态服务器要做到：

- `.js` 返回 `text/javascript`，`.css` 返回 `text/css`，`.webp` 返回 `image/webp`。
- `index.html`、`.js`、`.css` 返回 `Cache-Control: no-cache`，这样更新后大家刷新就能看到。
- 建议给 `.js` 开 gzip。

需要支持 WebGL 2 的浏览器。

本机试玩需要 Node.js 20 或更高版本，在 `darkroom` 目录运行，然后打开 `http://localhost:8824/`：

```bash
node tools/serve.mjs
```

存档在玩家自己的浏览器里，更新文件不会丢存档。存档用的名字都以 `darkroom-` 开头，不影响同一网站的其他游戏。

## 文件

- `adr/`：原版游戏的代码和中文文案，改动列在 [adr/LOAD.md](./adr/LOAD.md)
- `src/`：画面、声音和界面；`src/bridge.js` 把原版的状态和动作接到画面上
- `art/`、`tex/`、`snd/`：模型、贴图、声音；`art/s/` 是手机和平板用的小贴图版

## 许可

原版游戏由 doublespeak games / Michael Townsend 及贡献者制作，按 MPL 2.0 授权，全文见 [LICENSE.md](./LICENSE.md)。素材和程序库的来源见 [CREDITS.md](./CREDITS.md)。
