# 架构与模型范围

[English](../architecture.md) · [中文文档](README.md)

## 数据如何进入页面

```text
src/data/topics.ts ──→ Astro 静态路由 /zh/ 与 /en/ ──→ 目录、元数据、相关专题、sitemap
src/content/         ──→ MDX 预生成正文
src/i18n/            ──→ 元数据、标注、控件、语言替代链接
src/data/experiments.ts ──→ 显式动态 import ──→ React 专题组件
                                                    ↓
                                  独立模型 / Worker → SVG、Canvas、Three.js
src/data/films.ts ──→ Showcase 时间线 ────────────────↑
音轨清单 + 静态 MP3 ──→ useNarration 音频时钟 ────────↑
```

没有访客端服务器计算、账号或在线 AI 推理。正文、分段讲解和目录无需 JavaScript 即可阅读。实验引擎按专题加载。`drafts/` 是 `pnpm scene:new` 创建的可选工作目录，不会自动生成公开页面。场景仍需完成登记与内容集成。

## 关键文件

| 区域                                                                      | 职责                                                              |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `src/layouts/Base.astro`、`src/components/SiteHeader.astro`               | 共用页面结构、元数据、导航与语言切换                              |
| `src/data/topics.ts`                                                      | 专题目录；元数据与来源的统一入口                                  |
| `src/data/discovery-metadata.ts`                                          | 唯一的双语兴趣分类、编辑建议起看年龄及双语关键词                  |
| `src/components/DiscoveryCatalog.astro`、`discovery-controller.ts`        | 静态专题索引、分批展示图卡、筛选网址与历史状态恢复                |
| `src/lib/discovery.ts`、`src/pages/catalog.json.ts`                       | 本地检索与按需加载的双语扩展索引                                  |
| `src/components/HomeObject.tsx`、`src/lib/print-preview.ts`               | 首页打印机立体视图与剖面共用的六步演示                            |
| `src/components/pages/LessonPage.astro`、`src/components/lesson/`         | 专题标题、实验、分段讲解、正文、来源和相关专题                    |
| `src/data/curricula.ts`、`src/components/teaching/`                       | 教材顺序、册次与章节导航、课时上下文和播放范围                    |
| `src/data/experiments.ts`、`src/components/Experiment.tsx`                | 显式动态导入，只为当前场景创建懒加载组件                          |
| `src/i18n/server/island-dictionary.ts`、`src/components/english/`         | 构建时为各英文交互组件选取所需译文                                |
| `src/components/covers/`、`TopicCover.astro`、`ObjectCover.astro`         | 专题图册与分享图共用的场景封面                                    |
| `src/lib/svg-cover.ts`、`src/lib/png.ts`                                  | 曲线采样简化、坐标取整与内嵌栅格图层                              |
| `src/data/raster-covers.ts`、`src/pages/covers/[slug].png.ts`             | 将各专题的 SVG 封面分别渲染为 800×460 PNG，供首页专题图册按需加载 |
| `src/components/experiments/`                                             | 各篇独立构图、自动演示状态映射与操作                              |
| `src/components/three/`                                                   | 程序化部件、灯光、镜头、2D 降级与生命周期                         |
| `src/models/`、`src/workers/`                                             | 可测试的数值计算、确定性模拟与重计算任务                          |
| `src/components/lab/Showcase.tsx`、`FilmControls.tsx`                     | 播放时钟、探索模式、章节说明、键盘定位和章节导航                  |
| `src/components/lab/useNarration.ts`、`useFilmLinks.ts`                   | 语音播放与恢复、时间链接及跨语言播放状态                          |
| `src/data/seo.ts`                                                         | 页面结构化数据、面包屑与课时章节链接                              |
| `films.ts`、`film-timeline.json`、`narration.json`、`audio-manifest.json` | 镜头、分别编写的口语稿、录音与时序证据                            |
| `src/styles/`                                                             | 基础排版、页面布局、播放器与场景样式                              |
| `scripts/`                                                                | 草稿生成、配音制作、预览构建与静态产物审计                        |

`src/styles/` 中的 `foundations.css` 定义通用字体与色彩。`navigation.css`、`home.css` 和 `discovery.css` 分别负责导航、首页开场和专题图册。`lesson.css` 负责阅读版式，`player.css` 负责播放器控件。教材目录与课时上下文分别使用 `teaching.css` 和 `teaching-lesson.css`。场景构图仍结合 `editorial.css`、`showcase.css` 的共享规则与 `printer.css`、`network.css`、`pendulum.css` 等专属样式。

## 目录与课时范围

首页静态输出首批 12 张图卡及按主题分组的全部链接。`discovery-controller.ts` 根据链接索引筛选专题、检索中英文名称，输入查询词后再从 `/catalog.json` 加载扩展关键词和简介。请求失败时仍可本地搜索和筛选。开场占位图与首批打印机图卡复用 `/covers/printer.png`。打印机进入视口才加载三维视图，加载期间或失败时显示二维剖面。

教材目录的 HTML 保留全部册次与课时链接。`src/components/teaching/guide.ts` 标出当前小节，支持跨册搜索关键词或精确匹配教材页码。网址用 `?q=` 保留查询词，用锚点标记位置。浏览器本地按学科记住上次打开的课时。

教材页的播放器、分段讲解与 JSON-LD 共用 `filmWindow` 选出的课时范围。进度从课时起点计时，讲稿链接与 `hasPart` 网址中的 `#t=` 仍使用原片绝对时间。点击讲稿时间即可暂停在对应画面。`LearningResource` 只列出选中章节，`timeRequired` 为课时总长。`AudioObject` 保留完整 MP3 的时长与讲稿。

## 时间与资源

主线推荐 2–3 分钟，以五分钟为上限。完整的短片不必凑时长。按章节相对时间安排观察、局部镜头和对照实验。跳转时以固定步长重建有历史的模拟。Transformer Worker 重建指定训练进度，生成阶段冻结权重。

场景通过 `FilmContext.ts` 读取共享时钟，无需引入播放器和整库元数据。Astro 只向交互组件传入当前影片与所选语言的音轨信息。从自由探索返回时恢复先前的播放状态。离屏或切入后台时暂停，偏好减少动态效果时不自动播放。播放器就绪后，标题栏中的片长可用于播放、暂停和重播。它与底部播放键共用状态，始终为图示和字幕留出空间。

讲解默认开启，画面跟随音频时钟，缓冲或系统暂停声音时画面也会暂停。浏览器用 localStorage 记住手动开关选择，兼容旧会话偏好。浏览器拦截有声自动播放时，演示静音继续，点控制栏的「听讲解」即可从当前位置开始听。收起提示后仍可使用声音按钮。录音加载失败或播放等待超过 12 秒时切回静音时钟，可从当前进度重试。Blob 回退请求也有 12 秒上限，离页时中止。语言选择与搜索元数据见[语言与 SEO](localization-and-seo.md)。

`SpatialCanvas` 在模型、镜头、可见性或尺寸变化时重绘。Three.js 的 `Studio.tsx` 在演示暂停后停止连续请求动画帧，跳转、参数更新、尺寸变化或重新进入视口时按需重绘。播放和自由探索期间只在可见时持续渲染。卸载时释放三维资源、Worker 与音频。桌面约 60fps、移动端 30fps 是调度上限，实际性能需要注明硬件实测。

## 浏览器支持

配置的基线是 Chrome 108、Edge 108、Firefox 121、Safari 15.4。Vite 构建目标与 `src/lib/browser-support.ts` 的 `BROWSER_BASELINE` 使用同一组版本。启动时的内联检查只探测共享前提：ES modules、`findLast`、`structuredClone`、尺寸与可见性观察器，以及 CSS `:has()`、`svh`、`aspect-ratio`。共享前提不满足时显示缺失能力提示，停止加载实验引擎与首页器物；静态文章和目录仍然可读。WebGL、Web Audio 和 Worker 是场景的可选能力，不再作为全站准入条件。WebGL 不可用时使用已有二维视图，声音失败保留静音播放；依赖 Worker 的场景使用已有本地回退或明确错误状态。出现 Worker 错误状态不等于该场景已完成互动讲解。

能力门禁不能代替完整的浏览器兼容性或真机性能检查。模型使用 `findLast`，播放器使用 `findLastIndex`，品牌动画的颜色插值使用 `color-mix()`，不能据此声称项目完全避开较新的 JavaScript 或 CSS 功能。新增 API 时重新核对最低版本。通过门禁后发生的 WebGL 不可用、音频被拦截或 Worker 错误，按相应场景提供降级视图或重试入口。

## 教学模型的范围

下表概括最初十二篇的模型边界。[完整目录](catalog.md)链接全部登记专题，每篇文章分别维护其模型范围与来源。

| 专题        | 当前模型与限制                                                                                                              |
| ----------- | --------------------------------------------------------------------------------------------------------------------------- |
| 自行车      | 稳态速度/功率包含滚阻、风阻、坡度、效率；两轴链传动台用共同节距和偶数链节求闭合轴距。换挡切换已张紧配置，不模拟拨链器全过程 |
| 冰箱        | COP 为教学输入，能量满足 `Q_out = Q_in + W`；循环管路和粒子解释状态，不预测某一机型                                         |
| 打印机      | 单色电子照相式剖面；共同模数渐开线齿轮、闭合皮带和共用表面速度。比例、扫描和走纸时序经教学简化                              |
| 主动降噪    | 简谐波叠加解释幅度、相位、频率与时延；不声称模拟完整耳机控制系统或空间声场                                                  |
| GPS         | 局部坐标伪距最小二乘教学模型，说明时钟误差和卫星几何；非真实接收机定位解算                                                  |
| 网页加载    | HTTP/2 over TCP + TLS 1.3 的阶段性教学时间线；非浏览器抓包或测速                                                            |
| JPEG        | 实算 8×8 DCT、量化与 IDCT，报告重建误差和非零系数；未输出完整 JPEG 编码文件                                                 |
| Transformer | 8 维、单层单头、因果注意力、反向传播与 Adam；中文九字符词表，两种界面共享模型。生成冻结权重，微型语料不代表生产模型能力     |
| 多维空间    | 切片、旋转与投影是较低维表示；空间维度与特征维度分开讲解                                                                    |
| 钟摆        | 非线性运动方程与 RK4；解析周期注明小角近似                                                                                  |
| 电梯        | 同一批有身份的乘客、固定时间步比较策略；不是建筑控制器或最优调度保证                                                        |
| 无事故堵车  | 确定性 IDM 环路；默认 36 车、500 米、1.5 秒刹车，固定积分步长                                                               |

每篇 `topics.ts` 来源与 MDX 深入内容一起维护。修改模型边界时同步改两种语言和声音，避免屏幕、算法与口头讲解说的是不同版本。

## 构建与发布

`pnpm build` 生成生产 `dist/`；`pnpm build:preview` 生成独立 `dist-preview/`，附加 `X-Robots-Tag: noindex, nofollow`。两者都保留 `vistep.ai` 的规范网址。预览允许爬虫读取 noindex，不在 robots 中宣传 sitemap。CI 检查不生成语音、不需要外部服务凭据；配音 MP3 是 Git LFS 对象，Actions 按对象清单缓存。即使录音未改，缓存未命中时也需要下载缺失对象。原仓库 `main` 检查通过后，将同一次运行的生产产物交给独立发布任务，使用 GitHub `production` 环境凭据部署 Cloudflare，随后校验线上页面与资源。详见 [自动发布与回滚](deployment.md)。

共享检查包含静态类型、模型不变量、语言覆盖、登记关系、配音文件与片段时序、产物内链、规范网址、sitemap 和索引策略。浏览器视觉与声音验收见 [场景手册](creating-a-scene.md)。
