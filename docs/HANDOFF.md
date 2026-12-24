# 离线开场交接

当前分支基于教师版 v7.3.0。开场来自同一仓库的 gh-pages 提交 `c0db950`，随包保留 Three.js 许可。只接入教师包，不改变线上放映厅和已发布的包。

## 如何试用

- 在完整目录中打开 `multisubject-lesson-video/assets/放映厅/index.html` 可预览开场，右下角按钮或 End 可跳过。播完露出同级目录上层的样片馆，刷新直接选片。
- 双击 `multisubject-lesson-video/assets/课影工坊.html` 可直达样片馆。开发仓库需保留所有 media 分片。教师独立包使用合并后的 HTML。
- 在仓库根目录用 `python -B -X utf8 -m unittest discover -s tests -v` 运行离线测试，无需安装。

## 入口和状态

安装器调用 `scripts/open_studio.py welcome`。常规 Skill 安装器需按 README 另外调用一次 welcome。直接双击样片馆、快捷方式、指定片名、课堂工具和 open 命令始终直达。

首次 welcome 在本机数据目录记录 `opening.state`。静默检查和系统拒绝打开时保留 pending。操作系统接受放映厅打开请求后记录 opened，无需等用户看完。已有旧版片库标记或设备报告的用户继续直达。该记录只在本机保存，不依赖浏览器缓存。系统接受打开请求无法证明用户已看到画面。

`teacher_site.install_library()` 为片库建立配套的放映厅目录，按内容摘要命名，不覆盖冲突文件。复制失败时保留选片功能。拷走单文件可以离线选片，想重看开场还要带上同级的放映厅目录。

## 发布前

独立教师包使用 `teacher_site.gallery_bytes()` 合并媒体分片，替换压缩包中的 `assets/课影工坊.html`，排除原分片，完整保留 `assets/放映厅/`。正式发布时需按目标版本重新生成版本号、下载地址和校验值，并把 README 的预览说明改成正式说明。不要将旧版下载地址当成新包。
