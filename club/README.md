# 掀盖俱乐部（西式新版）

2 到 8 人联机的深夜牌桌，有德州扑克、大话骰和额头扑克三种玩法，人不够可以加电脑。筹码只是游戏里的数字。西式新版使用本地打包的三维牌桌、人物、字体和配乐，不依赖外部资源。

## 运行

需要 Node.js 20 或更高版本。

```bash
npm ci
npm start
```

默认端口 8820，用环境变量 `PORT`、`HOST` 修改。打开 `http://地址:8820/club/`，开一张新桌，把六位房号给朋友。

## 反向代理

网址路径用 `/club/`，保留末尾斜杠和原始 `Host`，放行 WebSocket：

```nginx
location /club/ {
    proxy_pass http://127.0.0.1:8820;
    proxy_http_version 1.1;
    proxy_set_header Host $http_host;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_read_timeout 1h;
}
```

只启动一个进程。牌局在内存里，更新前先确认没人在玩。

测试：`npm ci && npm test`。音乐、字体和三维库的署名与授权见 [CREDITS.md](./CREDITS.md)；浏览器也可读取随静态资源提供的 `public/audio/CREDITS.md`。
