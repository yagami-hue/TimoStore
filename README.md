# Timo Store

基于 Tauri 2、Vue 3 和 Rust 的游客软件目录。M0 面向 Windows、Android 和 macOS，当前只在 Windows x64 上完成桌面构建与启动验证。

## 使用

按 Ctrl + K 或 ⌘ + K 聚焦搜索，输入项目名、用途或宿主。平台筛选查看上游声明，架构筛选要求同一份资源同时满足所选平台和架构。按 Tab 移动焦点，Enter 打开详情，Esc 返回。窄屏时分类移到搜索框下方。

详情里的客户端运行目标来自构建平台与架构，无法识别转译层或实际硬件。可手动切换对照条件。资源架构、设备目标和宿主要求分别列出，字段缺失时保留未知。平台和架构相符仍需自行核对系统版本等条件。

仅可用系统浏览器查看已核对的 GitHub 发布页。客户端不请求远程目录，不下载或执行发布资源，无账户、后台服务、遥测、安装或更新功能。

## 本地运行

使用 Node.js 22.12+、npm、稳定版 Rust 和相应系统的 Tauri 2 构建工具。Windows 需要 MSVC C++ 工具链、Windows SDK 和 WebView2。图标由构建脚本生成。

```sh
npm ci
npm run tauri -- dev
```

单独预览 Vue 界面可运行 `npm run dev`。浏览器预览不猜测本机架构。运行入口测试前先释放本地 1420 端口。Windows 测试使用已安装的 Edge，其他桌面环境需要 Playwright Chromium。

```sh
npm test
npm run e2e
npm run tauri -- build --no-bundle
cargo test --manifest-path src-tauri/Cargo.toml --release --locked --lib
```

Windows 可直接打开 `src-tauri/target/release/timo-store.exe`。此构建不生成安装程序。

## 人工维护目录

`catalog/2.json` 为当前快照，`catalog/1.json` 为上一份有效快照，均随程序内置。离线时仍从最新有效快照读取。客户端按顺序核对 SHA-256、结构版本、修订号和时间。校验失败会回退并提示，全部失效时不显示项目。目录超过 90 天会提醒。时间阈值只用于提示。

每次修改先审核仓库 ID、发布 ID、标签源代码、许可和资源名，保留旧版，递增 revision，更新 generated_at 和两端的快照列表。按 UTF-8、LF 换行计算文件摘要并更新 `catalog/review.json`。摘要用于检测内置数据损坏，不提供独立签名。跳转地址须与审核清单完全相同。新增版本时应保留仍可回退的版本所需的发布链接并运行测试。

样例只摘录部分发布元数据，未下载或校验第三方程序。许可证字段沿用 GitHub 对相应标签的识别结果。

| 项目与发布页 | 标签下的许可证 |
| --- | --- |
| [LocalSend v1.17.0](https://github.com/localsend/localsend/releases/tag/v1.17.0) | [Apache-2.0](https://github.com/localsend/localsend/blob/v1.17.0/LICENSE) |
| [MisaTV v1.6.0](https://github.com/yagami-hue/MisaTV/releases/tag/v1.6.0) | [GPL-3.0](https://github.com/yagami-hue/MisaTV/blob/v1.6.0/LICENSE) |
| [PowerToys v0.102.3290](https://github.com/microsoft/PowerToys/releases/tag/v0.102.3290) | [MIT](https://github.com/microsoft/PowerToys/blob/v0.102.3290/LICENSE) |
| [ShareX v22.5.0](https://github.com/ShareX/ShareX/releases/tag/v22.5.0) | [GPL-3.0](https://github.com/ShareX/ShareX/blob/v22.5.0/LICENSE.txt) |
| [Shizuku v13.6.0](https://github.com/RikkaApps/Shizuku/releases/tag/v13.6.0) | [Apache-2.0](https://github.com/RikkaApps/Shizuku/blob/v13.6.0/LICENSE) |

字幕助手和状态栏时钟是虚构测试项，只演示扩展和 LSPosed 模块对宿主的依赖，不提供外链。

## M0 验证记录

2026-12-17 在 Windows x64 使用 Node.js 24.24.0、Rust 1.100.1 和 Edge 验证。

- Node 6 项通过，涵盖快照校验、组合筛选、架构错误与缺失、宿主语义、外链限制。
- Rust 2 项通过，涵盖内置回退、双份损坏和发布页白名单。
- Playwright 3 项通过，覆盖桌面搜索与键盘焦点、320px 窄屏、模拟离线、宿主提示、损坏新版回退。浏览器测试拦截发布页请求。
- Vite 与 Tauri 正式构建通过。打开 Windows EXE，实测搜索、详情、系统浏览器进入 LocalSend v1.17.0 发布页、Esc 返回及清除筛选。
- 未构建或实测 Android、macOS 和其他 Windows 架构。窄屏测试使用 Edge 模拟视口。未验证断开物理网络时的系统状态通知。

## 许可

Timo Store 源码使用 [GPL-3.0-only](LICENSE)。第三方项目分别遵循其各自许可证。
