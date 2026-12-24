# 离线开场交接

教师版 v7.4.0 在 v7.3.0 的基础上加入离线开场。开场来自同一仓库的 gh-pages 提交 `c0db950`，随包保留 Three.js 许可。线上放映厅继续使用独立的 gh-pages 分支。

## 如何试用

- 在完整目录中打开 `multisubject-lesson-video/assets/放映厅/index.html` 可预览开场，右下角按钮或 End 可跳过。播完自动进入上一级目录的样片馆，刷新直接选片。
- 双击 `multisubject-lesson-video/assets/课影工坊.html` 可直达样片馆。开发仓库需保留所有 media 分片。教师独立包使用合并后的 HTML。
- 在仓库根目录用 `python -B -X utf8 -m unittest discover -s tests -v` 运行离线测试，无需安装。

## 入口和状态

安装器调用 `scripts/open_studio.py welcome`。常规 Skill 安装器需按 README 另外调用一次 welcome。直接双击样片馆、快捷方式、指定片名、课堂工具和 open 命令始终直达。

首次 welcome 在本机数据目录记录 `opening.state`。静默检查和系统拒绝打开时保留 pending。操作系统接受放映厅打开请求后记录 opened，无需等用户看完。已有旧版片库标记或设备报告的用户继续直达。该记录只在本机保存，不依赖浏览器缓存。系统接受打开请求无法证明用户已看到画面。

`teacher_site.install_library()` 为片库建立配套的放映厅目录，按内容摘要命名，不覆盖冲突文件。复制失败时保留选片功能。拷走单文件可以离线选片，想重看开场还要带上同级的放映厅目录。

## 教师包维护

独立教师包使用 `teacher_site.gallery_bytes()` 合并媒体分片，替换压缩包中的 `assets/课影工坊.html`，排除原分片，完整保留 `assets/放映厅/`。发布新版本时同步更新 README 和 `version.json` 中的版本号、下载地址与校验值。公开分享可用[最新正式版](https://github.com/C137Chunluren/keying-studio/releases/latest)，带版本号的链接保留给需要固定版本的用户。
