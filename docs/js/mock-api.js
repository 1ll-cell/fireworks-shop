/* ============================================================================
   mock-api.js —— 纯静态版（GitHub Pages）的“假后端”
   把 fetch('api/...') 拦截下来，用 localStorage 模拟服务端，
   这样 index.html / admin.html 不用改一行代码就能跑。
   数据只存当前浏览器（换设备/清缓存会重置）。
   ============================================================================ */
(function () {
    'use strict';

    var DB_KEY = 'fw_static_db_v1';
    var PWD = '8888';
    var products = null;
    var ready = null;
    var db = null;

    function loadProducts() {
        if (!ready) {
            ready = fetch('data/products.json').then(function (r) { return r.json(); }).then(function (list) {
                products = list;
                initDb();
                return list;
            });
        }
        return ready;
    }

    function initDb() {
        try { db = JSON.parse(localStorage.getItem(DB_KEY)); } catch (e) { db = null; }
        if (!db) {
            db = { seq: 1000, stock: {}, orders: [], groups: [], boxes: [] };
            products.forEach(function (p) { db.stock[p.id] = p.stock; });
        }
        products.forEach(function (p) { if (db.stock[p.id] == null) db.stock[p.id] = p.stock; });
    }

    function save() {
        try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (e) { /* ignore */ }
    }

    function nowText() {
        var d = new Date(), p = function (n) { return n < 10 ? '0' + n : '' + n; };
        return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    }

    function nextNo(prefix) {
        db.seq = (db.seq || 1000) + 1;
        return prefix + db.seq;
    }

    function stockOf(id) { return db.stock[id] == null ? 0 : db.stock[id]; }
    function byId(id) { return products.filter(function (p) { return p.id === id; })[0]; }

    function catalog() {
        return products.map(function (p) {
            return { id: p.id, name: p.name, price: p.price, cost: p.cost, spec: p.spec,
                     size: p.size, type: p.type, img: p.img, hot: p.hot, stock: stockOf(p.id) };
        });
    }

    function salesSummary() {
        var sold = {};
        db.orders.forEach(function (o) {
            if (o.status === '已取消') return;
            o.items.forEach(function (it) { sold[it.id] = (sold[it.id] || 0) + it.qty; });
        });
        var rows = products.map(function (p) {
            var q = sold[p.id] || 0;
            var revenue = q * p.price, cost = q * p.cost;
            return { id: p.id, name: p.name, price: p.price, cost: p.cost, sold: q,
                     stock: stockOf(p.id), revenue: revenue, costAmount: cost, profit: revenue - cost };
        });
        var total = rows.reduce(function (a, r) {
            return { sold: a.sold + r.sold, revenue: a.revenue + r.revenue,
                     costAmount: a.costAmount + r.costAmount, profit: a.profit + r.profit };
        }, { sold: 0, revenue: 0, costAmount: 0, profit: 0 });
        return { rows: rows, total: total, orders: db.orders.length, groups: db.groups.length };
    }

    function drawBox(tier) {
        var target = Number(tier);
        if (target !== 50 && target !== 100) return { err: '档位不正确' };
        var withBig = target === 100;
        for (var attempt = 0; attempt < 240; attempt++) {
            var picked = {}, items = [], value = 0, guard = 0, hasBig = false;
            var pool = products.filter(function (p) {
                return stockOf(p.id) > 0 && (withBig || p.size !== '大型');
            });
            if (!pool.length) break;
            while (value < target && items.length < 5 && guard++ < 40) {
                var p = pool[Math.floor(Math.random() * pool.length)];
                if (!p || picked[p.id]) continue;
                picked[p.id] = 1;
                items.push(p);
                value += p.price;
                if (p.size === '大型') hasBig = true;
            }
            if (value >= target && items.length && (!withBig || hasBig)) {
                items.forEach(function (x) { db.stock[x.id] -= 1; });
                return { items: items, value: value };
            }
        }
        return { err: '这一档暂时没有可抽的库存了' };
    }

    /* ---------------- 路由 ---------------- */
    function handle(pathWithQuery, init) {
        var method = ((init && init.method) || 'GET').toUpperCase();
        var qs = pathWithQuery.indexOf('?') >= 0 ? pathWithQuery.slice(pathWithQuery.indexOf('?')) : '';
        var path = pathWithQuery.split('?')[0];
        var params = new URLSearchParams(qs);
        var body = {};
        if (init && init.body && typeof init.body === 'string') {
            try { body = JSON.parse(init.body); } catch (e) { body = {}; }
        }

        return loadProducts().then(function () {
            var m;

            if (path === 'api/catalog') {
                return ok({ products: catalog(), types: ['手持', '地面', '高空', '组合'], sizes: ['小型', '中型', '大型'] });
            }

            if (path === 'api/orders' && method === 'POST') {
                var name = (body.name || '').trim(), phone = (body.phone || '').trim(), addr = (body.addr || '').trim();
                if (!name) return fail('请填写收货人');
                if (!/^1[3-9]\d{9}$/.test(phone)) return fail('手机号格式不正确');
                if (addr.length < 4) return fail('请填写详细地址');
                var items = body.items || [];
                if (!items.length) return fail('订单为空');
                var lines = [];
                for (var i = 0; i < items.length; i++) {
                    var p = byId(items[i].id), qty = Math.max(1, parseInt(items[i].qty, 10) || 1);
                    if (!p) return fail('商品不存在');
                    if (stockOf(p.id) < qty) return fail(p.name + ' 库存不足');
                    lines.push({ id: p.id, name: p.name, price: p.price, qty: qty });
                }
                lines.forEach(function (l) { db.stock[l.id] -= l.qty; });
                var total = lines.reduce(function (s, l) { return s + l.price * l.qty; }, 0);
                var order = { no: nextNo('FY'), time: nowText(), items: lines, total: total,
                              name: name, phone: phone, addr: addr, note: (body.note || '').trim(),
                              status: '待发货' };
                db.orders.unshift(order);
                save();
                return ok(order);
            }

            if (path === 'api/orders' && method === 'GET') {
                return ok(db.orders.slice(0, 100));
            }

            m = path.match(/^api\/orders\/by-no\/([\w-]+)$/);
            if (m) {
                var o = db.orders.filter(function (x) { return x.no === m[1]; })[0];
                return o ? ok(o) : fail('订单不存在');
            }

            m = path.match(/^api\/orders\/([\w-]+)\/cancel$/);
            if (m && method === 'POST') {
                var o2 = db.orders.filter(function (x) { return x.no === m[1]; })[0];
                if (!o2) return fail('订单不存在');
                if (o2.status !== '待发货') return fail('当前状态不能取消');
                o2.items.forEach(function (it) { db.stock[it.id] = (db.stock[it.id] || 0) + it.qty; });
                o2.status = '已取消';
                save();
                return ok(o2);
            }

            m = path.match(/^api\/orders\/([\w-]+)\/done$/);
            if (m && method === 'POST') {
                var o3 = db.orders.filter(function (x) { return x.no === m[1]; })[0];
                if (!o3) return fail('订单不存在');
                o3.status = '已完成';
                save();
                return ok(o3);
            }

            if (path === 'api/box' && method === 'POST') {
                var r = drawBox(body.tier);
                if (r.err) return fail(r.err);
                var boxOrder = {
                    no: nextNo('BB'), time: nowText(),
                    items: r.items.map(function (p) { return { id: p.id, name: p.name + '（盲盒）', price: 0, qty: 1 }; }),
                    total: Number(body.tier), name: '盲盒玩家', phone: '—', addr: '盲盒 · 到店自取',
                    note: '盲盒 ¥' + body.tier + ' · 市场价 ' + r.value, status: '待发货',
                    boxTier: Number(body.tier), boxValue: r.value
                };
                db.orders.unshift(boxOrder);
                db.boxes.unshift({ tier: Number(body.tier), time: nowText(), value: r.value });
                save();
                return ok({ order: boxOrder, items: r.items.map(function (p) {
                    return { id: p.id, name: p.name, img: p.img, price: p.price };
                }), value: r.value });
            }

            if (path === 'api/groups' && method === 'GET') return ok(db.groups.slice(0, 50));

            if (path === 'api/groups' && method === 'POST') {
                var pg = byId(body.productId);
                var qty = Math.max(1, parseInt(body.qty, 10) || 1);
                if (!pg) return fail('商品不存在');
                if (stockOf(pg.id) < qty) return fail('库存不足');
                var g = { code: 'FY' + Math.floor(1000 + Math.random() * 9000), productId: pg.id, qty: qty,
                          owner: (body.owner || '团长').toString().slice(0, 12),
                          members: [(body.owner || '团长').toString().slice(0, 12)],
                          time: nowText(), status: 'open' };
                db.groups.unshift(g);
                save();
                return ok(g);
            }

            m = path.match(/^api\/groups\/([\w]+)\/join$/);
            if (m && method === 'POST') {
                var gj = db.groups.filter(function (x) { return x.code === m[1]; })[0];
                if (!gj) return fail('拼单不存在或已结束');
                var nm = (body.name || '好友').toString().slice(0, 12);
                if (gj.members.indexOf(nm) === -1) gj.members.push(nm);
                save();
                return ok(gj);
            }

            m = path.match(/^api\/groups\/([\w]+)\/order$/);
            if (m && method === 'POST') {
                var go = db.groups.filter(function (x) { return x.code === m[1]; })[0];
                if (!go) return fail('拼单不存在');
                if (go.members.length < 2) return fail('还没成团，不能下单');
                var gp = byId(go.productId);
                if (stockOf(gp.id) < go.qty) return fail('库存不足');
                db.stock[gp.id] -= go.qty;
                var price = Math.round(gp.price * 0.9 * 100) / 100;
                var goOrder = { no: nextNo('PT'), time: nowText(),
                    items: [{ id: gp.id, name: gp.name + '（拼单 9 折）', price: price, qty: go.qty }],
                    total: price * go.qty, name: go.owner, phone: '—', addr: '拼单 · 到店自取',
                    note: '拼单码 ' + go.code, status: '待发货' };
                db.orders.unshift(goOrder);
                go.status = 'done';
                save();
                return ok(goOrder);
            }

            /* ---- 后台 ---- */
            var pwd = params.get('pwd') || body.pwd;
            if (path.indexOf('api/admin/') === 0 && pwd !== PWD) return fail('密码不对', 403);

            if (path === 'api/admin/summary') return ok(salesSummary());
            if (path === 'api/admin/orders') return ok(db.orders.slice(0, 50));

            if (path === 'api/admin/stock' && method === 'POST') {
                var sp = byId(body.id);
                if (!sp) return fail('商品不存在');
                db.stock[sp.id] = Math.max(0, stockOf(sp.id) + (parseInt(body.delta, 10) || 0));
                save();
                return ok({ id: sp.id, stock: db.stock[sp.id] });
            }

            if (path === 'api/admin/reset' && method === 'POST') {
                db = { seq: 1000, stock: {}, orders: [], groups: [], boxes: [] };
                products.forEach(function (p) { db.stock[p.id] = p.stock; });
                save();
                return ok(null);
            }

            if (path === 'api/dev/pick') return ok(null);

            return fail('接口不存在: ' + path, 404);
        });
    }

    function ok(data) {
        return Promise.resolve(new Response(JSON.stringify({ code: 0, msg: 'success', data: data === undefined ? null : data }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }));
    }
    function fail(msg, status) {
        return Promise.resolve(new Response(JSON.stringify({ code: status || 400, msg: msg, data: null }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }));
    }

    var origFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
        var url = typeof input === 'string' ? input : (input && input.url) || '';
        var i = url.indexOf('api/');
        if (i === -1) return origFetch(input, init);
        return handle(url.slice(i), init);
    };
})();