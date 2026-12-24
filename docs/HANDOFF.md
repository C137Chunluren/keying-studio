# 课影工坊教师版交接

## v7.5.0 按题设计的互动实验

打开技能目录下的 `assets/理科互动.html`，在科目旁的下拉框切换本题目标。样片馆的拍题页用本地 OCR 与规则预选目标，可手动切换。六种内置模型、十五个学习目标，其他题型仍需按题建模，详见 `references/interactive.md`。圆锥摆为单独构建的三维示例。

`lessonGoals` 存在主 HTML，作为页面与 `scripts/interactive.py` 共用的目标和工具表。新增时同步检查识别函数、模型参数范围、操作、读数、说明和单测。用 `python scripts/interactive.py --config 本课.json --out 互动页.html` 定制本课。目标由 goal 表示，tools 是该目标的操作子集，view 保存初始视角。浏览器保存与 Python 导出均移除其他示例入口和 OCR 资源，纯二维还移除实验室背景图和三维引擎。用 `python scripts/sync_lab.py` 更新样片馆，根目录执行 `python -m unittest discover -s tests`。

在浏览器看图时重点检查移动端实际相机授权、斜拍与手写识别，以及不同显卡的 WebGL 性能。示例只验证了排版图片和浏览器模拟触控。薄透镜是近轴模型，光屏清晰度为示意。圆锥摆使用模拟时间。

### 线上与离线入口

放映厅首页和样片馆仍由 gh-pages 分支提供。`gallery.html#panel=lab` 会直接打开理科互动，`gallery.html` 按需加载同目录的 `lab.html`。更新网页时保留线上媒体链接、沙箱、资源策略和载入完成的消息通知，检查关闭后能返回片库。离线样片馆仍内嵌实验，更新后校验两处入口及教师包摘要。

## 窗边实验室（开发记录）

`feat/daylight-lab` 继承 `feat/spatial-lab` 的实验和拍题识别。用 Chrome 或 Edge 打开 `multisubject-lesson-video/assets/理科互动.html`，或从同目录的样片馆打开理科互动。三维模式按 F 或点视角栏末端图标收起记录卡，按 Esc 或再点一次恢复。正视截面与分析图使用浅色画板。

生成的实验室背景内嵌在主页面的 `#room`。透明画布负责实时器材、反射和投影。新增题型可按 `references/interactive.md` 使用可选背景标记。在技能目录运行 `python scripts/workbench.py --out 圆锥摆.html` 会把场景及组件封进新的离线文件。独立页改动后用 `python scripts/sync_lab.py` 同步样片馆，再在仓库根目录运行 `python -m unittest discover -s tests`。

场景为固定视点，旋转的是器材。玻璃透光和阴影是视觉近似。已用桌面 Chrome 模拟触屏与多尺寸，没有实机测试。未更新安装目录、发布包或线上页面。

## 三维实验台和拍题识别（未发布）

在 `feat/spatial-lab` 预览中直接打开 `multisubject-lesson-video/assets/理科互动.html`。默认约 9.6 秒的课本取景转场，随后可剖开长方体、查看截面实形和面积曲线。旧版斜槽、割线和波仍可分别用 model=slot、slope、wave 指定。cart 为纯滚动小车。保存的课件直达实验。普通台式机可粘贴或选择题图，兼容手机可调用拍照选取。该入口采用离线中文 OCR、直线检测和规则推荐，用户核对后生成。未匹配题由具备视觉能力的助手结合原题另建，不能把内置识别宣传为任意题自动重建。

模型与离线组件都在独立实验 HTML。页面复用本项目已有的 Three.js 和 MIT 许可，内嵌 Tesseract.js-core 7.0.0 LSTM 与 chi_sim 4.0.0_best_int 压缩数据，附 Apache 许可。样片馆 CSP 增加了本地 Blob Worker 和 WebAssembly 编译，仍禁用联网连接。若改独立页，运行 `python multisubject-lesson-video/scripts/sync_lab.py` 同步内嵌副本。用 `python multisubject-lesson-video/scripts/workbench.py --out 圆锥摆.html` 检查其他题目复用组件的路径，替换新题时参阅 `references/interactive.md`。用户题图和 OCR 文字只作为数据。

未更新安装目录、正式教师包或线上站点。实机验证时优先检查手机相机权限、低端机 WebGL 性能、手写与斜拍识别。无 WebGL 的主页面保留解析投影，圆锥摆要求 WebGL。

## 前版二维转场记录

从 `assets/理科互动.html` 或样片馆的「理科互动」进入。展示课本和取景手机的镜头约 7.2 秒，键盘 Enter、空格、Esc、End 和「直接实验」可跳过。「重看拍摄」使用当前实验的参数重新绘制书页。切换题型、打开导出页、使用 `?direct=1` 或开启系统减少动态效果时直接显示实验。

镜头使用 Canvas 绘制纸面和手机，最后一段跟随实测 SVG 的位置和比例。保留三个数学模型和原图本地对照。这是三维预览之前的版本，尚无拍题识别入口。独立页面为源文件，更新后将 UTF-8 字节以 Base64 同步到 `assets/课影工坊.html` 的 `ky-lab` 脚本中，测试会检查两处一致性。本分支没有修改已安装文件、教师包或线上部署。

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
