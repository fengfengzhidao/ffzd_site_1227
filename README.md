# 枫枫博客

一个在本机运行的个人博客。读者可以从首页搜索和阅读文章，管理员在同一个站点内编辑 Markdown、发布文章和查看访问统计。

## 安装和启动

使用 Node.js **24.x** 和 npm。在项目目录打开 PowerShell，依次运行：

```powershell
npm ci
npm run admin:setup
npm run dev
```

设置管理员时，输入 3–48 个字符的账号和 12–256 个字符的密码。密码输入不会回显。启动后打开 [博客首页](http://127.0.0.1:3000/) 或 [管理后台](http://127.0.0.1:3000/admin)。首次启动的文章列表为空，登录后台后可以新建第一篇文章。

如果 3000 端口已被占用，可用 `npm run dev -- --port 3010`，并在浏览器使用同一端口。需要更换管理员账号或密码时，运行 `npm run admin:setup -- --reset`。重新设置会注销已有管理员会话。

运行构建版本时，先停止开发服务，然后执行：

```powershell
npm run build
npm start
```

两个启动方式默认绑定 `127.0.0.1`。构建版本可通过环境变量 `NITRO_PORT` 调整端口。运行 `npm run typecheck` 可以进行 TypeScript 类型检查。

## 写作与统计

- 在文章管理中点击「新建文章」。可输入 Markdown、粘贴图片或点击「添加图片」。图片支持 PNG、JPEG、GIF、WebP 和 AVIF，单张最多 8 MB。
- 草稿仅在后台可见。发布会生成固定链接，后续保存修改后刷新文章即可看到新版。删除后文章会从首页和搜索结果移除，原链接返回 404。
- 首页搜索匹配已发布文章的标题、摘要和正文。后台预览与公开正文使用同一套 Markdown 渲染规则，正文中的原生 HTML 以文本展示。
- 访问统计按本机日期显示最近 7 天或 30 天的数据。公开首页和已发布文章实际显示后上报浏览量。预加载和已登录管理员的浏览不计入统计。使用同一浏览器打开首页再进入一篇文章时，统计增加 2 次浏览、1 位估算访客和 1 次文章浏览。
- 浏览器匿名标识用于去重，清除浏览器站点数据或换用设备后会重新估算。时段 UV 在整个所选区间去重。来源和设备占比按文章浏览量统计。删除文章后，历史浏览量仍计入汇总，热门文章榜单仅显示仍在发布的文章。

## 数据目录与备份

默认数据目录为项目下的 `.data`，其中 `blog.sqlite` 保存管理员、文章和统计数据，`uploads/` 保存正文图片。构建和重启会继续使用同一个目录。可在项目根目录的 `.env` 中通过 `BLOG_DATA_DIR=D:/BlogData` 指定其他目录，启动、管理员设置和备份时应使用同一路径。

**备份。** 停止本站服务后，在项目目录运行 `npm run backup`。命令会在 `backups/` 下创建带时间戳的目录，并将 SQLite 快照和整个 `uploads/` 放在一起。

**恢复。** 停止服务，先将现有数据目录重命名留存，再把备份中的 `blog.sqlite` 和 `uploads/` 一起复制到使用中的数据目录。启动服务后，从原链接检查文章和图片，再登录后台核对历史统计。

## 项目结构

| 路径 | 用途 |
| --- | --- |
| `app/` | Nuxt 页面、后台、实时预览和浏览事件上报 |
| `server/` | 服务端接口、SQLite、管理员会话和本地图片读取 |
| `scripts/` | 管理员设置、构建版本启动和备份 |
| `public/images/wind-notes.webp` | 首页纸飞机插图 |

<details>
<summary>首页插图生成提示词</summary>

使用内置 imagegen 生成，项目内保存为 WebP。

> Landscape wide editorial illustration for the right half of a modern personal technology blog called Wind Notes. Full bleed cobalt blue and electric cornflower ink, a white faceted folded paper airplane tilting from lower left toward upper right over abstract fine concentric wind and topographic lines, a few small four-point technical stars, micro dot grids, restrained abstract blueprint drafting marks. The airplane is large and centered with room around it. Crisp contrast, refined editorial screenprint, subtle paper grain, contemporary Swiss graphic design, intensely blue background, premium and understated, 3:2 landscape crop. No words, no numbers, no letters, no border, no watermark.

</details>
