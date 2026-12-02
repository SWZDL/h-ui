<div align="center">

<a href="https://github.com/SWZDL/h-ui"><img src="./docs/images/head-cover.png" alt="H UI" width="150" /></a>

<h1 align="center">H UI</h1>

[English](README.md) / 简体中文

Hysteria2 管理面板，并提供 VLESS 客户端配置与订阅链接管理

<p>
<a href="https://www.gnu.org/licenses/gpl-3.0.html"><img src="https://img.shields.io/github/license/SWZDL/h-ui" alt="License: GPL-3.0"></a>
<a href="https://github.com/SWZDL/h-ui/stargazers"><img src="https://img.shields.io/github/stars/SWZDL/h-ui" alt="GitHub stars"></a>
<a href="https://github.com/SWZDL/h-ui/forks"><img src="https://img.shields.io/github/forks/SWZDL/h-ui" alt="GitHub forks"></a>
<a href="https://github.com/SWZDL/h-ui/releases"><img src="https://img.shields.io/github/v/release/SWZDL/h-ui" alt="GitHub release"></a>
<a href="https://github.com/SWZDL/h-ui/pkgs/container/h-ui"><img src="https://img.shields.io/badge/ghcr.io-h--ui-2496ED" alt="GHCR"></a>
</p>

![cover](./docs/images/cover.png)

</div>

## 主要功能

- 轻量级、资源占用低、易于部署
- 概览页展示系统状态（主机负载与 Hysteria2 服务状态），管理员和用户均可见
- 限制用户流量、用户在线状态、强制用户下线、在线用户数、重设用户流量
- 限制用户同时在线设备数、在线设备数量
- 用户 Hysteria2/VLESS 订阅链接、节点 URL 和二维码，支持导入和导出用户
- 管理 Hysteria2 配置和版本、端口跳跃
- 管理本机 Xray VLESS 入站；h-ui 通过 Xray 本地 API 为账户同步 UUID、统计流量，并执行配额、到期、强制下线和在线设备数限制
- 为账户生成 VLESS URI、Base64 订阅、Clash Meta YAML 和 Loon 节点列表。需在同一台主机安装 Xray；启用 VLESS 管理后，h-ui 可自动配置本地 API 并重启指定的 systemd 服务
- 顶栏展示主机名称与 IP；只对正在运行的代理服务提供订阅和节点链接
- 每个 Xray 客户端都必须归属账户：用户直接扫描节点二维码（不走订阅）的流量同样计入配额，没有 h-ui email 的客户端会被清理，因为其流量无法归属
- 非 h-ui 创建的现有 Xray 用户不会被修改，也不纳入 h-ui 的配额和设备数限制
- 更改 Web 端口、修改 Hysteria2 流量倍数
- Telegram 通知
- 查看、导入和导出系统日志和 Hysteria2 日志
- 多国语言支持: English, 简体中文, Русский
- 页面适配、支持夜间模式、自定义页面主题
- 全新 React 19 + shadcn/ui 前端（默认），可通过 `--web vue` 切回旧版 Vue 前端
- 更多功能等待你发现

## 建议系统

系统: CentOS 8+/Ubuntu 20+/Debian 11+

CPU: x86_64/amd64 arm64/aarch64

内存: ≥ 256MB

## 部署

### 快速安装 (推荐)

安装最新版

```bash
bash <(curl -fsSL https://raw.githubusercontent.com/SWZDL/h-ui/main/install.sh)
```

安装[自定义版本](https://github.com/SWZDL/h-ui/releases)

```bash
bash <(curl -fsSL https://raw.githubusercontent.com/SWZDL/h-ui/main/install.sh) v0.1.2
```

### systemd

下载可执行文件: https://github.com/SWZDL/h-ui/releases

```bash
mkdir -p /usr/local/h-ui/
curl -fsSL https://github.com/SWZDL/h-ui/releases/latest/download/h-ui-linux-amd64 -o /usr/local/h-ui/h-ui && chmod +x /usr/local/h-ui/h-ui
curl -fsSL https://raw.githubusercontent.com/SWZDL/h-ui/main/h-ui.service -o /etc/systemd/system/h-ui.service
# 自定义 Web 端口，默认 8081
# sed -i "s|^ExecStart=.*|ExecStart=/usr/local/h-ui/h-ui -p 8081|" "/etc/systemd/system/h-ui.service"
systemctl daemon-reload
systemctl enable h-ui
systemctl restart h-ui
```

卸载

```bash
systemctl stop h-ui
rm -rf /etc/systemd/system/h-ui.service /usr/local/h-ui/
```

### 容器部署

1. 安装 Docker

   https://docs.docker.com/engine/install/

   ```bash
   bash <(curl -fsSL https://get.docker.com)
   ```

2. 启动容器

   ```bash
   docker pull ghcr.io/swzdl/h-ui

   docker run -d --cap-add=NET_ADMIN \
     --name h-ui --restart always \
     --network=host \
     -v /h-ui/bin:/h-ui/bin \
     -v /h-ui/data:/h-ui/data \
     -v /h-ui/export:/h-ui/export \
     -v /h-ui/logs:/h-ui/logs \
     ghcr.io/swzdl/h-ui
   ```

   > 镜像由发布流程构建并推送到 GHCR。请在 GitHub Packages 中把该包可见性设为
   > **Public**，否则匿名 `docker pull` 会失败。

   自定义 Web 端口，默认 8081

   ```bash
   docker run -d --cap-add=NET_ADMIN \
     --name h-ui --restart always \
     --network=host \
     -v /h-ui/bin:/h-ui/bin \
     -v /h-ui/data:/h-ui/data \
     -v /h-ui/export:/h-ui/export \
     -v /h-ui/logs:/h-ui/logs \
     ghcr.io/swzdl/h-ui \
     ./h-ui -p 8081
   ```

   设置时区，默认 Asia/Shanghai

   ```bash
   docker run -d --cap-add=NET_ADMIN \
     --name h-ui --restart always \
     --network=host \
     -e TZ=Asia/Shanghai \
     -v /h-ui/bin:/h-ui/bin \
     -v /h-ui/data:/h-ui/data \
     -v /h-ui/export:/h-ui/export \
     -v /h-ui/logs:/h-ui/logs \
     ghcr.io/swzdl/h-ui
   ```

卸载

```bash
docker rm -f h-ui
docker rmi ghcr.io/swzdl/h-ui
rm -rf /h-ui
```

## 面板 HTTPS

在「系统配置」中开启面板 HTTPS，并同时填写服务器上的完整证书链（如 `fullchain.pem`）和私钥（如 `privkey.pem`）路径，保存后使用 `https://域名:面板端口/` 访问。证书必须覆盖访问域名；仅将网址中的 `http` 改为 `https` 不会启用 TLS。

配置证书后，同一面板端口上的 HTTP 请求会自动跳转到 HTTPS，保留端口、路径、查询参数及浏览器中的 `#/…` 页面路由；未加密请求不会进入面板 API。未配置证书时仍可使用 HTTP。证书续期后需重启 h-ui 以加载新证书。

## Loon 订阅

Loon 请求（`User-Agent: Loon/…`）会得到纯文本的 `[Proxy]` 节点段而不是 Clash YAML，面板上的订阅二维码可直接在 Loon 中作为订阅添加。

FlClash、Mihomo 及其他 Clash 系列客户端会收到兼容的 Clash YAML。由于同一个订阅链接会按客户端返回不同格式，响应会带上 `Cache-Control: no-store` 和 `Vary: User-Agent`，避免浏览器或 CDN 把某个客户端的结果缓存后发给另一个客户端。Hysteria2 节点的 SNI 会从 ACME 域名或已配置的 TLS 证书中读取。

REALITY 节点会带上 `tls-profile=chrome147`（Safari 或 iOS 指纹会映射为 `safari-ios-26`），即支持 X25519MLKEM768 的 TLS 指纹；因为 Xray v26.9.9 及以上的 REALITY 服务端会静默拒绝不带 X25519MLKEM768 的握手。可在 VLESS 配置的可选字段 `loonTlsProfile` 中覆盖为 `chrome`、`chrome147`、`safari-ios18`、`safari-ios-26`、`default` 或 `global`。Loon 不支持 gRPC 传输，此时会直接返回错误，而不是下发一个必然失败的节点。

## 在线状态

面板会合并 Hysteria2 活跃 QUIC 会话和 Xray 活跃来源 IP。概览顶部显示合并后的在线用户/设备总数，服务卡片则分别显示各协议自己的统计。单个账户的设备数取两种协议中较大的一个，而不是简单相加。Xray 按唯一来源 IP 统计，因此多人经同一 NAT 出口时可能只算作一个设备。成功的统计快照缓存 5 秒；某个协议接口短暂失败时，会继续使用该协议最近 60 秒内的快照；账户列表在页面可见时每 30 秒自动刷新。

## 默认安装信息

- 面板端口: 8081
- SSH 本地转发端口: 8082

自动安装([install.sh](install.sh)):

- 登录用户名/密码: 随机6位字符
- 连接密码: {登录用户名}.{登录密码}

手动安装:

- 登录用户名/密码: sysadmin/sysadmin
- 连接密码: sysadmin.sysadmin

注意: 所有账户均可登录。普通用户只能查看自己的配额、流量、订阅链接与节点链接，管理功能仅管理员可用。

## 系统升级

在管理后台将用户、系统配置、Hysteria2 配置导出，重新部署最新版的 h-ui，部署完成之后在管理后台将数据导入

## 常见问题

[简体中文 > 常见问题](./docs/FAQ_ZH.md)

## 性能优化

- 定时重启服务器

    ```bash
    0 4 * * * /sbin/reboot
    ```

- 安装网络加速
    - [TCP Brutal](https://github.com/apernet/tcp-brutal) (推荐)
    - [teddysun/across#bbrsh](https://github.com/teddysun/across#bbrsh)
    - [Chikage0o0/Linux-NetSpeed](https://github.com/ylx2016/Linux-NetSpeed)
    - [ylx2016/Linux-NetSpeed](https://github.com/ylx2016/Linux-NetSpeed)

## 客户端

https://v2.hysteria.network/zh/docs/getting-started/3rd-party-apps/

## 开发

Go >= 1.20, Node.js >= 18.12.0

项目内置两套前端，共用同一套 API：

| 目录             | 技术栈                          | 说明                     |
| ---------------- | ------------------------------- | ------------------------ |
| `frontend_react` | React 19 + Vite + shadcn/ui     | 默认前端                 |
| `frontend`       | Vue 3 + Element Plus            | 旧版前端，仍可切换使用   |

- 默认前端（`frontend_react`）

   ```bash
   cd frontend_react
   npm install
   npm run dev
   ```

- 旧版前端（`frontend`）

   ```bash
   cd frontend
   pnpm install
   npm run dev
   ```

- 后端

   ```bash
   go run main.go
   ```

启动时通过 `--web`（或环境变量 `H_UI_WEB_FRONTEND`）选择要使用的前端，默认使用 React：

```bash
./h-ui -p 8081 --web react   # 默认
./h-ui -p 8081 --web vue     # 使用旧版 Vue 前端

H_UI_WEB_FRONTEND=vue ./h-ui -p 8081
```

优先级：`--web` > `H_UI_WEB_FRONTEND` > 默认值 `react`。

## 构建

两套前端都会被编译进二进制文件，构建 Go 程序前需要先构建 **两个** 前端（或至少保证 `frontend/dist` 与 `frontend_react/dist` 均存在）：

- frontend_react

   ```bash
   cd frontend_react
   npm install
   npm run build:prod
   ```

- frontend

   ```bash
   cd frontend
   pnpm install
   npm run build:prod
   ```

- backend

  Windows: [build.bat](build.bat)

  Mac/Linux: [build.sh](build.sh)

## 其他

Telegram Channel: https://t.me/jonssonyan_channel

你可以在 YouTube 上订阅我的频道: https://www.youtube.com/@jonssonyan

## 贡献者

在这里感谢所有为此项目做出贡献的人

<a href="https://github.com/SWZDL/h-ui/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=SWZDL/h-ui" />
</a>

## Star History

[![Star History Chart](https://star-history.dera.page/svg?repos=SWZDL/h-ui&type=Date)](https://star-history.dera.page/#SWZDL/h-ui&Date)

## 开源协议

[GPL-3.0](LICENSE)
