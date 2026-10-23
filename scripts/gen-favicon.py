"""生成站点图标：lucide cannabis 的**描边**叶子 + 蓝紫→粉渐变 + 朦胧光晕。

产物（都是透明底，除了 apple-icon 和 maskable）：
    app/favicon.ico   多尺寸 16/32/48/64/128/256
    app/apple-icon.png 180x180，不透明浅底
    public/icons/icon-192.png / icon-512.png            PWA 图标，透明底
    public/icons/maskable-192.png / maskable-512.png    PWA 自适应图标，不透明深底

跑法：
    python scripts/gen-favicon.py app                      # 只重算 app/ 下那两个
    python scripts/gen-favicon.py app public/icons         # 连 PWA 四张一起重算
    python scripts/gen-favicon.py app public/icons --preview  # 顺便吐 1024 大图肉眼看

★ 为什么自己画而不是渲染 app/icon.svg：
  环境里没有 SVG 渲染器（cairosvg / rsvg / inkscape 都没有），ImageMagick 自带的
  MSVG 渲染器不认 <filter>，光晕会整块丢掉。所以贝塞尔展开、描边、渐变、模糊
  全部用 PIL 自己做一遍。icon.svg 和这里是**两份独立实现**，改了一边记得改另一边
  （色标 STOPS / 线宽 / 渐变角度三处要对齐）。
"""
import math
from PIL import Image, ImageDraw, ImageFilter

# ---------------------------------------------------------------- 几何

# lucide cannabis 主路径，已验证首尾闭合（起点 (7,12) 绕一圈回到 (7,12)）。
# 用相对三次贝塞尔的控制点表示：每段 (dx1,dy1, dx2,dy2, dx,dy)。
START = (7.0, 12.0)
SEGS = [
    (-1.5, 0, -4.5, 1.5, -5, 3),
    (3.5, 1.5, 6, 1, 6, 1),
    (-1.5, 1.5, -2, 3.5, -2, 5),
    (2.5, 0, 4.5, -1.5, 6, -3),
    (1.5, 1.5, 3.5, 3, 6, 3),
    (0, -1.5, -0.5, -3.5, -2, -5),
    (0, 0, 2.5, 0.5, 6, -1),
    (-0.5, -1.5, -3.5, -3, -5, -3),
    (1.5, -1, 4, -4, 4, -6),
    (-2.5, 0, -5.5, 1.5, -7, 3),
    (0, -2.5, -0.5, -5, -2, -7),
    (-1.5, 2, -2, 4.5, -2, 7),
    (-1.5, -1.5, -4.5, -3, -7, -3),
    (0, 2, 2.5, 5, 4, 6),
]
STEM = ((12.0, 22.0), (12.0, 18.0))  # 叶柄，SVG 里是 "M12 22v-4"

# viewBox 24 坐标系下的线宽。lucide 原值是 2。
#
# ★ 2026-10-19 从 2.3 下调到 2.05。原因：这条路径在每个叶瓣处是"出去再回来"
#   的折返，去和回两条描边紧挨着。线宽一大，两条就合并成实心叶瓣，
#   叶子从"线条画"退化成"一朵花"，中心的星形镂空也被填平 ——
#   这是之前"图标发糊"的主因，不是模糊层的锅。
#   2.05 是实测的平衡点：镂空清楚，又没细到在小尺寸上发飘。
#   16/32px 的帧仍然单独加粗（见 main 里的 tiny / small）。
STROKE_W = 2.05


def flatten(steps=64):
    """把贝塞尔展开成折线点列（viewBox 24 坐标系）。

    steps 是每段的采样数。64 段 × 14 = 896 个点，在 2048px 画布上点距约 2px，
    肉眼看不出是折线。
    """
    pts = []
    x, y = START
    for dx1, dy1, dx2, dy2, dx, dy in SEGS:
        p0 = (x, y)
        p1 = (x + dx1, y + dy1)
        p2 = (x + dx2, y + dy2)
        p3 = (x + dx, y + dy)
        for i in range(steps):
            t = i / steps
            u = 1 - t
            bx = u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0]
            by = u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1]
            pts.append((bx, by))
        x, y = p3
    return pts


def make_tf(size, width_vb, margin):
    """返回 (坐标变换函数, 缩放系数)。

    ★ 适配画布时按**描边外轮廓**算，不是按中心线：bbox 四周先各扩 width/2。
      忘了这一步的话，最外侧那一圈描边会有一半被画布裁掉。
    margin 是额外留给光晕的像素留白。
    """
    pts = flatten()
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    h = width_vb / 2
    minx, maxx = min(xs) - h, max(xs) + h
    miny = min(ys) - h
    maxy = STEM[0][1] + h  # 叶柄在 y=22，是整个图形的最低点
    w, hh = maxx - minx, maxy - miny
    s = (size - 2 * margin) / max(w, hh)
    ox = margin + (size - 2 * margin - w * s) / 2 - minx * s
    oy = margin + (size - 2 * margin - hh * s) / 2 - miny * s
    return (lambda p: (p[0] * s + ox, p[1] * s + oy)), s


def stroke_mask(size, draw_w, margin, layout_w=STROKE_W, ss=2):
    """画描边遮罩（L 模式，白=有墨）。

    draw_w   实际画多粗（viewBox 单位）—— 光晕层会传一个更大的值
    layout_w 布局用哪个线宽算位置 —— 所有图层必须传同一个值，否则会错位
    ss       超采样倍数。PIL 的粗折线边缘是硬的，放大画再缩回来才有抗锯齿。
    """
    S = size * ss
    tf, s = make_tf(S, layout_w, margin * ss)
    pts = [tf(p) for p in flatten()]

    m = Image.new("L", (S, S), 0)
    d = ImageDraw.Draw(m)
    w = max(1, round(draw_w * s))
    r = w / 2

    def dot(p):
        d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=255)

    # ★ 不要只用 d.line(..., joint="curve") 画粗描边：
    #   PIL 把每一小段画成一个旋转矩形，相邻两段转角处外侧会留一道楔形缝，
    #   joint="curve" 补得不干净 —— 放大看是沿着描边一排排"毛刺"。
    #   改成"盖图章"：沿路径每个采样点盖一个圆。点够密，圆就互相吃掉缝隙，
    #   顺便白送圆角转折和圆头端点（正好是 lucide 的 linecap/linejoin: round）。
    d.line(pts + [pts[0]], fill=255, width=w, joint="curve")
    for p in pts:
        dot(p)

    a, b = tf(STEM[0]), tf(STEM[1])
    d.line([a, b], fill=255, width=w)
    dot(a)
    dot(b)

    return m.resize((size, size), Image.LANCZOS)


# ---------------------------------------------------------------- 颜色

# 取自参考图的色相带：蓝紫 → 紫 → 洋红 → 粉 → 玫瑰
STOPS = [
    (0.00, (0x62, 0x82, 0xDE)),
    (0.26, (0x89, 0x70, 0xD7)),
    (0.50, (0xA9, 0x6F, 0xD4)),
    (0.72, (0xD3, 0x71, 0xB4)),
    (1.00, (0xFB, 0x8B, 0x9B)),
]

GRAD_ANGLE = 35.0  # 从左下往右上，和 icon.svg 里的 x1/y1→x2/y2 对应


def lerp_stops(t):
    t = min(max(t, 0.0), 1.0)
    for i in range(len(STOPS) - 1):
        t0, c0 = STOPS[i]
        t1, c1 = STOPS[i + 1]
        if t <= t1:
            k = (t - t0) / (t1 - t0)
            return tuple(round(c0[j] + (c1[j] - c0[j]) * k) for j in range(3))
    return STOPS[-1][1]


def gradient(size, angle_deg=GRAD_ANGLE, extent_mask=None):
    """线性渐变。angle 以"从左下到右上"为正方向。

    ★ extent_mask 给了的话，用**遮罩内像素**沿渐变方向的投影范围来归一化，
      而不是整张画布。叶子接近圆形，够不到画布的左下角，按画布归一化会让
      首尾两档颜色全落在叶子外面 —— 蓝端就彻底看不见了。
    """
    g = Image.new("RGB", (size, size))
    px = g.load()
    a = math.radians(angle_deg)
    dx, dy = math.cos(a), -math.sin(a)  # y 轴向下，所以取负

    if extent_mask is None:
        projs = [0.0, size * dx, size * dy, size * (dx + dy)]
        lo, hi = min(projs), max(projs)
    else:
        mp = extent_mask.load()
        lo, hi = float("inf"), float("-inf")
        step = max(1, size // 256)
        for y in range(0, size, step):
            for x in range(0, size, step):
                if mp[x, y] > 96:
                    p = x * dx + y * dy
                    lo = min(lo, p)
                    hi = max(hi, p)

    for y in range(size):
        row = (y + 0.5) * dy
        for x in range(size):
            t = ((x + 0.5) * dx + row - lo) / (hi - lo)
            px[x, y] = lerp_stops(t)
    return g


def radial(size, cx, cy, r, strength):
    """柔和的径向遮罩，用来做玻璃高光 / 冷色压暗。"""
    m = Image.new("L", (size, size), 0)
    px = m.load()
    for y in range(size):
        for x in range(size):
            d = math.hypot(x - cx, y - cy) / r
            if d < 1:
                px[x, y] = int(255 * (1 - d) ** 2 * strength)
    return m


def pastel(img, k=0.32):
    """朝白色混，拿到适合做光晕的淡色版。

    ★ 原色直接模糊铺在白底上是一团灰影，不是"发光"。要先提亮再散开。
    """
    return Image.blend(img, Image.new("RGB", img.size, (255, 255, 255)), k)


def layer(rgb, alpha):
    """RGB 图 + L 遮罩 → RGBA 图层。

    ★ 不要用 out.paste(rgb, (0,0), mask) 往透明底上贴半透明内容：
      paste 会把 RGB 通道也按遮罩和底色（全透明区是纯黑）混一遍，相当于
      预乘了 alpha 却仍按直通 alpha 存 —— 边缘会发灰发黑。
      自己拼 RGBA 再 alpha_composite 才是对的。
    """
    r, g, b = rgb.split()
    return Image.merge("RGBA", (r, g, b, alpha))


def scale_alpha(mask, k):
    return mask.point(lambda v: int(v * k))


# ---------------------------------------------------------------- 合成

def render(size=1024, glow=1.0, margin_frac=0.045, stroke=STROKE_W):
    """四层叠出来：光晕 / 朦胧中层 / 实描边 / 玻璃高光。

    glow < 1 会收紧并压暗光晕。
    ★ 16/32px 的帧必须单独用小 glow 重新渲染，不要从 1024 的大图缩：
      光晕在小尺寸下会把对比度吃光，描边糊成一团紫。图标在小尺寸上做减法
      是常规操作，不是偷工减料。
    """
    S = size
    margin = S * margin_frac

    core = stroke_mask(S, stroke, margin, layout_w=stroke)
    grad = gradient(S, extent_mask=core)
    out = Image.new("RGBA", (S, S), (0, 0, 0, 0))

    # 1) 光晕：描边本身模糊一份垫在下面，像灯管周围的雾。
    #    ★ 这一层最容易做过头，而且要点是"别先加粗再模糊"。
    #      模糊自己就会往外扩；再把遮罩加粗一圈（试过 ×1.9），雾的实心部分
    #      就宽到把相邻叶瓣之间的镂空直接填满 —— 叶子会变成一朵发光的花。
    #      宁可淡，不要大。
    #
    #    ★ 2026-10-19 两处收紧：半径 0.024→0.014、强度 0.30→0.22。
    #      而且**去掉了对颜色层的二次模糊**（原来是 pastel 之后再 blur 0.012）。
    #      那次二次模糊是边缘一圈色带噪点的来源：alpha 已经很低的区域再被
    #      平滑一遍，8 位通道量化出可见的阶梯。颜色层本来就是平滑渐变，
    #      不需要再模糊，模糊只该作用在 alpha 上。
    if glow > 0:
        halo = core.filter(ImageFilter.GaussianBlur(S * 0.014 * glow))
        halo = scale_alpha(halo, 0.22 * glow)
        out = Image.alpha_composite(out, layer(pastel(grad, 0.26), halo))

    # 2) 朦胧中层：稍粗一点的半透明描边 + 轻模糊。
    #    这层才是"水晶 / 玻璃"的来源 —— 让线条边缘不是一刀切，而是化开一点。
    #    ★ 2026-10-19 一并收紧（1.12→1.06、blur 0.005→0.0035、alpha 0.26→0.18）：
    #      叶瓣折返处两条描边本来就挨得近，这一层加粗会帮着把它们粘起来。
    if glow > 0:
        mid = stroke_mask(S, stroke * 1.06, margin, layout_w=stroke)
        mid = mid.filter(ImageFilter.GaussianBlur(S * 0.0035 * glow))
        out = Image.alpha_composite(out, layer(grad, scale_alpha(mid, 0.18 * glow)))

    # 3) 实描边：保证小尺寸下形状还认得出来
    out = Image.alpha_composite(out, layer(grad, core))

    # 4) 玻璃质感：左上柔白高光 + 右下一点冷色，都只在描边内部生效。
    #    ★ 白高光给到 0.4 以上，线条中段会被洗成纯白，看起来像"白叶子描了个彩边"，
    #      渐变就白做了。0.2 上下是上限。
    hi = radial(S, S * 0.26, S * 0.20, S * 0.62, 0.22).filter(ImageFilter.GaussianBlur(S * 0.03))
    hi = Image.composite(hi, Image.new("L", (S, S), 0), core)
    out = Image.alpha_composite(out, layer(Image.new("RGB", (S, S), (255, 255, 255)), hi))

    sh = radial(S, S * 0.80, S * 0.84, S * 0.40, 0.16).filter(ImageFilter.GaussianBlur(S * 0.045))
    sh = Image.composite(sh, Image.new("L", (S, S), 0), core)
    out = Image.alpha_composite(out, layer(Image.new("RGB", (S, S), (0x5A, 0x6B, 0xC8)), sh))

    return out


def render_fit(img, size, frac):
    """缩到画面的 frac 并居中 —— apple icon 四周要留白，不能满铺。"""
    n = int(size * frac)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(img.resize((n, n), Image.LANCZOS), ((size - n) // 2, (size - n) // 2))
    return out


# ---------------------------------------------------------------- 水晶浅底

# 不透明图标（apple-icon / maskable）共用的底色。
# ★ 为什么是浅底而不是原来的 #101010 死黑：
#   深色图标在手机桌面上会被系统套一圈浅色边框（自适应图标的背板），
#   "白框 + 纯黑 + 高饱和渐变"这三样凑在一起，观感非常像山寨应用。
#   一排原生图标里那些观感干净的，底色几乎都是浅色或品牌实色。
#   浅底还有一个附带好处：叶子的蓝紫→粉渐变在浅底上对比度更高，
#   小尺寸下形状更容易认出来。
CRYSTAL_TOP = (0xFD, 0xFC, 0xFF)  # 顶部，近白略偏冷
CRYSTAL_BOT = (0xE2, 0xDD, 0xF5)  # 底部，淡紫灰
CRYSTAL_TINT = (0xC9, 0xBC, 0xF2)  # 右下透出来的品牌色
CRYSTAL_SHADOW = (0x6B, 0x4F, 0xC8)  # 叶子投影用的紫


def crystal_bg(size):
    """浅色"水晶"底：竖向渐变 + 左上透光 + 右下品牌色。

    三层都很淡，目的是让底色不是一块死平的色块，而像一片有厚度的亚克力。
    ★ 别把 tint 加重。超过 0.4 左右，底色会从"透出一点彩"变成"脏了一块"，
      而且会和叶子本身的渐变抢注意力。
    """
    S = size
    bg = Image.new("RGB", (S, S))
    px = bg.load()
    for y in range(S):
        t = y / (S - 1)
        c = tuple(
            round(CRYSTAL_TOP[i] + (CRYSTAL_BOT[i] - CRYSTAL_TOP[i]) * t)
            for i in range(3)
        )
        for x in range(S):
            px[x, y] = c

    wash = radial(S, S * 0.26, S * 0.18, S * 0.95, 1.0)
    wash = wash.filter(ImageFilter.GaussianBlur(S * 0.04))
    bg.paste(Image.new("RGB", (S, S), (255, 255, 255)), (0, 0), wash)

    tint = radial(S, S * 0.84, S * 0.88, S * 0.70, 0.38)
    tint = tint.filter(ImageFilter.GaussianBlur(S * 0.06))
    bg.paste(Image.new("RGB", (S, S), CRYSTAL_TINT), (0, 0), tint)
    return bg


def on_crystal(big, size, frac):
    """把叶子放到水晶底上，带一道很轻的彩色投影。

    ★ 为什么这里的"发光"必须换成"投影"：
      render() 里的光晕是朝白混过的淡色（pastel），那是为**深色/透明底**
      设计的 —— 在近白的底上，朝白混的光晕等于什么都没画。
      浅底上制造立体感要反过来用暗色投影。这是同一个图形换底之后
      必须换一套做法的地方，直接套用会得到一个"平贴上去"的叶子。

    ★ 投影也要克制。试过 alpha 0.30 / 半径 0.022，结果叶子边缘糊了一圈紫雾，
      等于把刚调清晰的描边又弄模糊了。0.12 / 0.010 是上限。
    """
    bg = crystal_bg(size)
    inner = render_fit(big, size, frac)
    alpha = inner.split()[3]

    sh = alpha.filter(ImageFilter.GaussianBlur(size * 0.010))
    sh = scale_alpha(sh, 0.12)
    shimg = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    # 往下偏一点，光源在上方，和左上角的 wash 高光方向一致
    shimg.paste(layer(Image.new("RGB", (size, size), CRYSTAL_SHADOW), sh),
                (0, int(size * 0.010)))

    out = Image.alpha_composite(bg.convert("RGBA"), shimg)
    return Image.alpha_composite(out, inner).convert("RGB")


def rounded(img, r_frac):
    """切圆角，返回 RGBA（角落是透明的）。

    ★ 半径刻意取 0.18 而不是更大：iOS 会**再**给 apple-touch-icon 套一层
      自己的 squircle 遮罩（半径约 22.4%）。我们的圆角只要比它小，
      就既不会出现"圆角套圆角"的双层轮廓，也不会在 iOS 上露出直角。
      同时 iOS 不保留 alpha，会把透明角落合成成黑色 —— 但那几个黑角
      正好落在 squircle 之外，会被裁掉，所以无害。

    ★ maskable 不能用这个函数。那套图必须满铺不透明，
      圆角由系统按各家 ROM 的形状去裁（见 pwa_maskable 的注释）。
    """
    S = img.size[0]
    m = Image.new("L", (S, S), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, S - 1, S - 1],
                                        radius=int(S * r_frac), fill=255)
    out = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    out.paste(img.convert("RGB"), (0, 0), m)
    return out


def pwa_maskable(big, size):
    """Android 自适应图标（manifest 里 purpose: "maskable" 的那两张）。

    和 "any" 图标的两处区别，每一处都对应一个具体故障：

    ① **必须不透明、必须满铺**。系统会把这张图裁成圆 / 圆角方 / 水滴
       （各家 ROM 不同）。透明底被裁之后露出来的不是桌面壁纸，
       是系统给的灰色默认底 —— 一个发光叶子浮在灰方块上，
       比不提供 maskable 还难看。
       **所以这张图不能用 rounded()**，圆角交给系统。

    ② **图形只能占中间一块**。规范只保证"中心直径 80% 的圆"内不被裁
       （safe zone）。按画布边长算，四个角最多可能被啃掉 ~20%。
       这里取 0.70：叶子的外形接近圆形，直径 0.70 的圆稳稳落在
       0.80 的 safe zone 内，尖角不会被切。
       （原来是 0.58，太保守了 —— 叶子在桌面上显得小，四周一大圈空底，
         那一圈空底就是"黑方块"观感的主要来源。）

    ★ 2026-10-19 底色从 #101010 换成水晶浅底，见 crystal_bg 的注释。
      原来要求"底色必须等于 manifest 的 background_color"是为了让桌面图标
      和启动闪屏看起来是同一个 app。现在这两个刻意不一致了 ——
      取舍和原因写在 md/mobile.md 的图标那一节。
    """
    return on_crystal(big, size, 0.70)


def pwa(big, icondir):
    """产出 manifest 里引用的四张图，全部放 public/icons/。

    ★ 为什么 PWA 图标不能放 app/ 下面让 Next 的约定式路由处理：
      app/icon.svg 那套约定只负责 <link rel="icon">（浏览器标签页图标），
      它不会写进 manifest。manifest 的 icons 是**自己声明的 URL**，
      所以这些文件必须是 public/ 下可直接按路径访问的静态资源 ——
      /icons/icon-192.png 这个地址要能真的 200。

    ★ 为什么 192 和 512 都要，不能只给 512 让系统缩：
      Chrome 的安装判定是**按尺寸精确匹配**的，少一个尺寸就不满足条件、
      菜单里不出现"安装应用"。这是个硬性检查，不是画质问题。
    """
    import os

    os.makedirs(icondir, exist_ok=True)

    # ========================================================================
    # ★★ 这两张 purpose:"any" 的图**故意长得不一样**，这是本函数最关键的一点。
    #
    # 依据：Chromium 在没有 maskable 图标时的选择规则是
    #     192 → 桌面图标        512 → 启动闪屏
    # （这条规则出自 Chromium issue 40244503 的描述。我们正是因为那个 bug
    #   才摘掉了 maskable —— 有 maskable 的话它会霸占闪屏图。）
    #
    # 既然两张图各管一件事，那就按各自的需求来做：
    #
    #   icon-192（桌面）→ **水晶浅底、满铺不透明**
    #       桌面图标会被系统/启动器放进一个背板或框里。透明的图放进去
    #       框内就是空的 —— 2026-10-19 实测：在一排有完整画面的 app 中间，
    #       那个只有线条的图标显得特别空、特别弱。所以这张必须有底。
    #
    #   icon-512（闪屏）→ **保持透明**
    #       闪屏是"图标居中铺在 background_color 上"。透明图的透明区
    #       直接透出底色，看不到任何方块边界；有底色的图在这里就是
    #       "一个浅色方块浮在深灰上"，非常割裂。
    #
    # ★ 所以**不要**好心把这两张统一成一样的。它们的差异是刻意的，
    #   统一哪一边都会坏掉另一件事。
    # ========================================================================

    # 桌面图标：浅底。在 384 上合成再缩一半（2 倍降采样只做抗锯齿，不丢结构）。
    # frac 0.76 比 maskable 的 0.70 大一点 —— 这张不需要留 safe zone，
    # 系统的背板裁切比 maskable 的 ROM 异形裁切温和得多。
    on_crystal(render(384, glow=0.6, margin_frac=0.03), 384, 0.76).resize(
        (192, 192), Image.LANCZOS
    ).save(f"{icondir}/icon-192.png")

    # 闪屏图：透明底，直接从 1024 缩。
    big.resize((512, 512), Image.LANCZOS).save(f"{icondir}/icon-512.png")

    # purpose: "maskable" —— 不透明满铺 + 缩进 safe zone
    # ★ 这两张**目前 manifest 没有引用**（见 app/manifest.ts 里的长注释）：
    #   Chromium issue 40244503 导致只要声明了 maskable，它就会霸占闪屏图。
    #   文件仍然生成，等那个 bug 修了把两条声明加回去就能用。
    # ★ 192 那张单独在 384 上合成再缩一半，不从 512 缩：
    #   512→192 是 2.67 倍，水晶底的柔光和叶子高光会被一起抹掉。
    pwa_maskable(big, 512).save(f"{icondir}/maskable-512.png")
    pwa_maskable(render(384, glow=0.6, margin_frac=0.03), 384).resize(
        (192, 192), Image.LANCZOS
    ).save(f"{icondir}/maskable-192.png")


def main(outdir, icondir=None):
    big = render(1024)

    # ICO：透明底多尺寸。
    # 小尺寸帧 = 几乎不要光晕 + 更粗的线 + 更小的留白；大尺寸帧用完整效果。
    tiny = render(256, glow=0.0, margin_frac=0.015, stroke=STROKE_W * 1.2)
    small = render(256, glow=0.35, margin_frac=0.03, stroke=STROKE_W * 1.1)
    frames = [tiny.resize((16, 16), Image.LANCZOS),
              small.resize((32, 32), Image.LANCZOS)]
    frames += [big.resize((s, s), Image.LANCZOS) for s in (48, 64, 128, 256)]
    frames[-1].save(f"{outdir}/favicon.ico", append_images=frames[:-1],
                    sizes=[im.size for im in frames])

    # apple-touch-icon：水晶浅底 + 圆角。
    #
    # ★ 为什么在 360 上合成再缩到 180，而不是在 1024 上合成：
    #   原来是 1024 → 180，一次降采样 5.7 倍。LANCZOS 在这个倍率下
    #   会把细描边连同它的高光一起抹平，成品发灰发糊 —— 这是"图标有点糊"
    #   最直接的原因，和模糊层关系不大。
    #   改成目标尺寸的 2 倍（180×2=360）合成、再缩一半：
    #   2 倍降采样刚好只做抗锯齿，不丢结构。
    #   叶子本身仍然从 1024 的大图缩下来（它是矢量展开的，缩小无损失），
    #   变的只是"合成在多大的画布上"。
    apple_big = render(360, glow=0.55, margin_frac=0.03)
    apple = on_crystal(apple_big, 360, 0.80)
    rounded(apple, 0.18).resize((180, 180), Image.LANCZOS).save(
        f"{outdir}/apple-icon.png"
    )

    # PWA 图标（manifest 引用）。给了目录才生成，默认不动。
    if icondir:
        pwa(big, icondir)

    return big


if __name__ == "__main__":
    import sys

    args = [a for a in sys.argv[1:] if not a.startswith("-")]
    out = args[0] if args else "."
    # 第二个参数 = PWA 图标目录，约定是 public/icons
    icons = args[1] if len(args) > 1 else None
    big = main(out, icons)
    if "--preview" in sys.argv:
        big.save(f"{out}/leaf-preview-1024.png")
    print("written to", out)
