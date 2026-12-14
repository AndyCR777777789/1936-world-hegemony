1936·世界霸权 — 地图优先原型 v1-map

部署：
1. 将 index.html、manifest.webmanifest、sw.js 上传到 GitHub 仓库根目录。
2. GitHub 仓库 Settings > Pages > Deploy from a branch > main > /(root) > Save。
3. 等待 Pages 发布后，用 HTTPS 地址在安卓 Chrome 打开。

本原型功能：
- MapLibre 俯视地图，支持缩放、拖动、点击地区。
- 历史底图使用 aourednik/historical-basemaps 的 world_1938.geojson 快照。
- 1938边界仅作为1936场景近似底图，不能当作精确1936史实。
- 图层按钮提供政治/军事/外交/经济视觉入口；后面三种目前是占位显示，不含真实数据层。
- 输入“模拟占领：地区底图名称 -> 国家名称”可测试一个地区控制者改变，地图会重新着色。
- 普通命令只记录意图，不假装完成真实AI推演。
- 不是完整游戏；未接入OpenAI API、完整国家AI、战争/军队系统、精确1936边界或省级地图。

数据与技术：
- MapLibre GL JS: https://maplibre.org/
- Historical basemaps: https://github.com/aourednik/historical-basemaps
- 历史数据项目采用GPL-3.0；使用/再分发时请遵守其许可及署名要求。
- 地图样式使用 OpenFreeMap 在线服务，需联网。
- 当前尚未实现可靠存档；刷新后地图状态/命令历史不会持久保存。
