/**
 * 烟花集 · 后端服务（零依赖，Node 自带 http + fs）
 * ------------------------------------------------------------
 * 静态资源 + REST API + JSON 文件持久化（data/db.json）
 * 启动：node server.mjs        默认 8899，监听 0.0.0.0（手机同 WiFi 可访问）
 * 环境变量：PORT / ADMIN_PWD / DATA_FILE
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8899);
const ADMIN_PWD = process.env.ADMIN_PWD || '8888';
const DATA_FILE = process.env.DATA_FILE || path.join(ROOT, 'data', 'db.json');

/* ============================ 商品定义（来自烟花.docx） ============================ */
const PRODUCTS = [
    { id: 'p01', name: '中洲三分钟', price: 35, cost: 25, spec: '单支 · 约 3 分钟', size: '大型', type: '高空', img: 'img/p01.jpg', hot: true,  stock: 20 },
    { id: 'p02', name: '网红扇',     price: 25, cost: 15, spec: '单把 · 扇形喷花', size: '中型', type: '地面', img: 'img/p02.jpg', hot: true,  stock: 20 },
    { id: 'p03', name: '大力金刚',   price: 30, cost: 20, spec: '单支 · 手持喷花', size: '中型', type: '地面', img: 'img/p03.jpg', hot: false, stock: 20 },
    { id: 'p04', name: '情有独钟',   price: 30, cost: 15, spec: '单支 · 心形喷花', size: '中型', type: '地面', img: 'img/p04.jpg', hot: false, stock: 20  },
    { id: 'p05', name: '星光魔法',   price: 10, cost: 5,  spec: '两根装 · 手持', size: '小型', type: '手持', img: 'img/p05.jpg', hot: false, stock: 20 },
    { id: 'p06', name: '狗尾巴草',   price: 10, cost: 5,  spec: '单支 · 手持', size: '小型', type: '手持', img: 'img/p06.jpg', hot: false, stock: 20 },
    { id: 'p07', name: '小熊转转',   price: 25, cost: 15, spec: '单支 · 旋转升空', size: '中型', type: '地面', img: 'img/p07.jpg', hot: false, stock: 20 },
    { id: 'p08', name: '快乐360',    price: 20, cost: 10, spec: '两个装 · 旋转喷花', size: '小型', type: '地面', img: 'img/p08.jpg', hot: false, stock: 20 },
    { id: 'p09', name: '心动丘比特', price: 8,  cost: 5,  spec: '两个装 · 手持', size: '小型', type: '手持', img: 'img/p09.jpg', hot: false, stock: 20 },
    { id: 'p10', name: '牛气冲天',   price: 25, cost: 15, spec: '单支 · 冲天喷花', size: '中型', type: '地面', img: 'img/p10.jpg', hot: false, stock: 20 },
    { id: 'p11', name: '水母',       price: 15, cost: 8,  spec: '三个装 · 低空', size: '小型', type: '手持', img: 'img/p11.jpg', hot: false, stock: 20 },
    { id: 'p12', name: '步惊云',     price: 8,  cost: 5,  spec: '六个装 · 地面旋转', size: '小型', type: '手持', img: 'img/p12.jpg', hot: false, stock: 20 },
    { id: 'p13', name: '星星之火',   price: 30, cost: 20, spec: '单支 · 星形喷花', size: '大型', type: '高空', img: 'img/p13.jpg', hot: true,  stock: 20 },
    { id: 'p14', name: '爆暴战队',   price: 15, cost: 10, spec: '八个装 · 组合', size: '小型', type: '组合', img: 'img/p14.jpg', hot: false, stock: 20 },
    { id: 'p15', name: '大舞龙棒',   price: 15, cost: 10, spec: '单支 · 长杆喷花', size: '小型', type: '手持', img: 'img/p15.jpg', hot: false, stock: 20 },
    { id: 'p16', name: '笑脸',       price: 25, cost: 15, spec: '单支 · 笑脸造型', size: '中型', type: '地面', img: 'img/p16.jpg', hot: false, stock: 20  },
    { id: 'p17', name: '孔雀开屏',   price: 35, cost: 20, spec: '单支 · 开屏喷花', size: '大型', type: '高空', img: 'img/p17.jpg', hot: true,  stock: 20 },
    { id: 'p18', name: '多福',       price: 15, cost: 8,  spec: '单支 · 福字喷花', size: '小型', type: '手持', img: 'img/p18.jpg', hot: false, stock: 20 },
    { id: 'p19', name: '时尚之星',   price: 15, cost: 8,  spec: '两个装 · 手持', size: '小型', type: '手持', img: 'img/p19.jpg', hot: false, stock: 20 },
    { id: 'p20', name: '快乐仙女棒', price: 18, cost: 10, spec: '五根装 · 手持', size: '小型', type: '手持', img: 'img/p20.jpg', hot: true,  stock: 20 },
    { id: 'p21', name: '加特林',     price: 50, cost: 35, spec: '单支 · 连发', size: '大型', type: '组合', img: 'img/p21.jpg', hot: true,  stock: 20  },
    { id: 'p22', name: '手持瀑布',   price: 10, cost: 5,  spec: '单支 · 瀑布喷花', size: '小型', type: '手持', img: 'img/p22.jpg', hot: false, stock: 20 }
];

const P = new Map(PRODUCTS.map(p => [p.id, p]));

/* ============================ 数据存取 ============================ */
function defaultDb() {
    const stock = {};
    PRODUCTS.forEach(p => { stock[p.id] = p.stock; });
    return { seq: 1000, stock, orders: [], groups: [], boxes: [] };
}

let db = defaultDb();

const CHOICES_FILE = path.join(ROOT, 'data', 'choices.json');
let choices = {};
try {
    if (fs.existsSync(CHOICES_FILE)) choices = JSON.parse(fs.readFileSync(CHOICES_FILE, 'utf8')) || {};
} catch (e) { choices = {}; }

function ensureDataFile() {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    if (!fs.existsSync(DATA_FILE)) {
        fs.writeFileSync(DATA_FILE, JSON.stringify(defaultDb(), null, 2));
    }
    try {
        db = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
        PRODUCTS.forEach(p => { if (db.stock[p.id] == null) db.stock[p.id] = p.stock; });
    } catch (e) {
        console.error('[db] 读取失败，使用默认数据:', e.message);
        db = defaultDb();
    }
}

let saveTimer = null;
function persist() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
        try {
            fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
            const tmp = DATA_FILE + '.tmp';
            fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
            fs.renameSync(tmp, DATA_FILE);
        } catch (e) {
            console.error('[db] 写入失败:', e.message);
        }
    }, 30);
}

/* ============================ 工具 ============================ */
function json(res, code, obj) {
    const body = JSON.stringify(obj);
    res.writeHead(code, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
    });
    res.end(body);
}
function ok(res, data) { return json(res, 200, { code: 0, msg: 'success', data: data === undefined ? null : data }); }
function fail(res, code, msg, httpStatus = 400) { return json(res, httpStatus, { code, msg, data: null }); }

function readBody(req) {
    return new Promise((resolve, reject) => {
        let size = 0;
        const chunks = [];
        req.on('data', c => {
            size += c.length;
            if (size > 1024 * 256) { reject(new Error('body too large')); req.destroy(); return; }
            chunks.push(c);
        });
        req.on('end', () => {
            const raw = Buffer.concat(chunks).toString('utf8');
            if (!raw) return resolve({});
            try { resolve(JSON.parse(raw)); } catch { resolve({}); }
        });
        req.on('error', reject);
    });
}

function nextNo(prefix) {
    db.seq = (db.seq || 1000) + 1;
    return prefix + db.seq;
}
function nowText() {
    const d = new Date();
    const p = n => (n < 10 ? '0' + n : '' + n);
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}
function stockOf(id) { return db.stock[id] == null ? 0 : db.stock[id]; }
function catalog() {
    return PRODUCTS.map(p => ({ ...p, stock: stockOf(p.id) }));
}
function isAdmin(req, body) {
    const pwd = req.headers['x-admin-pwd'] || (body && body.pwd) || new URL(req.url, 'http://x').searchParams.get('pwd');
    return pwd === ADMIN_PWD;
}

/* ============================ 业务方法 ============================ */
function createOrder(payload, clientId) {
    const { name, phone, addr, note, items } = payload || {};
    if (!name || !String(name).trim()) return { err: '请填写收货人' };
    if (!/^1[3-9]\d{9}$/.test(String(phone || '').trim())) return { err: '手机号格式不正确' };
    if (!addr || String(addr).trim().length < 4) return { err: '请填写详细地址' };
    if (!Array.isArray(items) || !items.length) return { err: '订单为空' };

    const lines = [];
    for (const it of items) {
        const p = P.get(it.id);
        const qty = Math.max(1, parseInt(it.qty, 10) || 1);
        if (!p) return { err: '商品不存在' };
        if (stockOf(p.id) < qty) return { err: p.name + ' 库存不足' };
        lines.push({ id: p.id, name: p.name, price: p.price, qty });
    }

    lines.forEach(l => { db.stock[l.id] -= l.qty; });
    const total = lines.reduce((s, l) => s + l.price * l.qty, 0);
    const order = {
        no: nextNo('FY'), time: nowText(), items: lines, total,
        name: String(name).trim(), phone: String(phone).trim(), addr: String(addr).trim(),
        note: String(note || '').trim(), status: '待发货', clientId: clientId || 'anon'
    };
    db.orders.unshift(order);
    persist();
    return { order };
}

function drawBox(tier) {
    const target = Number(tier);
    if (![50, 100].includes(target)) return { err: '档位不正确' };

    const withBig = target === 100;   // 100 元档：小 + 中 + 大混合
    for (let attempt = 0; attempt < 240; attempt++) {
        const picked = {};
        const items = [];
        let value = 0, guard = 0, hasBig = false;

        const pool = PRODUCTS.filter(p => stockOf(p.id) > 0 && (withBig || p.size !== '大型'));
        if (!pool.length) break;

        while (value < target && items.length < 5 && guard++ < 40) {
            const p = pool[Math.floor(Math.random() * pool.length)];
            if (!p || picked[p.id]) continue;
            picked[p.id] = 1;
            items.push(p);
            value += p.price;
            if (p.size === '大型') hasBig = true;
        }
        if (value >= target && items.length && (!withBig || hasBig)) {
            items.forEach(p => { db.stock[p.id] -= 1; });
            return { items, value };
        }
    }
    return { err: '这一档暂时没有可抽的库存了' };
}

function salesSummary() {
    const sold = {};
    db.orders.forEach(o => {
        if (o.status === '已取消') return;
        o.items.forEach(it => { sold[it.id] = (sold[it.id] || 0) + it.qty; });
    });
    const rows = PRODUCTS.map(p => {
        const q = sold[p.id] || 0;
        const revenue = q * p.price;
        const cost = q * p.cost;
        return {
            id: p.id, name: p.name, price: p.price, cost: p.cost,
            sold: q, stock: stockOf(p.id),
            revenue, costAmount: cost, profit: revenue - cost
        };
    });
    const total = rows.reduce((a, r) => ({
        sold: a.sold + r.sold, revenue: a.revenue + r.revenue,
        costAmount: a.costAmount + r.costAmount, profit: a.profit + r.profit
    }), { sold: 0, revenue: 0, costAmount: 0, profit: 0 });
    return { rows, total, orders: db.orders.length, groups: db.groups.length };
}

/* ============================ 路由 ============================ */
const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const pathname = decodeURIComponent(url.pathname);

    try {
        /* ---------- API ---------- */
        if (pathname.startsWith('/api/')) {
            if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

            /* 商品目录 */
            if (pathname === '/api/catalog' && req.method === 'GET') {
                return ok(res, { products: catalog(), types: ['手持', '地面', '高空', '组合'], sizes: ['小型', '中型', '大型'] });
            }

            /* 下单 */
            if (pathname === '/api/orders' && req.method === 'POST') {
                const body = await readBody(req);
                const r = createOrder(body, req.headers['x-client-id']);
                if (r.err) return fail(res, 40001, r.err);
                return ok(res, r.order);
            }

            /* 我的订单 */
            if (pathname === '/api/orders' && req.method === 'GET') {
                const mine = url.searchParams.get('mine');
                const cid = req.headers['x-client-id'];
                let list = db.orders;
                if (mine === '1' && cid) list = list.filter(o => o.clientId === cid);
                return ok(res, list.slice(0, 100));
            }

            /* 按订单号查询（付款页用） */
            let m2 = pathname.match(/^\/api\/orders\/by-no\/([\w-]+)$/);
            if (m2 && req.method === 'GET') {
                const o = db.orders.find(x => x.no === m2[1]);
                if (!o) return fail(res, 40401, '订单不存在');
                return ok(res, o);
            }



            /* 取消订单 */
            let m = pathname.match(/^\/api\/orders\/([\w-]+)\/cancel$/);
            if (m && req.method === 'POST') {
                const o = db.orders.find(x => x.no === m[1]);
                if (!o) return fail(res, 40401, '订单不存在');
                if (o.status !== '待发货') return fail(res, 40002, '当前状态不能取消');
                o.items.forEach(it => { db.stock[it.id] = (db.stock[it.id] || 0) + it.qty; });
                o.status = '已取消';
                persist();
                return ok(res, o);
            }

            /* 确认收货 */
            m = pathname.match(/^\/api\/orders\/([\w-]+)\/done$/);
            if (m && req.method === 'POST') {
                const o = db.orders.find(x => x.no === m[1]);
                if (!o) return fail(res, 40401, '订单不存在');
                o.status = '已完成';
                persist();
                return ok(res, o);
            }

            /* 开盲盒 */
            if (pathname === '/api/box' && req.method === 'POST') {
                const body = await readBody(req);
                const r = drawBox(body.tier);
                if (r.err) return fail(res, 40003, r.err);
                const order = {
                    no: nextNo('BB'), time: nowText(),
                    items: r.items.map(p => ({ id: p.id, name: p.name + '（盲盒）', price: 0, qty: 1 })),
                    total: Number(body.tier), name: '盲盒玩家', phone: '—', addr: '盲盒 · 到店自取',
                    note: '盲盒 ¥' + body.tier + ' · 市场价 ' + r.value,
                    status: '待发货', boxTier: Number(body.tier), boxValue: r.value,
                    clientId: req.headers['x-client-id'] || 'anon'
                };
                db.orders.unshift(order);
                db.boxes.unshift({ tier: Number(body.tier), items: r.items.map(p => p.name), value: r.value, time: nowText() });
                persist();
                return ok(res, { order, items: r.items.map(p => ({ id: p.id, name: p.name, img: p.img, price: p.price })), value: r.value });
            }

            /* 拼单列表 / 创建 */
            if (pathname === '/api/groups' && req.method === 'GET') {
                return ok(res, db.groups.slice(0, 50));
            }
            if (pathname === '/api/groups' && req.method === 'POST') {
                const body = await readBody(req);
                const p = P.get(body.productId);
                const qty = Math.max(1, parseInt(body.qty, 10) || 1);
                if (!p) return fail(res, 40001, '商品不存在');
                if (stockOf(p.id) < qty) return fail(res, 40001, '库存不足');
                const g = {
                    code: 'FY' + Math.floor(1000 + Math.random() * 9000),
                    productId: p.id, qty, owner: (body.owner || '团长').toString().slice(0, 12),
                    members: [(body.owner || '团长').toString().slice(0, 12)],
                    time: nowText(), status: 'open'
                };
                db.groups.unshift(g);
                persist();
                return ok(res, g);
            }

            /* 加入拼单 */
            m = pathname.match(/^\/api\/groups\/([\w]+)\/join$/);
            if (m && req.method === 'POST') {
                const body = await readBody(req);
                const g = db.groups.find(x => x.code === m[1]);
                if (!g) return fail(res, 40402, '拼单不存在或已结束');
                const name = (body.name || '好友').toString().slice(0, 12);
                if (!g.members.includes(name)) g.members.push(name);
                persist();
                return ok(res, g);
            }

            /* 拼单 9 折下单 */
            m = pathname.match(/^\/api\/groups\/([\w]+)\/order$/);
            if (m && req.method === 'POST') {
                const g = db.groups.find(x => x.code === m[1]);
                if (!g) return fail(res, 40402, '拼单不存在');
                if (g.members.length < 2) return fail(res, 40004, '还没成团，不能下单');
                const p = P.get(g.productId);
                if (stockOf(p.id) < g.qty) return fail(res, 40001, '库存不足');
                db.stock[p.id] -= g.qty;
                const price = Math.round(p.price * 0.9 * 100) / 100;
                const order = {
                    no: nextNo('PT'), time: nowText(),
                    items: [{ id: p.id, name: p.name + '（拼单 9 折）', price, qty: g.qty }],
                    total: price * g.qty, name: g.owner, phone: '—', addr: '拼单 · 到店自取',
                    note: '拼单码 ' + g.code, status: '待发货',
                    clientId: req.headers['x-client-id'] || 'anon'
                };
                db.orders.unshift(order);
                g.status = 'done';
                persist();
                return ok(res, order);
            }

            /* 选图（仅本地演示用）：把某张候选图设为该商品主图，并记录选择 */
            if (pathname === '/api/dev/pick' && req.method === 'POST') {
                const body = await readBody(req);
                const pid = String(body.pid || '');
                const n = parseInt(body.n, 10) || 1;
                if (!/^p\d{2}$/.test(pid)) return fail(res, 40001, '商品号不正确');
                const src = path.join(ROOT, 'img_review', `${pid}_${n}.jpg`);
                const dst = path.join(ROOT, 'img', `${pid}.jpg`);
                if (!fs.existsSync(src)) return fail(res, 40403, '这张候选图不存在');
                fs.copyFileSync(src, dst);
                choices[pid] = n;
                fs.writeFileSync(CHOICES_FILE, JSON.stringify(choices, null, 2));
                return ok(res, { pid, n });
            }

            /* 当前每款用了第几张候选 */
            if (pathname === '/api/dev/choices' && req.method === 'GET') {
                return ok(res, choices);
            }

            /* 后台：汇总 */
            if (pathname === '/api/admin/summary' && req.method === 'GET') {
                if (!isAdmin(req)) return fail(res, 40300, '密码不对', 403);
                return ok(res, salesSummary());
            }

            /* 后台：全部订单（最近 50 笔） */
            if (pathname === '/api/admin/orders' && req.method === 'GET') {
                if (!isAdmin(req)) return fail(res, 40300, '密码不对', 403);
                return ok(res, db.orders.slice(0, 50));
            }

            /* 后台：改库存 */
            if (pathname === '/api/admin/stock' && req.method === 'POST') {
                const body = await readBody(req);
                if (!isAdmin(req, body)) return fail(res, 40300, '密码不对', 403);
                const p = P.get(body.id);
                if (!p) return fail(res, 40001, '商品不存在');
                db.stock[p.id] = Math.max(0, stockOf(p.id) + (parseInt(body.delta, 10) || 0));
                persist();
                return ok(res, { id: p.id, stock: db.stock[p.id] });
            }

            /* 后台：重置 */
            if (pathname === '/api/admin/reset' && req.method === 'POST') {
                const body = await readBody(req);
                if (!isAdmin(req, body)) return fail(res, 40300, '密码不对', 403);
                db = defaultDb();
                persist();
                return ok(res, null);
            }

            return fail(res, 40400, '接口不存在', 404);
        }

        /* ---------- 静态资源 ---------- */
        let filePath = pathname === '/' ? '/index.html' : pathname;
        const full = path.join(ROOT, path.normalize(filePath).replace(/^(\.\.[/\\])+/, ''));
        if (!full.startsWith(ROOT)) { res.writeHead(403); res.end('forbidden'); return; }

        fs.readFile(full, (err, data) => {
            if (err) {
                res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
                res.end('404 Not Found: ' + pathname);
                return;
            }
            const ext = path.extname(full).toLowerCase();
            const MIME = {
                '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
                '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
                '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
                '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp'
            };
            res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
            res.end(data);
        });
    } catch (e) {
        console.error('[server]', e);
        fail(res, 50000, '服务器异常：' + e.message, 500);
    }
});

ensureDataFile();
server.listen(PORT, '0.0.0.0', () => {
    const ips = [];
    Object.values(os.networkInterfaces()).forEach(list => (list || []).forEach(n => {
        if (n.family === 'IPv4' && !n.internal) ips.push(n.address);
    }));
    console.log('');
    console.log('  烟花集（多人后端）已启动');
    console.log('  本机:  http://127.0.0.1:' + PORT);
    ips.forEach(ip => console.log('  手机:  http://' + ip + ':' + PORT));
    console.log('  数据:  ' + DATA_FILE);
    console.log('');
});