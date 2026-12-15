＃ 烟花集 · Render 免费部署（保姆级）

> 目标：拿到一个 `https://xxx.onrender.com` 的链接，微信里发给谁都能打开。
> 免费、不用信用卡；全程网页操作，不用装 Git。

---

## 0. 先准备

把 `D:\烟花小程序\烟花集-部署包.zip` 解压出来，得到一个文件夹，里面应该有：

```
package.json      server.mjs       index.html       admin.html
css/              js/              img/             render.yaml
```

> ⚠️ `node_modules` 和 `data` 不用有（装依赖和数据都由 Render 自动处理）。

---

## 1. 传到 GitHub

### 1.1 没有 GitHub 账号

打开 https://github.com/signup ，邮箱注册即可（1 分钟）。

### 1.2 新建仓库

1. 登录后点右上角 **＋ → New repository**
2. 填：
   - Repository name：`fireworks-shop`
   - 选 **Public**（私有仓库 Render 也能连，但要授权，Public 最省事）
   - 其它不用勾
3. 点 **Create repository**

### 1.3 上传文件（网页拖拽，不用 Git）

1. 在新仓库页面点 **uploading an existing file**（或 **Add file → Upload files**）
2. 把解压出来的**所有文件和文件夹**一起拖进网页（`css`、`js`、`img` 三个文件夹要一起拖，不能只拖文件）
3. 等进度条走完，底部 Description 随便写，点 **Commit changes**

> 检查：仓库首页应该能看到 `package.json`、`server.mjs`、`index.html`、`admin.html`、`css`、`js`、`img`、`render.yaml`。

---

## 2. 在 Render 建服务

### 2.1 注册 / 登录

1. 打开 https://render.com
2. 点 **Get Started** → 选 **GitHub** 登录
3. 授权 Render 访问你的仓库（可以只授权 `fireworks-shop` 这一个）

### 2.2 新建 Web Service

1. 控制台点 **New +** → **Web Service**
2. 在列表里选 `fireworks-shop` → **Connect**
3. 按下面填：

| 字段 | 填什么 |
|---|---|
| **Name** | `fireworks-shop`（会成为域名一部分） |
| **Region** | `Singapore`（离国内最近） |
| **Branch** | `main` |
| **Runtime** | `Node` |
| **Build Command** | `npm install` |
| **Start Command** | `node server.mjs` |
| **Instance Type** | `Free` |

4. 页面往下拉，**Environment Variables** 加一条：

| Key | Value |
|---|---|
| `ADMIN_PWD` | `8888`（商家端密码，可改成你自己的） |

5. 点 **Create Web Service**（或 Deploy Web Service）

### 2.3 等构建

页面会显示日志，依次走 `Cloning → Installing dependencies → Starting`。
大约 1~3 分钟，状态变成 **Live**，顶部会出现域名：

```
https://fireworks-shop-xxxx.onrender.com
```

---

## 3. 验证

| 打开 | 应该看到 |
|---|---|
| `https://你的域名/` | 顾客端首页（烟花列表） |
| `https://你的域名/admin.html` | 商家端密码门，输 8888 进看板 |
| 手机上打开 | 同上（响应式，手机排版） |

发给朋友：把 `https://你的域名/` 发微信即可，**谁都能打开，不需要同一个 WiFi**。

---

## 4. 常见问题

| 现象 | 原因 / 解决 |
|---|---|
| 打开要等 30 秒才出来 | 免费版 15 分钟无人访问会休眠，第一次访问要唤醒，正常 |
| 502 Bad Gateway | 应用没绑定到 `PORT`。本项目已用 `process.env.PORT`，若你改过代码导致监听 8899 固定端口，会 502 |
| 构建失败 `npm install` | 仓库里缺 `package.json`，或没把文件夹拖全 |
| 页面 404 | `index.html` 不在仓库根目录（被套了一层文件夹），需要把文件放根目录 |
| 数据变了 / 订单没了 | 免费版没有持久磁盘，每次重新部署都会重置（订单存 `data/db.json`） |
| 商家端密码不对 | 环境变量 `ADMIN_PWD` 改完要重新部署才生效 |
| 想用自己的域名 | Render → Settings → Custom Domain，按提示加 CNAME（域名要能解析） |

---

## 5. 以后改代码怎么更新

1. 在 GitHub 仓库里对文件点 ✏️ 编辑，或重新 **Add file → Upload files** 覆盖；
2. 点 Commit；
3. Render 会**自动重新部署**（1~2 分钟），域名不变。

---

## 6. 数据想长期保存（可选）

免费版重启即清空。两个办法：

1. **Render Disk（付费 $1/月起）**：Settings → Disks → Add Disk，Mount Path 填 `/data`，环境变量加 `DATA_FILE=/data/db.json`；
2. **改用免费 Postgres**：Render 提供免费数据库，我可以把 `data/db.json` 改成读写 Postgres（需要改代码，约 30 分钟）。

---

## 7. 备选：不用 GitHub 的方式

如果 GitHub 打不开：

- **Railway**：本地装 CLI（`npm i -g @railway/cli`）→ `railway login` → `railway init` → `railway up`，直接上传当前文件夹，不用 Git；
- **国内服务器**：腾讯云/阿里云轻量（学生机约 10 元/月），上传压缩包后 `docker build` + `docker run`，见 `部署说明.md`。

---

## 8. 部署好之后

把域名发我，我会：
1. 重新生成一张指向新域名的二维码海报；
2. 更新 `说明.md` 里的访问地址；
3. 帮你跑一遍顾客端/商家端的线上自检。