# 梦屿 · 七岛开发交接

工作目录为 clay，使用 Node.js 22 或 24。请先阅读 README.md。使用 npm ci 安装依赖，npm run dev 启动，npm test 和 npm run build 验证。发放单文件时运行 npm run offline，并附上 public/whale 中的署名和许可。

- terrain.js 管理七岛位置、朝向、六条径向桥和支撑面。land.js 的静态物件会批量实例化，动态机关单独挂到 scene。
- physics.js 管理实体碰撞。main.js 管理相机、摇杆、触屏、键盘、掉落和设施。magic.js 管理拾取、放下与悬浮跟随。
- studio.js 管理工坊、陈列柜和对话。保留已有 IndexedDB 作品和 localStorage 状态。server.js 是可选的服务端对话接口。
- dianjing.js 管理点睛台、画灵匣、显形场景和动作分发；dianjing-spell.js 是浏览器与服务端共用的纯校验器、摘要和本地模板；dianjing-runtime.js 是触发时钟；dianjing-image.js 是像素抠图与 Canvas 封装；server-dianjing.js 是本机 `/api/dianjing`。点睛只使用独立存储 `clay-dianjing-v1`、`clay-dianjing-active-v1`、`clay-dianjing-bless-v1`。不要移动星铃或原有设施，也不要改写 `clay-isles-v1`、`clay-trials-v1`、原有聊天、`/api/whale`。
- 点睛的 bless 只允许 onUse，不能叠加或延长已有加速；冷却按画灵持久化，召回、重新显形、刷新都不清零。本地模板必须保留「本地模板（不是大肥鱼生成）」来源标识；时间条件、宽泛用途不能冒充完整实现，明确超纲返回 none + spell:null。验收浏览器路径见 evidence/dianjing：模拟上游的 AI 成功路径只能称为 mock，不能当作真实 DeepSeek 调用；同时检查透明/纯色底两条上传路径、确认才显形、透明像素点击穿透、旧版保留和多只画灵切换/召回/刷新/删除。
- clay-stats.js 从 96³ 体素场计算浮力、稳定性与御风属性；trial.js 管理造物试炼台、云舟、试炼小岛与 `clay-trials-v1`；diorama.js 加载 Blender 生成的箱庭底座和可走高台。
- 箱庭资产源脚本是 blender/diorama_base.py，输出 models/diorama-base.glb。修改后运行 `blender --background --python blender/diorama_base.py` 重新生成；运行时通过 `?inline` 嵌入，离线单文件保持自包含。
- 验收时用 iPad 横屏与桌面尺寸检查进岛镜头、拿起和放下、高廊、配色与昼夜切换、落岛重生、黏土保存和重新加载。模拟触控不能替代真机帧率测试。
- 开发工具的模型凭据与大肥鱼对话服务分别配置。不要把密钥写入网页或提交到 Git。此项目独立于上层原网站，发布前确认目标与模型许可。
- 验收时额外走一遍：新建并保存作品 → 试炼台测三项 → 通过浮舟后架云舟 → 走到试炼小岛领取造物师奖励 → 刷新后云舟仍可通行。修改作品后旧印记应失效。
- 新增高廊由 blender/sky_courts.py 生成 SkyCourts.blend、models/sky-courts.glb 和 models/courts.json。重建命令见 README。提交可走结构变更时同步三份产物，保持 Court0 至 Court6 与 terrain.js 索引一致。北桥穿过日轮天街，验收时分别走上下两层。
- 发布 clay-isles 时保留右上角和对话中的 API Key 入口。connection.js 控制设置，deepseek.js 管理页面内存中的直连密钥，prompts.js 与本机服务共用提示。不要持久化页面密钥或打包真实密钥。验证清除后能回退，并标明是否使用模拟上游。
