/* public/sw.js
 * ============================================================================
 * Service Worker —— 装在浏览器里的一个"网络代理"
 * ============================================================================
 *
 * 【它到底是什么】
 * 一段**独立于页面**运行的脚本。注册之后，这个站点发出的每一个网络请求
 * 都会先经过它，它可以决定：放行、改写、或者直接拿缓存顶回去。
 * 页面关了它还活着（空闲会被系统杀掉，有事件再唤醒），所以它里面
 * **没有 window、没有 document、没有 DOM**，只有 self。
 *
 * 【为什么 PWA 需要它】
 * 两个理由，第二个是硬性的：
 *   ① 断网 / 弱网时还能打开壳子，而不是 Chrome 的恐龙页 —— "像 app"的关键。
 *   ② Chrome 判定"可安装"的条件里包含"注册了一个带 fetch 处理函数的 SW"。
 *      注意是**带 fetch 处理函数**：写一个空的 sw.js 注册成功也不算，
 *      必须真的 addEventListener("fetch", ...)。
 *
 * 【放在 public/ 而不是 app/ 的原因 —— 这条是 SW 独有的坑】
 * SW 有"作用域"限制：一个 SW 只能管辖**它自己所在目录及以下**的请求。
 *   /sw.js        → 作用域 /          ← 整站，这是我们要的
 *   /js/sw.js     → 作用域 /js/       ← 只能管 /js 下面，等于废了
 * 所以它必须在站点根路径上，也就是 public/ 的根。
 * （非要放子目录的话，响应头得带 Service-Worker-Allowed，Next 的静态文件
 *   没法加这个头，等于此路不通。）
 *
 * 【最重要的一条：这里的缓存策略是"白名单制"，不是"全站缓存"】
 * 网上的 PWA 教程大多给的是"缓存优先，所有请求都查缓存"。
 * 那套策略**会直接搞坏这个项目**，具体会坏三处：
 *   1. /api/chat 是 SSE 流式响应。缓存优先会先返回上一次的旧回答，
 *      而且 Cache API 存一个无限长的流会一直占内存不释放。
 *   2. 所有 POST / PATCH / DELETE（发消息、扣积分、删对话）一旦被拦，
 *      你会看到"操作成功"但数据库里什么都没变。
 *   3. 带 Cookie 的鉴权请求被缓存后，换账号登录会读到上一个人的数据。
 * 所以下面的 fetch 处理函数是**先排除、再处理**：默认一律放过，
 * 只对明确安全的那一类（GET + 自家静态资源）才动手。
 *
 * 【改了这个文件之后】
 * 浏览器按**字节**比较 sw.js 有没有变。改一个字节就会触发更新流程：
 * 新 SW 进入 installing → waiting，默认要等所有旧页面关掉才接管。
 * 下面用 skipWaiting + clients.claim 让它立刻接管（代价见那两处注释）。
 * 如果你改完手机上没反应：Chrome → 地址栏右侧锁图标 → 网站设置 →
 * 清除数据，或者把已装的 app 卸了重装，这是调试期最省事的办法。
 * ==========================================================================*/

/* 缓存名里带版本号。想让旧缓存全部失效，就把这个数字 +1 ——
 * activate 阶段会把名字不等于当前值的缓存全删掉。
 * ★ 不带版本号的后果：你改了 CSS，用户手机上永远是旧样式，
 *   而且你没有任何办法远程让它失效。 */
/* ★ 2026-10-19 升到 v3（当天第二次）。
 *   v1 → v2：发现 v1 里缓存着旧的 /icons/*.png，而 activate 只删
 *            "名字不等于当前值"的缓存 —— 名字没变就永远不会被清。
 *   v2 → v3：manifest 的图标声明又改了一次（摘掉 maskable），
 *            顺手让旧缓存整体失效。
 *   v3 → v4：icon-192 改成水晶浅底（桌面图标要填满启动器的框），
 *            icon-512 保持透明（闪屏要无边界）。两张图内容都变了。
 *   这个版本号就是你唯一的远程失效手段，改了缓存策略或静态资源内容就 +1，
 *   并且要和 app/manifest.ts 里图标 src 的 ?v= 一起改。 */
const CACHE = "dream-ai-v4";

/* 离线时兜底显示的页面。这里直接用聊天页：
 * 它是 start_url，而且 App Router 的页面壳子本身不依赖接口数据。 */
const OFFLINE_URL = "/chat";

/* ---------------------------------------------------------------- install
 * 新 SW 第一次被发现时跑一次。适合做"预热缓存"。
 *
 * ★ 这里**故意只预缓存一个 URL**，没有把 JS/CSS 列进来。
 *   原因：Next 构建产物的文件名带 hash（/_next/static/chunks/xxx-a1b2c3.js），
 *   每次 build 都变，手写列表第二天就全是 404，而 addAll 里**任意一个
 *   请求失败，整个 install 就失败**，SW 直接装不上。
 *   带 hash 的静态资源交给下面的"访问到了再缓存"策略，天然不会过期。
 */
self.addEventListener("install", (event) => {
    event.waitUntil(
        (async () => {
            const cache = await caches.open(CACHE);
            // 单独 try：离线兜底页拿不到也不该阻断安装
            try {
                await cache.add(new Request(OFFLINE_URL, { cache: "reload" }));
            } catch {
                /* 忽略：装不上兜底页只是少个离线体验，不影响其他功能 */
            }
            /* skipWaiting：跳过"等旧页面全部关闭"的等待期，立刻进入 activate。
             * ★ 代价：如果用户正开着一个用旧版 JS 的页面，新 SW 接管后
             *   它再去请求 chunk 可能对不上版本。对单人自用的站可以接受，
             *   换来的是"改完刷新就生效"。多人线上站应该改成提示用户刷新。 */
            await self.skipWaiting();
        })()
    );
});

/* ---------------------------------------------------------------- activate
 * 接管流量之前跑一次。标准动作：清理旧版本缓存。
 */
self.addEventListener("activate", (event) => {
    event.waitUntil(
        (async () => {
            const names = await caches.keys();
            await Promise.all(
                names.map((n) => (n === CACHE ? null : caches.delete(n)))
            );
            /* clients.claim：让**已经打开**的页面也立刻受这个 SW 管。
             * 不写的话，第一次装好之后当前这个页面仍然是"没有 SW"的状态，
             * 要刷新一次才生效 —— 调试时很容易误判成"注册失败了"。 */
            await self.clients.claim();
        })()
    );
});

/* ---------------------------------------------------------------- 放行判定
 * 返回 true = 这个请求**完全不碰**，原样交给网络。
 * 整个文件的安全性都压在这个函数上，加策略之前先看它。
 */
function shouldBypass(request) {
    // ① 只处理 GET。POST/PATCH/DELETE 全部放过（见文件顶部第 2 条）
    if (request.method !== "GET") return true;

    const url = new URL(request.url);

    // ② 跨域请求放过：第三方 CDN、图床、厂商接口不该进我们的缓存，
    //    而且不同源的响应多数是 opaque 的，缓存了也读不出状态码
    if (url.origin !== self.location.origin) return true;

    // ③ 所有接口放过。
    //    /api/chat 是 SSE 流式；其余接口都带登录态，缓存会串号。
    //    ★ 这一条是整个文件里最不能动的一行。
    if (url.pathname.startsWith("/api/")) return true;

    // ④ 上传的附件和头像放过：它们是私有资源，要走鉴权，
    //    而且文件名是 uuid，缓存了也命中不了第二次
    if (url.pathname.startsWith("/upload/")) return true;

    // ⑤ SSE / 流式的通用特征：请求头明确要 event-stream
    if (request.headers.get("accept")?.includes("text/event-stream"))
        return true;

    // ⑥ Next 开发模式的热更新通道，缓存了会导致改代码页面不刷新
    if (url.pathname.startsWith("/_next/webpack-hmr")) return true;

    return false;
}

/* 带 hash 的构建产物 —— 内容和 URL 一一对应，可以放心长期缓存。
 *
 * ★ 2026-10-19 把 /icons/ 从这里**移除**了，这是一个真实踩到的 bug：
 *   判定"可以缓存优先"的依据不是"它是静态文件"，而是
 *   **"URL 变了内容才会变"**（也就是文件名里带内容 hash）。
 *     /_next/static/chunks/xxx-a1b2c3.js  ← 带 hash，改代码 URL 就变，安全
 *     /icons/maskable-512.png             ← 文件名写死，内容换了 URL 不变
 *
 *   结果：重新生成图标、卸载重装 PWA、清网站数据，手机上**还是旧图标**。
 *   因为 SW 的 Cache Storage 和"网站数据"不是同一个东西，而且装 PWA 时
 *   Chrome 取 manifest 里的图标会经过 SW —— 它从缓存里拿到旧 PNG，
 *   把旧图标烧进了桌面图标（安卓的 WebAPK 在安装那一刻就定型了）。
 *   排查时极难联想到 SW，因为"我明明清过数据了"。
 *
 *   移除后 /icons/ 落到文件末尾"不接管"那条，交给浏览器自己的 HTTP 缓存 ——
 *   HTTP 缓存会按响应头校验新鲜度，不会像这里一样无条件命中。
 *   代价是图标少了一层离线保障，可以忽略：装过的 PWA 图标在系统桌面里，
 *   不依赖这个缓存。
 */
function isImmutableAsset(url) {
    return url.pathname.startsWith("/_next/static/");
}

/* ---------------------------------------------------------------- fetch
 * 每一个请求都会进这里。Chrome 的"可安装"判定也在找这个监听器。
 *
 * ★ 关键写法：**不满足条件就直接 return，不要调用 respondWith**。
 *   一旦 respondWith 了，这个请求的命运就全归你管 —— 你的代码抛异常，
 *   用户看到的是网络错误，而不是浏览器自己去请求。
 *   "默认不接管"是这里唯一安全的默认值。
 */
self.addEventListener("fetch", (event) => {
    const { request } = event;

    if (shouldBypass(request)) return; // ← 什么都不做 = 浏览器照常发请求

    const url = new URL(request.url);

    // 策略 A｜静态产物：缓存优先（cache-first）
    // 命中就直接返回，不走网络 —— 这是"秒开"的来源。
    // URL 带 hash，内容不可能变，所以不存在拿到旧文件的风险。
    if (isImmutableAsset(url)) {
        event.respondWith(
            (async () => {
                const cached = await caches.match(request);
                if (cached) return cached;
                const res = await fetch(request);
                // ★ 只缓存 200 的基础响应。把 206（分段）或错误页存进去，
                //   下次命中会拿到一个残缺文件，表现是"图裂了但只在手机上裂"。
                if (res.ok && res.type === "basic") {
                    const cache = await caches.open(CACHE);
                    cache.put(request, res.clone()); // ★ 必须 clone：响应体只能读一次
                }
                return res;
            })()
        );
        return;
    }

    // 策略 B｜页面导航：网络优先，失败才回缓存（network-first）
    // 页面内容会变（新对话、新历史），所以必须先问网络；
    // 彻底断网时回退到 install 时存下的那张壳子，避免恐龙页。
    if (request.mode === "navigate") {
        event.respondWith(
            (async () => {
                try {
                    const res = await fetch(request);
                    if (res.ok) {
                        const cache = await caches.open(CACHE);
                        cache.put(OFFLINE_URL, res.clone());
                    }
                    return res;
                } catch {
                    const cached =
                        (await caches.match(request)) ||
                        (await caches.match(OFFLINE_URL));
                    if (cached) return cached;
                    // 连兜底都没有：造一个最小的离线页，别让用户看空白
                    return new Response(
                        "<meta charset=utf-8><body style='background:#101010;color:#f5f7ff;font:16px/1.6 system-ui;display:grid;place-items:center;height:100vh;margin:0'>当前离线，连上网络后重试",
                        { headers: { "Content-Type": "text/html; charset=utf-8" } }
                    );
                }
            })()
        );
        return;
    }

    // 其他 GET（比如字体、public 下的 svg）：不接管，交给浏览器自己的 HTTP 缓存。
    // 浏览器本来就会按响应头缓存这些，没必要在这里重复一套。
});
