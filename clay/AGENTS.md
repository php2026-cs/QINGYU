# 梦屿 · 七岛开发交接

工作目录为 clay，使用 Node.js 22 或 24。请先阅读 README.md。使用 npm ci 安装依赖，npm run dev 启动，npm test 和 npm run build 验证。发放单文件时运行 npm run offline，并附上 public/whale 中的署名和许可。

- terrain.js 管理七岛位置、朝向、六条径向桥和支撑面。land.js 的静态物件会批量实例化，动态机关单独挂到 scene。
- physics.js 管理实体碰撞。main.js 管理相机、摇杆、触屏、键盘、掉落和设施。magic.js 管理拾取、跟随、解谜及徽章。
- studio.js 管理工坊、陈列柜和对话。保留已有 IndexedDB 作品和 localStorage 状态。server.js 是可选的服务端对话接口。
- 验收时用 iPad 横屏与桌面尺寸检查进岛镜头、拿起和放下、六个金环、落岛重生、黏土保存和重新加载。模拟触控不能替代真机帧率测试。
- 开发工具的模型凭据与大肥鱼对话服务分别配置。不要把密钥写入网页或提交到 Git。此项目独立于上层原网站，发布前确认目标与模型许可。
