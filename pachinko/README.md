# 最后一颗（柏青哥）

单人网页小游戏。四台柏青哥，从 1990 年打到 2023 年，不碰按钮大约一个多小时打完，按 PUSH 会更快。手机、平板、电脑都能玩，横屏看得到店里的样子，效果最好。

## 运行

纯静态网页，没有依赖，不用安装也不用构建。把整个 `pachinko` 文件夹放到任意静态网站目录就行，放在子路径（比如 `/pachinko/`）下也可以。`tools` 只是检查用的脚本，不用部署。

静态服务器要做到两点：

- `.js` 返回 `text/javascript`，`.mp4` 返回 `video/mp4`，`.webp` 返回 `image/webp`，`.bin` 返回 `application/octet-stream`。
- `.mp4` 支持分段请求（`Range`），不然 iPhone 和 iPad 放不了视频。Nginx 默认就支持。

本机试玩需要 Node.js 20 或更高版本，在 `pachinko` 目录运行，然后打开 `http://127.0.0.1:8272/`：

```bash
node tools/serve.mjs
```

存档在玩家自己的浏览器里，更新文件不会丢存档。左上角的齿轮里有暂停、音效、音乐、特效和重新开始。

## 改数值

数值都在 `data.js`。改完运行 `node tools/play.mjs 1`，自动打一整局，看每台要多久；前面加 `PUSH=-1` 是完全不按 PUSH。

素材来源见 [CREDITS.md](./CREDITS.md)。
