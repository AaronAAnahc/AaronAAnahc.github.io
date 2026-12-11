---
id: fps-simulator
lang: zh
title: "FPS Simulator"
subtitle: "在终端里软光栅化的 3D 射击游戏"
description: "一款运行在 Linux 终端里的第一人称射击游戏，渲染全部由从零实现的软光栅化管线完成——不依赖任何图形 API。"
github: "https://github.com/JamesLiu12/FPS-Simulator"
tech: "C"
cover: "/projects/fps-simulator/cover.svg"
order: 2
---

FPS Simulator（游戏内名为 *Nova Impact*）是一款运行在终端里的 3D 第一人称射击游戏。它最特别的地方在于：**渲染不依赖任何图形 API**——没有 OpenGL、没有 Vulkan、也没有现成引擎，画面完全由一个从零实现的软光栅化器逐像素绘制，最终用 Unicode 字符块呈现在终端里。

## 实机演示

<iframe class="demo-player" title="Nova Impact 实机演示（哔哩哔哩）" src="https://player.bilibili.com/player.html?bvid=BV1FX4y127Eu&amp;page=1&amp;autoplay=0" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="fullscreen" allowfullscreen></iframe>

## 为什么做

那是大一的时候，AI 辅助编程还没有普及——没人觉得在终端里做出一款 3D 游戏是可行的。但恰恰是这个「不可能」，让我们觉得很酷、很有挑战性。于是我们决定从零动手：把 GPU 的渲染流程搬到 CPU 上实现一遍，再把它做成一个完整的 FPS，从建模、渲染、碰撞到玩法，全链路自己写。

## 渲染管线

这是整个项目最核心的部分，完整覆盖了 GPU 可编程管线的主要阶段。

### 坐标变换与透视投影

渲染的第一步是把 3D 顶点变换到屏幕上。`canvas.c` 里实现了一条完整的三阶段变换链：

```
世界坐标 --ProjectFromWorldToCamera--> 相机坐标 --ProjectFromCameraToScreen--> 屏幕坐标
```

- **视图变换**：`Canvas_ProjectFromWorldToCamera` 把顶点从世界空间变换到相机空间（平移 + 逆旋转）。
- **透视投影**：`Canvas_ProjectFromCameraToScreen` 采用标准针孔相机模型，做透视除法 `x' = x * (scale_factor / z)`。其中 `scale_factor = width/2 / tan(FOV/2)`，由视野角与画布宽度推导，默认 FOV 为 90°。
- 相机本身是一个带父节点的 `Transform`，挂接在玩家身上，实现第一人称视角跟随。

### 视锥体裁剪

「三角形跨出屏幕」是软光栅化最容易出错的地方，`Canvas_DrawTriangle` 做了完整处理：

- 视锥由 4 条边界射线（`view_rays`）与 4 个侧面平面（`view_planes`）定义。
- 对每个三角形收集三类在视锥内的投影点：**原始顶点**、**边与视锥平面的交点**、**面与视锥射线的交点**。
- 把这些点按角度排序成屏幕空间的凸多边形，再分解为**三角形扇**逐片光栅化。
- 本质是 Sutherland–Hodgman 风格的齐次裁剪思路，正确处理了「三角形部分在屏幕外」的边界情况。

### 重心坐标光栅化

- 用**叉积同侧法**（`Triangle_IsPointInTriangle2D`）判断像素是否落在三角形内。
- 逐像素用**包围盒**缩小扫描范围，减少无效遍历。
- 帧缓冲用**一维数组**存储二维像素（`index = y * width + x`），降低索引计算开销。

### Z-Buffer 与透视校正插值

- `Canvas` 维护 `vram_depth`（double 深度缓冲）与 `vram_tag`（像素标签），`vram_write` 做深度比较，只有更近的片元才会写入——标准 Z-Buffer 算法。
- **透视校正插值**是软光栅化里最容易写错的点：投影后对深度做线性插值会在透视下失真。`Triangle_PerspectiveCorrectInterpolation` 先算屏幕空间重心坐标 `(alpha, beta, gamma)`，再用 `1 / (alpha/A.z + beta/B.z + gamma/C.z)` 反推出正确深度。这正是「为什么透视插值要用 1/z」的原因。

## 碰撞检测

碰撞系统用的是**定向包围盒（OBB，Oriented Bounding Box）**，而不是更常见的轴对齐包围盒（AABB）。区别在于：AABB 只能贴着坐标轴摆放，物体一转就包不住；OBB 能跟随物体任意旋转，用更贴合的形状把它包住。

一个 OBB 的数据结构很简单——`struct CollideBox { struct Transform transform; struct Vector3 halfSize; }`：

- `transform` 给出盒子的位置与朝向（可以任意旋转）；
- `halfSize` 是三个半尺寸（`length/2, height/2, width/2`），8 个顶点就是中心沿三条局部轴做 `±halfSize` 的组合。

### OBB vs OBB：分离轴定理（SAT）

两个 OBB 是否相交，用 `CollideBox_IsCollide` 配合 **SAT（Separating Axis Theorem）** 判定。核心思想是：

> 如果两个凸体不相交，那么一定存在一条轴（分离轴），能把它们在这条轴上的投影分开；反过来，只要找到这样一条轴，就能立即判定「不相交」。

![SAT 分离轴](/projects/fps-simulator/sat-separating-axis.svg)

实现上，对 OBB 只需要检查 **15 条候选轴**：

- A 的 3 条局部轴 + B 的 3 条局部轴；
- 两两叉积得到的 9 条轴（3 × 3）。

对每条轴，把两个盒子的半径（半尺寸在该轴上的投影之和）与中心距离做比较——`hasSeparatingAxis` 里 `fabs(dot(posDiff, axis)) > 半径之和` 即判定分离。只要任意一条轴上投影分离，就返回不相交。这样就能正确处理**任意尺寸、任意朝向**的旋转包围盒。

### Ray–OBB：射线求交

`CollideBox_RayDistance` 负责回答「一条射线打在盒子上距离多远」，这是射击命中和敌人视线遮挡的基础：

![Ray–OBB](/projects/fps-simulator/ray-obb.svg)

- 把盒子的 6 个面拆成 12 个三角形；
- 对每个面，用**高斯消元**解「射线 × 平面」的线面交点（`Plane_LineIntersection`）；
- 验证交点在三角形内、且在射线正方向，最后返回最近的那个距离（打不中则返回无穷大）。

在游戏里，敌人的 `head/body/leg` 各挂一个 OBB，玩家射击时用 `facing` 方向 + Ray–OBB 判定命中了哪个部位，再套用不同的伤害倍率。

## 场景图与数学库

- **层次 Transform**：`Transform` 支持父子嵌套（`father`/`list_child`），`Transform_UpdateGlobal` 递归合并父节点的平移/旋转/缩放，计算全局矩阵与全局位置——Unity/Godot 同款的场景图模型。每个 `Object` 挂 `Mesh + Transform + Tag + CollideBox[]`，敌人由 `head/body/leg` 三个子对象嵌套组成。
- **从零实现的数学库**：向量（点积/叉积/归一化/距离）、矩阵（乘法、欧拉角 ↔ 旋转矩阵互转，含万向锁退化分支）、以及线/面/线段求交（高斯消元）。统一的 `EPSILON` 浮点比较避免除零与精度抖动。

## 模型与资产

游戏里的所有网格（墙、敌人、地板、终点门）都是标准的 `.obj` 模型：顶点用 `v x y z` 记录、面用 `f ...` 记录。它们都在 Blender 里建模导出，再转成引擎能直接加载的 C 网格代码，形成「Blender 建模 → 转换 → 游戏加载」的流程。

## 游戏系统

- **AI 感知**：敌人通过 Ray–OBB 检测与玩家之间是否有墙遮挡（`Scene_MinDistanceWall` 的视线 LOS 判定），实现「看不见就不追」。进入攻击范围后发起攻击，并带暴击随机。
- **射击命中**：玩家的 `facing` 方向向量 + Ray–OBB 命中判定，区分命中头部/身体/腿部（不同 tag → 不同伤害倍率）。
- **帧循环**：`Runner_Run` 用 `delta_time`（`gettimeofday` 计时）驱动移动/冷却/回血，`usleep` 控制帧率，逻辑与渲染分离。
- **随机生成**：敌人按 `RegionSquare` 区域随机生成，`do-while` 重采样避免生成在墙或敌人重叠的位置。
- **泛型容器**：`ArrayList` 用 `void*` + `element_size` 实现泛型动态数组，自动扩容（capacity ×2）。
- **跨平台**：`#ifdef __linux__ / _WIN32` 双端适配；Linux 下用 `termios` 非规范模式 + `poll` 实现无阻塞键盘输入，信号处理保证 Ctrl-C 时恢复终端状态。

## 玩法与操作

游戏背景设定在遥远未来的 NOVA 世界（*Neo Octopus Variant AI*）。玩家扮演觉醒的「修行者」，在数字生命体 *creeper* 的围攻中寻找返回地球的出口，逐步揭开 *Artificial Infinity* 公司的真相。

- 提供 5 种武器（AK47 / P1999 / Razor_ELEC / X_114514 / MOSS），各有不同的手感与属性；
- 三种难度可选；
- 除了普通结局，还藏着一个真结局（起点背后的墙其实可以打碎……）。

操作：`W/A/S/D` 旋转视角，方向键移动，`R` 装弹，`F` 射击，`ESC` 暂停。终端尺寸建议至少 200×75。

## 已知限制与反思

受时间与技术限制，这个项目有些地方做得不够好；回过头看，还有不少可以提升的空间：

- **性能**：逐像素 CPU 扫描、每帧对三角形多次 `malloc/free`，有大量缓存/复用优化空间；可加背面剔除、BVH 加速碰撞与遮挡查询。
- **数值**：欧拉角直接相加在极端旋转下存在万向锁风险，成熟引擎会改用四元数。
- **内存**：多处手动 `malloc/free`，部分析构函数未释放结构体本身，存在泄漏隐患。
- **输出**：字符渲染分辨率受限，但管线的每个阶段都是完整且正确的。

## 链接

- [GitHub 仓库](https://github.com/JamesLiu12/FPS-Simulator)
- [演示视频（bilibili）](https://www.bilibili.com/video/BV1FX4y127Eu)
- [演示视频（YouTube）](https://www.youtube.com/watch?v=m_aUEYn7DxA)
