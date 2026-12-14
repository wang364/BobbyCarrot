# 胡萝卜小径 · 贴图生成提示词清单

> 来源：`js/render.js` 中仍然靠 Canvas 程序化绘制的元素（`images/` 里没有对应 PNG 的部分）。
> 目标：把这些元素交给 AI 绘图工具生成贴图，替换代码绘制的版本，同时保持与现有素材（草地、树篱、兔子、胡萝卜、出口门、方向键）同一套画风。

---

## 一、怎么用这份文档

1. 每个元素都给了 **状态列表**，每个状态有 **中文提示词** 和 **英文提示词** 两段，内容等价，按你用的工具选一种直接粘贴。
2. 单条状态提示词只描述"这个元素这个状态长什么样"。**风格、视角、光影、禁画项、出图规格** 都放在第六～八节的通用前缀 / 后缀里，批量生成时按下面顺序拼接：

```
【通用前缀】+ 空格 +【状态提示词】+ 空格 +【通用后缀】
```

3. 一次生成整套时，建议先把前缀和后缀各复制一次，再逐条替换中间的"状态句"，风格漂移会小很多。
4. 文末第九节有批量出图清单（含建议文件名），第十节是验收自检表。

### 尺寸约定

- 游戏里棋盘格 `tile` 按屏幕自适应，常见 **24–40px**，取基准 **30px**。
- 所有棋盘内元素按 **4 倍** 出图：**120 × 120 px**，透明 PNG；元素本体占画布约 **80%**，四周留白约 10%。
- 高 DPR 设备可以出 **240 × 240**，构图完全一致。
- HUD 按钮实际 36 × 36 px → 出 **144 × 144**；方向键键帽实际 52–58 px → 出 **232 × 232**；星星最大直径约 38 px → 出 **160 × 160**。
- 所有图片都要求 **1:1 正方形画布**，不要裁成非正方形，程序是按正方形拉伸/对齐的。

---

## 二、风格锚点（必须先读）

现有素材是"儿童绘本 / 自然手账"路线：柔和水彩铺色 + 彩铅纹理 + 奶油纸底，边缘是手绘感的深色描边，颜色偏暖、偏灰，不做写实。

**必须遵守：**

| 项 | 要求 |
| --- | --- |
| 视角 | 正交俯视，允许带 10°–15° 的轻微俯角看出厚度；不要透视消失点 |
| 线稿 | 手绘描边，深褐 `#4A3A28`（程序版用的是暗绿 `rgba(12,30,18,0.35)`，两者都可，统一即可），线宽约等于元素宽度的 2%–3% |
| 材质 | 水彩晕染 + 彩铅颗粒；纸纹极轻，不要明显的噪点滤镜 |
| 光照 | 单一左上光源；高光在左上，投影落向右下，投影为低饱和暖灰、边缘柔和 |
| 饱和度 | 中低饱和，颜色偏奶油/土，不要荧光色 |
| 背景 | 完全透明（alpha），不要草地底、不要地面、不要画布边框 |

**明确禁止（写进后缀，不要省）：**

> 不要写实照片质感、不要 3D 渲染 / C4D / 粘土渲染、不要金属镜面渐变高光、不要霓虹发光、不要纯黑粗描边、不要矢量扁平纯色块、不要描边框、不要文字 / 数字 / 水印 / 签名 / 装饰性英文标签、不要多个物件拼在一张图里。

### 色板速查（全部取自 `COLORS`）

| 用途 | 色值 |
| --- | --- |
| 草地两色 / 草地暗边 | `#4F9B56` / `#55A55C` / `#3D8248` |
| 石台亮面 / 主面 / 暗面 / 凹槽 | `#A9B8C4` / `#7D8C9B` / `#4F5D6B` / `#2F3944` |
| 履带带面 / 底盘 / 箭头 | `#3B4652` / `#232B34` / `#8FA3B4` |
| 木料亮 / 主 / 暗 | `#AA7439` / `#8A5A2B` / `#5D3A17` |
| 木墩亮边 / 主面 / 侧壁 | `#A86F3D` / `#7A4F2A` / `#4D2F14` |
| 洞 / 洞沿 | `#1D1610` / `#0A110C` |
| 冰面 / 冰底 / 冰高光 | `#C8E8F8` / `#A6D4EE` / `#F3FBFF` |
| 尖刺亮 / 尖刺暗 | `#D3DCE3` / `#8FA0AB` |
| 石板（陷阱板）主 / 暗 | `#6C7F8F` / `#485866` |
| 单向门门槛青 | `#3FD0C9` |
| 开关按下红 / 弹起灰 / 底座 | `#E0554D` / `#7D8B7F` / `#2F3A33` |
| 按钮底座 / 按钮亮面 | `#3A464F` / `#4FD0B0` |
| 钥匙红 / 黄 / 银 | `#E0554D` / `#FFD34E` / `#CFDAE3` |
| 巡逻怪主 / 亮 / 暗 | `#9A6BF0` / `#B58CFF` / `#6F42CF` |
| 星星金 / 星星描边 | `#FFD34E` / `#C47A12` |
| HUD 图标深褐 / 次要 | `#5A4526` / `#8A7654` |
| 静音斜杠红 | `#D05A4A` |
| 方向键按下金 | `#FFD34E` |

---

## 三、通用前缀

**中文（复制这一段）**

```
俯视 2D 游戏贴图，单个物件居中，正交俯视（可带 10°–15° 轻微俯角以体现厚度），儿童绘绘本风格：水彩铺色加彩铅颗粒质感，奶油纸面底色，深褐色手绘描边（线宽约为物件宽度的 2%–3%），颜色中低饱和、偏暖偏土，单一左上方柔光，高光在左上，投影柔和落向右下。
```

**English（copy this）**

```
Top-down 2D game asset, one single object centered, orthographic top-down view with a slight 10-15 degree tilt to show thickness, children's storybook style: watercolor washes with coloured-pencil grain on cream paper, dark-brown hand-inked contour (about 2-3% of the object width), warm muted low-saturation palette, single soft light from the top-left, highlights on the top-left, soft shadow falling to the bottom-right.
```

---

## 四、通用后缀

**中文（复制这一段）**

```
透明背景（PNG alpha），不要地面、不要草地底、不要画布边框；物件占画布约 80%，四周留白约 10%；不要文字、数字、水印、签名、标题；不要写实照片质感，不要 3D 渲染或粘土质感，不要金属镜面渐变高光，不要霓虹发光，不要纯黑粗描边，不要纯矢量扁平色块。
```

**English（copy this）**

```
Transparent background (PNG alpha), no ground, no grass base, no canvas border; the object fills about 80% of the canvas with about 10% margin on all sides; no text, numbers, watermark or signature; not photorealistic, no 3D or clay render, no metallic gradient gloss, no neon glow, no thick pure-black outline, not flat vector colour blocks.
```

---

## 五、机关（14 个元素 / 37 个状态）

### 1. 履带（Conveyor Belt）

- **用途**：踩上去会被强制推向箭头方向；踩反方向走不进去。按"履带反转按钮"后全部反向。
- **尺寸**：1 格（30px）→ 导出 120 × 120。
- **状态**：4 个（推向上 / 右 / 下 / 左）。
- **造型要点**：
  - 圆角方形凹槽底盘，外沿 `#232B34`，内面 `#3B4652`，整体略微陷进地面。
  - 带面上三条同向人字纹（chevron），颜色 `#8FA3B4`，圆头粗线，线宽约格宽 9%，等距排布。
  - 出口边贴一枚三角箭头，指向推动方向；进口边是一道更深的凸起挡条（`#232B34` 加 3.5% 高的 `#8FA3B4` 亮边）。
  - 只允许极轻的左上高光，不要金属反光。

#### 状态 1-1：推向上（dir = 0 / UP）

- **中文**：正方形凹槽履带板，三条浅灰蓝人字纹和出口处的三角箭头全部朝画布上方，下方边缘有一道深色凸起挡条，底盘深灰蓝、带面中灰蓝，略低于地面。
- **English**：Square recessed conveyor tile, three pale steel-blue chevrons and a triangular arrowhead at the top edge all pointing to the top of the canvas, a raised dark lip along the bottom edge, dark slate base plate with a mid slate belt surface, slightly sunk below the ground.

#### 状态 1-2：推向右（dir = 1 / RIGHT）

- **中文**：同上履带板，人字纹与出口三角箭头朝画布右方，凸起挡条在左边缘。
- **English**：Same recessed conveyor tile, chevrons and exit arrowhead pointing to the right of the canvas, raised lip along the left edge.

#### 状态 1-3：推向下（dir = 2 / DOWN）

- **中文**：同上履带板，人字纹与出口三角箭头朝画布下方，凸起挡条在上边缘。
- **English**：Same recessed conveyor tile, chevrons and exit arrowhead pointing to the bottom of the canvas, raised lip along the top edge.

#### 状态 1-4：推向左（dir = 3 / LEFT）

- **中文**：同上履带板，人字纹与出口三角箭头朝画布左方，凸起挡条在右边缘。
- **English**：Same recessed conveyor tile, chevrons and exit arrowhead pointing to the left of the canvas, raised lip along the right edge.

---

### 2. 双向旋转石（Rotating Stone, 2-state）

- **用途**：只有一条走道可通行，另一轴被石梁封死；踩旋转按钮后横竖互换。
- **尺寸**：1 格（30px）→ 导出 120 × 120。
- **状态**：2 个（竖向走道 / 横向走道）。
- **造型要点**：
  - 圆角方形石台，外圈 `#4F5D6B`，台面 `#7D8C9B`，左上边缘一条 `#A9B8C4` 高光条。
  - 走道宽约 1/5 格，浅石色，两端通到格子边缘形成缺口；走道内有三道横向短接缝（`rgba(47,57,68,0.55)`）。
  - 走道两侧各压一条厚石梁（宽约 3/10 格），带斜面高光和两枚铆钉，边缘有一道深色缝。
  - 两个开口端各有一枚朝外的小人字箭头（`#2F3944`），中央是"浅色圆盘 + 深色圆孔"的转轴。
  - 明暗全部左上受光，不要用颜色区分通行方向。

#### 状态 2-1：横向走道（rotState = 1）

- **中文**：方形石台，中间一条水平贯通的浅色走道，上下各压一条厚重的斜面石梁（带铆钉），左右两端露出走道缺口并各有一枚朝外的小箭头，正中央是一枚带圆孔的转轴。
- **English**：Square stone slab with a light horizontal walkway running through the middle, two heavy bevelled stone rails with rivets across the top and bottom, walkway mouths open on the left and right edges with small outward chevrons, a round pivot with a hole in the centre.

#### 状态 2-2：竖向走道（rotState = 2）

- **中文**：同一块方形石台旋转 90 度，中间一条垂直贯通的浅色走道，左右各压一条厚石梁，上下两端露出缺口并各有一枚朝外的小箭头，中央同样是带圆孔的转轴。
- **English**：The same square stone slab rotated 90 degrees, a light vertical walkway through the middle, heavy bevelled rails on the left and right, open mouths with outward chevrons on the top and bottom edges, same round pivot with a hole in the centre.

---

### 3. 四方旋转石（Rotating Stone, 4-state）

- **用途**：一块角形石墙封住一个角的两条来路，每按一次旋转按钮顺时针转 90°。
- **尺寸**：1 格（30px）→ 导出 120 × 120。
- **状态**：4 个（角墙在 左上 / 右上 / 右下 / 左下）。
- **造型要点**：
  - 底层是第 2 项同款圆角石台（`#4F5D6B` 外圈 / `#7D8C9B` 台面 / `#A9B8C4` 左上高光）。
  - 角墙是一个直角三角楔，斜边从一条边中点切到相邻边中点，楔面 `#4F5D6B`，斜边压一道 `#2F3944` 深色缝。
  - 角墙要有厚度感（斜边一侧有更暗的侧壁），其余开阔部分是低平的浅色台面。

#### 状态 3-1：角墙在左上（rotState = 1）

- **中文**：方形石台，左上角立起一块直角三角楔形石墙，斜边从顶边中部斜切到左边中部，楔面深灰蓝、斜边有深色接缝，右下大片浅灰台面保持低平可走。
- **English**：Square stone platform with a right-triangle stone wedge standing in the top-left corner, its hypotenuse cutting from the middle of the top edge to the middle of the left edge, dark slate wedge face with a dark seam along the hypotenuse, the bottom-right half left as a low flat pale walkable surface.

#### 状态 3-2：角墙在右上（rotState = 2）

- **中文**：同款石台，三角楔石墙移到右上角，斜边从顶边中部切到右边中部，左下保持低平浅色。
- **English**：Same stone platform with the triangular wedge in the top-right corner, hypotenuse from the middle of the top edge to the middle of the right edge, bottom-left left low and pale.

#### 状态 3-3：角墙在右下（rotState = 3）

- **中文**：同款石台，三角楔石墙在右下角，斜边从右边中部切到底边中部，左上保持低平浅色。
- **English**：Same stone platform with the triangular wedge in the bottom-right corner, hypotenuse from the middle of the right edge to the middle of the bottom edge, top-left left low and pale.

#### 状态 3-4：角墙在左下（rotState = 4）

- **中文**：同款石台，三角楔石墙在左下角，斜边从左边中部切到底边中部，右上保持低平浅色。
- **English**：Same stone platform with the triangular wedge in the bottom-left corner, hypotenuse from the middle of the left edge to the middle of the bottom edge, top-right left low and pale.

---

### 4. 升降块（Rising Block）

- **用途**：升起时是墙，被压力开关按下后沉到地面变成可走的地板；靠高度差区分状态。
- **尺寸**：1 格（30px）→ 导出 120 × 120。
- **状态**：2 个（升起 / 落下）。
- **造型要点**：
  - 深棕色木墩（`#7A4F2A` 主面 / `#4D2F14` 侧壁 / `#A86F3D` 顶边高光），圆角约 10% 格宽。
  - 升起：明显高出地面，能看到下方侧壁，右下有一层柔和投影，表面有两道横向木纹深线。
  - 落下：一块与地面齐平的方木板嵌进凹槽，上边和左边是凹槽暗影，下边和右边有一道 `#A86F3D` 亮边，完全不要高度。

#### 状态 4-1：升起（bumpUp = 1）

- **中文**：一块厚实的深棕色木墩立在格子中央，正面能看到下侧壁的暗色厚度，顶面左上有一道浅木色高光条，表面两道横向深色木纹，右下投下柔和阴影。
- **English**：A thick dark-brown wooden block standing in the middle of the tile, its darker side wall visible underneath, a pale wood highlight strip along the top-left of the top face, two dark horizontal wood-grain lines across the surface, soft shadow cast to the bottom-right.

#### 状态 4-2：落下（bumpUp = 0）

- **中文**：同一块深棕色木板的俯视面，已经沉到与地面齐平，四周是一圈内凹的暗色槽，上边与左边有槽内阴影，下边与右边是一道浅木色亮边，完全没有立体高度。
- **English**：Top-down face of the same dark-brown wooden board sunk flush into the ground, a recessed dark socket ring around it, socket shadow along the top and left, a pale wood highlight along the bottom and right edges, completely flat with no visible height.

---

### 5. 单向门（One-way Gate）

- **用途**：只允许某个方向通过，通过后全场单向门一起顺时针转 90°。
- **尺寸**：1 格（30px）→ 导出 120 × 120。
- **状态**：4 个（开口朝上 / 右 / 下 / 左）。
- **造型要点**：
  - 底层圆角石台：`#4F5D6B` 外圈 / `#7D8C9B` 台面 / `#A9B8C4` 左上高光。
  - 开口一侧挖一条贯通到格边的浅色走道（宽约 34%），走道外侧是更暗的槽口（`#2F3944`，宽 54%、深 46%），形成可见的"豁口"。
  - 开口的对边压一块厚石梁（宽 26%），带斜面高光与一条暗缝，看轮廓就能读出朝向。
  - 走道内刻一枚 `#2F3944` 箭头，从开口端指向石梁；开口侧的门槛线用青绿 `#3FD0C9`（宽约 3.5%）。
  - 绘制时整块图形按 `dir × 90°` 顺时针旋转，四态必须能严丝合缝地转起来。

#### 状态 5-1：开口朝上（dir = 0 / UP）

- **中文**：方形石台，上边缘开出一条通到中央的浅色走道与更深的槽口，下边缘压着一块厚重斜面石梁，走道内刻一枚指向下方的箭头，上边缘内沿有一条青绿色细门槛线。
- **English**：Square stone tile with a pale walkway and a deeper socket cut through the top edge into the centre, a heavy bevelled stone beam across the bottom edge, a carved arrow inside the walkway pointing downward, a thin teal threshold line just inside the top edge.

#### 状态 5-2：开口朝右（dir = 1 / RIGHT）

- **中文**：同款石台旋转 90°，开口与走道在右边缘，厚石梁在左边缘，走道箭头指向左方，青绿门槛线沿右边缘内沿。
- **English**：Same stone tile rotated 90 degrees, walkway and socket opening through the right edge, heavy stone beam on the left edge, carved arrow pointing left, teal threshold line along the inside of the right edge.

#### 状态 5-3：开口朝下（dir = 2 / DOWN）

- **中文**：同款石台，开口与走道在下边缘，厚石梁在上边缘，走道箭头指向上方，青绿门槛线沿下边缘内沿。
- **English**：Same stone tile, walkway and socket opening through the bottom edge, heavy stone beam on the top edge, carved arrow pointing upward, teal threshold line along the inside of the bottom edge.

#### 状态 5-4：开口朝左（dir = 3 / LEFT）

- **中文**：同款石台旋转 90°，开口与走道在左边缘，厚石梁在右边缘，走道箭头指向右方，青绿门槛线沿左边缘内沿。
- **English**：Same stone tile rotated 90 degrees, walkway and socket opening through the left edge, heavy stone beam on the right edge, carved arrow pointing right, teal threshold line along the inside of the left edge.

---

### 6. 彩色锁（Colour Lock）

- **用途**：对应颜色的钥匙拿到后，锁在地面上摊平变得可走。
- **尺寸**：1 格（30px）→ 导出 120 × 120。
- **状态**：6 个（黄 / 红 / 银 × 锁住 / 已开）。
- **造型要点**：
  - 锁住：方形石门底座（`#4F5D6B`，占格宽 76%，圆角 14%），锁梁是同色系彩色圆拱描边（线宽 7%），锁体是同色圆角方块（36% × 30%），中间一道 `#2B3238` 竖锁孔。
  - 已开：石板摊平（`#7D8C9B`，占格宽 64%），锁梁转开成一圈开口的拱（开口在左下），锁体缩成地面上的一道窄槽（深色槽 + 同色细描边）——不要用半透明来表示"可通行"。
  - 彩色部分只用一种主色，锁体上不要加金属反光。

#### 状态 6-1：黄色锁 · 锁住

- **中文**：方形深灰石门底座中央一只姜黄色挂锁，锁梁闭合的圆拱在上、方形锁体在下，锁体中间一道深色竖锁孔，整体贴在石门上。
- **English**：Square dark slate stone base with a closed ginger-yellow padlock centred on it, the arched shackle on top and a square lock body below, a dark vertical keyhole in the middle of the body.

#### 状态 6-2：黄色锁 · 已开

- **中文**：同一块石门已经摊平成浅灰石板，姜黄色锁梁转开成一圈朝左下的开口圆拱，锁体变成地上一道深色窄槽并用姜黄色细线勾边。
- **English**：The same stone tile flattened into a pale grey plate, a ginger-yellow shackle swung open into an arch with its gap at the bottom-left, the lock body reduced to a narrow dark slot in the floor with a thin ginger-yellow outline.

#### 状态 6-3：红色锁 · 锁住

- **中文**：与黄色锁同构，彩色部分换成砖红色（`#E0554D`）：砖红色闭合锁梁与方形锁体，配深灰石门底座与深色竖锁孔。
- **English**：Same layout as the yellow lock but in brick red (#E0554D): closed brick-red shackle and square lock body on a dark slate stone base, with a dark vertical keyhole.

#### 状态 6-4：红色锁 · 已开

- **中文**：浅灰石板上一圈砖红色的旋转打开的锁梁，开口在左下，锁体缩成地面上一道深色窄槽、用砖红色细线勾边。
- **English**：A pale grey floor plate with a swung-open brick-red shackle arch, gap at the bottom-left, the lock body shrunk into a narrow dark floor slot outlined in thin brick red.

#### 状态 6-5：银色锁 · 锁住

- **中文**：与黄色锁同构，彩色部分换成冷灰银（`#CFDAE3`）：银灰闭合锁梁与方形锁体，深灰石门底座，深色竖锁孔；银色只做低饱和哑光，不要镜面反光。
- **English**：Same layout as the yellow lock but in cool silver grey (#CFDAE3): closed silver shackle and square lock body on a dark slate base, dark vertical keyhole, the silver kept matte and desaturated with no mirror gloss.

#### 状态 6-6：银色锁 · 已开

- **中文**：浅灰石板上一圈银灰色的旋转打开的锁梁（开口左下），锁体缩成地上一道深色窄槽、银灰色细线勾边，整体哑光。
- **English**：Pale grey floor plate with a swung-open silver-grey shackle arch, gap at the bottom-left, the body reduced to a narrow dark floor slot with a thin matte silver outline.

---

### 7. 压力开关（Pressure Switch）

- **用途**：踩上去让所有升降块切换升/降状态；靠高度差和颜色双重区分。
- **尺寸**：1 格（30px）→ 导出 120 × 120。
- **状态**：2 个（弹起 / 按下）。
- **造型要点**：
  - 底座是深墨绿圆盘（`#2F3A33`，直径约 74% 格宽），外圈一道深色细描边。
  - 弹起：亮朱红圆帽（`#E0554D`，直径 52%），帽下有 5.5% 高的深红侧壁（`rgba(110,28,24,0.65)`），左上一点白色椭圆高光（不透明度 45%）。
  - 按下：暗灰绿圆帽（`#7D8B7F`，直径 44%），位置略偏下，外圈一圈 36% 透明度的暗环，帽子上半圈深色弧、下半圈浅色弧，看起来被踩进去了。

#### 状态 7-1：弹起（未踩）

- **中文**：俯视圆盘底座中凸起一枚亮朱红色圆钮，钮下能看到一圈深红色侧壁厚度，钮的左上有一小块柔和的白色高光，底座是深墨绿色圆盘。
- **English**：Top-down dark-green circular base plate with a raised bright vermilion round cap in the middle, a ring of darker red side wall visible under the cap, a small soft white highlight on the top-left of the cap.

#### 状态 7-2：按下

- **中文**：同一个深墨绿底座，圆钮已经凹陷下去，钮变小、颜色变暗灰绿，钮外围一圈暗色下沉环，钮的上半圈是深色阴影弧、下半圈是浅色亮弧。
- **English**：The same dark-green base plate with the button pressed down, the cap smaller and desaturated grey-green, a dark sunken ring around it, dark shadow arc on the upper half of the cap and a pale arc on the lower half.

---

### 8. 履带反转按钮（Conveyor Reverse Button）

- **用途**：可见时踩上去反转全部履带；不可见/收起时只是一个凹进石头的装饰插座，踩了没反应。
- **尺寸**：1 格（30px）→ 导出 120 × 120。
- **状态**：2 个（可见 / 隐藏）。
- **造型要点**：
  - 可见：深蓝灰圆底座（`#3A464F`，直径 76%）+ 湖绿圆面（`#4FD0B0`，直径 56%），面上三条横向排布、朝右的深色人字纹（`#3A464F`）。
  - 隐藏：同尺寸的圆形石插座——外圈暗影、`#4F5D6B` 环、`#7D8C9B` 石面，上半圈深色内凹弧、下半圈浅色亮弧，中央一道深色短横线。
  - 两个状态都必须读成"一个圆盘"，尺寸一致，只换内容。

#### 状态 8-1：可见

- **中文**：深蓝灰圆底座里嵌着一枚湖绿色圆钮，钮面上三道朝右的小人字箭头，箭头是底座的深蓝灰色，边缘干净贴合。
- **English**：A teal-green round button set into a dark slate-blue circular base, three small dark slate-blue chevrons on the button pointing to the right.

#### 状态 8-2：隐藏

- **中文**：与按钮同尺寸的圆形石插座，外圈是下沉的暗色环，内圆是浅灰石面，上半圈有深色内凹阴影、下半圈有浅色亮弧，中央只有一道深色短横线，没有任何按钮凸起。
- **English**：A circular stone socket the same size as the button, sunken dark ring around it, pale grey stone face inside, dark recessed shadow arc on the upper half and pale arc on the lower half, a single short dark horizontal line in the centre, no raised button at all.

---

### 9. 旋转按钮（Rotate Button）

- **用途**：可见时踩上去让全部旋转石顺时针转 90°；隐藏时是凹进石头的插座。
- **尺寸**：1 格（30px）→ 导出 120 × 120。
- **状态**：2 个（可见 / 隐藏）。
- **造型要点**：
  - 可见：与第 8 项同款深蓝灰底座 + 湖绿圆面，面上一个顺时针环形箭头（圆弧 + 三角箭头，线宽约 5.5% 格宽）。
  - 隐藏：与第 8 项同款石插座，只是中央换成一段约 3/4 圈、带缺口的深色圆弧，没有箭头。
  - 与第 8 项必须像同一套模具出来的：底座直径、石面颜色、环宽全部对齐。

#### 状态 9-1：可见

- **中文**：深蓝灰圆底座上的湖绿色圆钮，钮面一个顺时针方向的开圈环形箭头，箭头缺口在右上方，箭头三角在顶部，颜色为底座的深蓝灰。
- **English**：A teal-green round button on a dark slate-blue base, an open clockwise circular arrow on the button face, the gap at the top-right, the arrowhead at the top, drawn in the dark slate-blue of the base.

#### 状态 9-2：隐藏

- **中文**：与按钮同尺寸的圆形石插座，浅灰石面上刻着一段约四分之三圈的深色圆弧，右上方留一个缺口，没有箭头也没有凸起。
- **English**：A circular stone socket of the same size, a dark arc of roughly three quarters of a circle carved into the pale grey face, a gap at the top-right, no arrowhead and no raised parts.

---

### 10. 钥匙（Key Pickup）

- **用途**：拾取后可直接穿过同色锁。
- **尺寸**：约 0.3 格宽 × 0.5 格高（在 120 × 120 画布里占中间竖条）→ 导出 120 × 120。
- **状态**：3 个（黄 / 红 / 银）。
- **造型要点**：
  - 竖放：上方圆环（外径约 28% 格宽，空心），下方一条直杆，杆右侧两枚齿（短齿在上、长齿在下）。
  - 杆与环都是同色圆头粗线，线宽约 9% 格宽；环的左上一点白色小高光（不透明度 55%）。
  - 钥匙正下方一个扁椭圆接触阴影（不透明度 16%）。钥匙本身上不要额外描边，靠颜色本身立住。

#### 状态 10-1：黄色钥匙

- **中文**：俯视竖放的姜黄色钥匙，上方空心圆环、下方直杆，杆右侧一短一长两枚齿，环的左上有一点白色小高光，正下方一片扁椭圆淡影。
- **English**：Top-down ginger-yellow key standing vertically: a hollow ring at the top, a straight shaft below, one short and one long tooth on the right of the shaft, a small white highlight on the top-left of the ring, a flat elliptical shadow directly underneath.

#### 状态 10-2：红色钥匙

- **中文**：同构的砖红色（`#E0554D`）钥匙：竖放、上方空心圆环、下方直杆带右侧一短一长两枚齿，环左上一点白高光，正下方扁椭圆淡影。
- **English**：Same shape in brick red (#E0554D): vertical hollow ring on top, straight shaft below with one short and one long tooth on the right, small white highlight on the ring, flat elliptical shadow underneath.

#### 状态 10-3：银色钥匙

- **中文**：同构的冷灰银（`#CFDAE3`）钥匙：竖放、空心圆环在上、直杆带右侧两枚齿，环左上小白点，下方扁椭圆淡影；银色做哑光，不要镜面反光。
- **English**：Same shape in cool matte silver grey (#CFDAE3): hollow ring on top, shaft with two teeth on the right, small white highlight on the ring, flat elliptical shadow underneath, no mirror gloss.

---

### 11. 木板桥（Plank Bridge）

- **用途**：走一次就断，之后变成洞，不能再走。
- **尺寸**：1 格（30px）→ 导出 120 × 120。
- **状态**：2 个（完整 / 塌陷后的洞）。
- **造型要点**：
  - 完整：深色凹槽底 `#1D1610`（占 92%），上面横排三条木板，颜色 `#8A5A2B` 与 `#AA7439` 交替，每条圆角、`#5D3A17` 细描边，缝隙约 4% 格高；左右各钉一枚深色钉头。
  - 塌陷：程序直接换成"洞"，即 `#0A110C` 深黑绿方框 + 中央纯黑椭圆井口（80% × 64%），井口一圈 `rgba(120,140,124,0.45)` 描边。木板全部消失。
  - 两条状态不要混：完整态完全看不到井口，塌陷态完全看不到木头。

#### 状态 11-1：完整

- **中文**：方形深色凹槽里横排着三条圆角木板，深浅两色交替，板缝清晰，每条板左端各有一枚深色钉头，木板略高于槽底。
- **English**：Three rounded wooden planks laid horizontally inside a dark square recess, alternating light and dark wood tones, visible gaps between the planks, one dark nail head on the left end of each plank, the planks slightly raised above the recess floor.

#### 状态 11-2：塌陷（洞口）

- **中文**：一整块深黑绿色的方形破口，中央塌成一个纯黑的椭圆深井，井口边缘一圈灰绿色细描边，周围没有任何木板或木头残片。
- **English**：A square dark green-black broken opening with a pure-black elliptical pit sunk in the middle, a thin grey-green rim stroke around the pit mouth, no planks or wooden debris anywhere.

---

### 12. 冰面（Ice Tile）

- **用途**：踩上去会一直滑到撞到东西为止。
- **尺寸**：1 格（30px）→ 导出 120 × 120。
- **状态**：1 个。
- **造型要点**：
  - 全铺浅天蓝 `#C8E8F8`，底边 10% 高一条 `#A6D4EE` 深蓝表示薄冰断面。
  - 两道 `#F3FBFF` 白色斜向刮痕（圆头，宽约 5.5% 格宽），一道从下左往右上、一道更靠下，方向一致但长度不同。
  - 内圈一圈 70% 透明白色圆角细描边（12% 圆角）。
  - 薄、平、无厚度；不要高光渐变，不要霜花密集纹理，只要两笔刮痕。

#### 状态 12-1：冰面

- **中文**：整格浅天蓝色的薄冰，底部一条更深的蓝边表现薄度，冰面上两道朝右上方的白色斜刮痕、长度不等，内圈一圈半透明白色细边。
- **English**：A full square of pale sky-blue thin ice, a deeper blue strip along the bottom edge showing its thinness, two white diagonal scratch streaks angled to the upper-right with different lengths, a semi-transparent white inner border.

---

### 13. 尖刺（Spike Trap）

- **用途**：踩到即死。
- **尺寸**：1 格（30px）→ 导出 120 × 120。
- **状态**：1 个。
- **备注**：`images/spike.png` 已存在。这里给的是"重新生成时与新素材统一画风"的提示词，与现有图保持一致即可。
- **造型要点**：
  - 深色圆角方垫 `rgba(16,24,18,0.45)`（占 86%），上面三根三角金属刺，`#D3DCE3` 亮面 + `#8FA0AB` 描边，中间那根略高。
  - 刺底一条 `#55606B` 横向底座。
  - 刺是哑光铁，左上一侧亮、右下一侧暗，不要镜面高光。

#### 状态 13-1：尖刺

- **中文**：深色圆角方垫上竖着三根哑光灰铁三角尖刺，中间一根略高，刺面左上一侧亮、右下一侧暗，刺底一条深灰横向底座，整体有轻微厚度。
- **English**：Three matte grey iron triangular spikes standing on a dark rounded square pad, the middle one slightly taller, each spike lit on its top-left and shaded on its bottom-right, a dark grey base bar under the spikes, slight thickness overall.

---

### 14. 陷阱板（Trap Slab）

- **用途**：第一次踩上去安全，随后翻成尖刺（此后等同于尖刺）。
- **尺寸**：1 格（30px）→ 导出 120 × 120。
- **状态**：2 个（未触发 / 已触发）。
- **备注**：`images/slab.png` 已存在（未触发态），同样用于统一画风重制。
- **造型要点**：
  - 未触发：两层圆角石板（`#485866` 外 / `#6C7F8F` 内），四角各一个 `#1D1610` 圆孔（半径约 8% 格宽）并带一道 `rgba(20,26,20,0.45)` 描边，内圈一圈 18% 白高光边。
  - 已触发：引擎把地块换成尖刺，所以视觉上就是"尖刺"那张图；如果单独出一张，让四角孔变成破开的裂口、露出三根刺的根部。
  - 未触发态必须让人觉得"是一块可疑的石板"，不要提前露出刺尖。

#### 状态 14-1：未触发

- **中文**：方形双层圆角石板，浅灰石面比外框稍小一圈，四角各有一个深色小圆孔并带细描边，内圈一圈很淡的白色高光边，完全看不到任何尖刺。
- **English**：Square two-layer rounded stone slab, a pale grey face inset inside a darker frame, one small dark round hole with a thin outline in each of the four corners, a very faint white highlight along the inner edge, no spikes visible at all.

#### 状态 14-2：已触发（翻起尖刺）

- **中文**：同一块石板已经翻开，四角的圆孔变成四条向外裂开的破口，中央露出三根哑光灰铁三角尖刺的根部，石板边缘有不规则的破损。
- **English**：The same stone slab flipped open, the four corner holes cracked outward into jagged breaks, three matte grey iron triangular spikes emerging from the centre, irregular damage along the slab edges.

---

## 六、角色（1 个元素 / 1 个状态）

### 15. 巡逻怪（Patrol Enemy）

- **用途**：沿地面来回巡逻，碰到玩家的格子即判定失败。
- **尺寸**：约 0.62 格宽 × 0.5 格高 → 导出 120 × 120。
- **状态**：1 个基础待机/巡逻态（如需更细，可另出"朝左""朝右"两个瞳孔偏移版本，其余完全一致）。
- **造型要点**：
  - 紫色软糖状椭圆身体（`#9A6BF0`），左上一块淡紫高光（`#B58CFF`），底部一条深紫暗带（`#6F42CF`）压出体积。
  - 两只白眼球在身体中上部，深色瞳孔偏向前进方向，眼上一对向内下压的深色怒眉。
  - 没有腿（接地即影子），正下方一个扁椭圆投影（不透明度 22%）。
  - 不要獠牙、不要角、不要装备；轮廓要圆、要"软"，靠眉毛表达凶。

#### 状态 15-1：待机 / 巡逻

- **中文**：一团紫色软糖状小怪物，椭圆身体左上有一块淡紫高光、底部一条深紫暗带，中上部两只白色圆眼睛、深色瞳孔，眼睛上方一对向内下压的怒眉，没有四肢，正下方一片扁椭圆淡影。
- **English**：A soft purple gummy blob monster with an oval body, pale lilac highlight on the top-left, a darker purple band along the bottom, two round white eyes with dark pupils in the upper middle, a pair of angry brows slanting inward and down above the eyes, no limbs, a flat elliptical shadow directly underneath.

---

## 七、UI（3 个元素 / 14 个状态）

### 16. 星星（Star）

- **用途**：过关结算评级（最多三颗），以及关卡选择卡右上角的通关标记。
- **尺寸**：最大半径约 19px（直径约 38px）→ 导出 160 × 160。
- **状态**：2 个（金色已获得 / 灰色未获得）。
- **造型要点**：
  - 标准五角星：10 个顶点，外径 `r`、内径 `0.45r`，尖角在正上方。
  - 金色：填充 `#FFD34E`，描边 `#C47A12`（线宽 9% r）。
  - 灰色：填充 `rgba(160,130,80,0.16)`，描边 `rgba(160,130,80,0.45)`（线宽 7% r），整体再缩到 86%。
  - 星星是贴在奶油色卡片上的，不要投影、不要高光渐变、不要多角星或射线装饰。

#### 状态 16-1：金色（已获得）

- **中文**：单颗正上方尖角的实心五角星，暖金填充、深金褐描边，边缘手绘感略微不匀，平涂无渐变，不要投影。
- **English**：A single five-pointed star with one point straight up, filled in warm gold with a dark golden-brown hand-drawn outline, slightly uneven hand-painted edges, flat fill with no gradient and no drop shadow.

#### 状态 16-2：灰色（未获得）

- **中文**：同形状的五角星，填充是极淡的暖灰褐、描边是半透明的灰褐，整体比金色那颗略小一圈，看起来是"空的位置"。
- **English**：The same star shape but filled with a very pale warm grey-brown and outlined with a semi-transparent grey-brown, slightly smaller than the gold version, reading as an empty slot.

---

### 17. HUD 三个圆形按钮（Restart / Level Select / Mute）

- **用途**：右上角一排小按钮，重开本关、回到选关页、开关音效。
- **尺寸**：实际 36 × 36 px（圆角 10）→ 导出 144 × 144。
- **状态**：4 个（重开 / 选关 / 静音·有声 / 静音·已静音）。
- **造型要点**：
  - 统一的圆角方形底板（代码里是 36px 方块、10px 圆角，视觉上接近圆形；想做成正圆请把圆角拉到 50%）：半透明白 `rgba(255,255,255,0.55)` 填充 + 1px 米褐色描边 `rgba(126,96,48,0.26)`。
  - 图标一律深褐 `#5A4526`，线宽约按钮宽的 5.5%，圆头线。
  - 重开：顺时针开圈圆弧 + 三角箭头；选关：2 × 2 四个小圆角方块；静音·有声：喇叭 + 两道向右上的声波弧；静音·已静音：喇叭 + 一道砖红斜杠 `#D05A4A`（喇叭本身用 `#8A7654` 变暗）。
  - 按钮底板不要投影、不要渐变、不要玻璃反光；四个状态的底板必须完全一致，只有中间图标不同。

#### 状态 17-1：重开

- **中文**：半透明奶油白圆角方形小按钮，米褐色细边，中间一个深褐色顺时针环形箭头（圆弧加三角箭头），线条圆头干净。
- **English**：A small translucent cream-white rounded-square button with a thin tan border, a dark-brown clockwise circular arrow in the middle (arc plus arrowhead), clean rounded line ends.

#### 状态 17-2：选关

- **中文**：同款奶油白圆角方形小按钮，中间深褐色 2 × 2 四个小圆角方块组成的宫格图标，四块等大、间距均匀。
- **English**：Same cream-white rounded-square button with a dark-brown 2x2 grid icon made of four equal small rounded squares with even spacing.

#### 状态 17-3：静音 · 有声

- **中文**：同款奶油白圆角方形小按钮，中间一个深褐色小喇叭，喇叭右侧两道弧线声波，声波由内到外逐渐变长。
- **English**：Same cream-white rounded-square button with a small dark-brown speaker in the middle and two arc sound waves on its right, the outer arc longer than the inner one.

#### 状态 17-4：静音 · 已静音

- **中文**：同款奶油白圆角方形小按钮，中间的喇叭变成更浅的灰褐色，喇叭上斜压一道砖红色斜杠，没有任何声波弧线。
- **English**：Same cream-white rounded-square button, the speaker icon now paler grey-brown, a brick-red diagonal slash drawn across it, no sound wave arcs at all.

---

### 18. 方向键键帽（D-pad Keycap）

- **用途**：屏幕下方的四向移动键。
- **尺寸**：实际 52–58px 方形 → 导出 232 × 232。
- **状态**：8 个（上 / 右 / 下 / 左 × 未按下 / 按下）。
- **造型要点**：
  - 圆角方形键帽（圆角约 24% 边长）。未按下：半透明深墨绿底 `rgba(10,22,15,0.55)`，边 `rgba(255,255,255,0.18)`（1.5px），箭头 `rgba(238,246,240,0.8)`。
  - 按下：底色变成半透明金黄 `rgba(255,211,78,0.30)`，边变 `rgba(255,211,78,0.85)`（2px），箭头变实心金 `#FFD34E`。
  - 箭头是"粗胖箭头"造型：三角箭头 + 短方杆，约占键帽宽的 34%。程序按下时还会把图缩到 0.9 并下移 2px，所以你只要出颜色不同的两张即可。
  - 键帽本身不要高光、不要立体厚度、不要描边阴影；底色是半透明的，边缘必须干净。

#### 状态 18-1：上 · 未按下

- **中文**：半透明深墨绿圆角方形键帽，细白边，中间一个朝上的浅白绿色粗胖箭头，颜色偏淡、像磨砂玻璃。
- **English**：A translucent dark green rounded-square keycap with a thin white border and a pale white-green fat arrow pointing up in the middle, kept faint like frosted glass.

#### 状态 18-2：上 · 按下

- **中文**：同款键帽但底色变成半透明金黄色，边框变成亮金黄，中间的向上箭头变成饱和实心金色，明显比未按下态更亮。
- **English**：The same keycap with a translucent golden-yellow fill, a bright gold border and a saturated solid gold arrow pointing up, clearly brighter than the unpressed state.

#### 状态 18-3：右 · 未按下

- **中文**：半透明深墨绿圆角方形键帽，细白边，中间一个朝右的浅白绿色粗胖箭头。
- **English**：Translucent dark green rounded-square keycap, thin white border, a pale white-green fat arrow pointing right in the middle.

#### 状态 18-4：右 · 按下

- **中文**：同款键帽，底色半透明金黄、边框亮金黄，中间的向右箭头变饱和实心金色。
- **English**：The same keycap with a translucent golden-yellow fill, bright gold border and a saturated solid gold arrow pointing right.

#### 状态 18-5：下 · 未按下

- **中文**：半透明深墨绿圆角方形键帽，细白边，中间一个朝下的浅白绿色粗胖箭头。
- **English**：Translucent dark green rounded-square keycap, thin white border, a pale white-green fat arrow pointing down in the middle.

#### 状态 18-6：下 · 按下

- **中文**：同款键帽，底色半透明金黄、边框亮金黄，中间的向下箭头变饱和实心金色。
- **English**：The same keycap with a translucent golden-yellow fill, bright gold border and a saturated solid gold arrow pointing down.

#### 状态 18-7：左 · 未按下

- **中文**：半透明深墨绿圆角方形键帽，细白边，中间一个朝左的浅白绿色粗胖箭头。
- **English**：Translucent dark green rounded-square keycap, thin white border, a pale white-green fat arrow pointing left in the middle.

#### 状态 18-8：左 · 按下

- **中文**：同款键帽，底色半透明金黄、边框亮金黄，中间的向左箭头变饱和实心金色。
- **English**：The same keycap with a translucent golden-yellow fill, bright gold border and a saturated solid gold arrow pointing left.

---

## 八、批量出图清单（含建议文件名）

生成后建议按下表命名放到 `images/`，风格统一再改 `js/assets.js` 接入。

| # | 元素 | 状态 | 建议文件名 | 画布 |
| --- | --- | --- | --- | --- |
| 1 | 履带 | 上/右/下/左 | `belt_up.png` / `belt_right.png` / `belt_down.png` / `belt_left.png` | 120² |
| 2 | 双向旋转石 | 横/竖 | `rot2_h.png` / `rot2_v.png` | 120² |
| 3 | 四方旋转石 | 四态 | `rot4_1.png` … `rot4_4.png` | 120² |
| 4 | 升降块 | 升起/落下 | `bump_up.png` / `bump_down.png` | 120² |
| 5 | 单向门 | 上/右/下/左 | `gate_up.png` / `gate_right.png` / `gate_down.png` / `gate_left.png` | 120² |
| 6 | 彩色锁 | 黄/红/银 × 锁住/已开 | `lock_yellow.png` `lock_yellow_open.png` 等 6 张 | 120² |
| 7 | 压力开关 | 弹起/按下 | `switch_up.png` / `switch_down.png` | 120² |
| 8 | 履带反转按钮 | 可见/隐藏 | `btn_conv_on.png` / `btn_conv_off.png` | 120² |
| 9 | 旋转按钮 | 可见/隐藏 | `btn_rot_on.png` / `btn_rot_off.png` | 120² |
| 10 | 钥匙 | 黄/红/银 | `key_yellow.png` / `key_red.png` / `key_silver.png` | 120² |
| 11 | 木板桥 | 完整/塌陷 | `plank.png` / `hole.png` | 120² |
| 12 | 冰面 | 单态 | `ice.png` | 120² |
| 13 | 尖刺 | 单态 | `spike.png`（已存在，可覆盖） | 120² |
| 14 | 陷阱板 | 未触发/已触发 | `slab.png`（已存在，可覆盖）/ `slab_open.png` | 120² |
| 15 | 巡逻怪 | 单态 | `enemy.png` | 120² |
| 16 | 星星 | 金/灰 | `star_on.png` / `star_off.png` | 160² |
| 17 | HUD 按钮 | 重开/选关/有声/静音 | `hud_restart.png` / `hud_menu.png` / `hud_sound.png` / `hud_mute.png` | 144² |
| 18 | 方向键键帽 | 四向 × 未按下/按下 | `arrow_up.png` 等 8 张（按下态建议 `arrow_up_on.png`） | 232² |

---

## 九、验收自检表

出图后按这几条快速筛，不合格就重生成或局部重绘：

- [ ] 背景确实是透明 PNG（不是白底、不是格子底、不是浅灰底）。
- [ ] 画布是正方形，物件居中，四周留白接近，没有贴边裁切。
- [ ] 没有文字、数字、水印、伪签名、装饰性字母。
- [ ] 是俯视，不是正面立绘、不是等距（isometric）45° 视角。
- [ ] 描边是手绘深褐，不是纯黑粗描边，也不是无描边矢量块。
- [ ] 没有 3D 渲染光泽、没有金属镜面渐变、没有霓虹发光。
- [ ] 同一元素的多状态之间，底座尺寸、石面颜色、描边粗细完全一致（把两张图叠起来对比）。
- [ ] 光照统一：高光在左上、阴影在右下。
- [ ] 四个方向/四态可以严格旋转对应（把图旋转 90° 后应与下一态基本重合）。

---

## 十、统计

- 元素分组：**18 个**（机关 14、角色 1、UI 3）
- 状态条目：**52 条**（机关 37、角色 1、UI 14）
- 提示词段落：**104 段**（每状态中文 1 段 + 英文 1 段）
- 已被现有 PNG 覆盖、本清单仅作统一画风参考的元素：尖刺、陷阱板（未触发态）
