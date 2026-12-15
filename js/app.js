/* ============================================================================
   app.js —— 烟花集 · 交互逻辑（多人后端版）
   数据：商品/库存/订单/拼单都在服务端；购物车仍存本机 localStorage
   ============================================================================ */
(function () {
    'use strict';

    var $ = function (s) { return document.querySelector(s); };
    var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

    var CART_KEY = 'fw_cart_v2';
    var UID_KEY = 'fw_uid_v1';

    var ui = { filter: '全部', view: 'home' };
    var products = [];
    var cart = loadCart();
    var uid = localStorage.getItem(UID_KEY);
    if (!uid) {
        uid = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
        localStorage.setItem(UID_KEY, uid);
    }

    /* ---------------- 工具 ---------------- */
    function money(n) { return '¥' + (Math.round(Number(n) * 100) / 100); }
    function byId(id) { return products.filter(function (p) { return p.id === id; })[0] || null; }
    function stockOf(p) { return p ? p.stock : 0; }

    var toastTimer = null;
    function toast(msg) {
        var t = $('#toast');
        t.textContent = msg;
        t.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2000);
    }

    function loadCart() {
        try { return JSON.parse(localStorage.getItem(CART_KEY)) || {}; } catch (e) { return {}; }
    }
    function saveCart() { localStorage.setItem(CART_KEY, JSON.stringify(cart)); }

    function api(pathname, options) {
        options = options || {};
        options.headers = Object.assign({
            'X-Client-Id': uid,
            'Content-Type': 'application/json'
        }, options.headers || {});
        if (options.body && typeof options.body !== 'string') options.body = JSON.stringify(options.body);
        return fetch(pathname, options).then(function (r) { return r.json(); });
    }

    function copyText(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            return navigator.clipboard.writeText(text).catch(function () { fallbackCopy(text); });
        }
        fallbackCopy(text);
        return Promise.resolve();
    }
    function fallbackCopy(text) {
        var ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch (e) { /* ignore */ }
        document.body.removeChild(ta);
    }

    /* ---------------- 视图 ---------------- */
    function showView(name) {
        ui.view = name;
        $$('.view').forEach(function (v) { v.classList.remove('active'); });
        var el = $('#view-' + name);
        if (el) el.classList.add('active');
        $$('.tab').forEach(function (t) { t.classList.toggle('on', t.getAttribute('data-view') === name); });
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (name === 'cart') renderCart();
        if (name === 'orders') renderOrders();
        if (name === 'group') renderGroups();
        if (name === 'box') renderBoxHistory();
    }

    /* ---------------- 商品 ---------------- */
    function renderChips() {
        var box = $('#chips');
        var sizes = ['全部', '小型', '中型', '大型'];
        box.innerHTML = sizes.map(function (s) {
            return '<button class="chip' + (ui.filter === s ? ' on' : '') + '" data-size="' + s + '">' +
                (s === '全部' ? '全部 ' + products.length + ' 款' : s) + '</button>';
        }).join('');
        box.querySelectorAll('.chip').forEach(function (b) {
            b.addEventListener('click', function () {
                ui.filter = b.getAttribute('data-size');
                renderChips(); renderProducts();
            });
        });
    }

    function renderProducts() {
        var list = products.filter(function (p) {
            return ui.filter === '全部' || p.size === ui.filter;
        });
        var grid = $('#productGrid');
        grid.innerHTML = list.map(function (p) {
            var sold = p.stock <= 0;
            return '' +
                '<article class="card' + (sold ? ' soldout' : '') + '" data-id="' + p.id + '">' +
                    '<div class="pic">' +
                        '<img src="' + p.img + '" alt="' + p.name + '" loading="lazy">' +
                        '<span class="size-tag">' + p.size + '</span>' +
                        (p.hot ? '<span class="hot">新年必买</span>' : '') +
                        '<div class="sold-mask"><span>售罄</span></div>' +
                    '</div>' +
                    '<div class="body">' +
                        '<div class="name serif">' + p.name + '</div>' +
                        '<div class="spec">' + p.spec +
                            (p.stock > 0 && p.stock <= 5 ? ' <span style="color:var(--gold)">仅剩 ' + p.stock + '</span>' : '') +
                        '</div>' +
                        '<div class="row">' +
                            '<div class="price"><small>¥</small>' + p.price + '</div>' +
                            '<button class="add" data-add="' + p.id + '">＋</button>' +
                        '</div>' +
                    '</div>' +
                '</article>';
        }).join('');

        grid.querySelectorAll('[data-add]').forEach(function (b) {
            b.addEventListener('click', function (e) {
                e.stopPropagation();
                addToCart(b.getAttribute('data-add'));
            });
        });
        grid.querySelectorAll('.card').forEach(function (c) {
            c.addEventListener('click', function () {
                var p = byId(c.getAttribute('data-id'));
                if (!p) return;
                if (p.stock <= 0) { toast('这款已经售罄啦'); return; }
                toast(p.name + ' · ' + p.spec + ' · ' + money(p.price));
            });
        });
        $('#countTip').textContent = list.length + ' 款在售';
    }

    /* ---------------- 购物车 ---------------- */
    function cartQty() {
        var n = 0;
        for (var k in cart) n += cart[k];
        return n;
    }
    function renderBadge() {
        var n = cartQty();
        var b = $('#cartBadge');
        b.textContent = n;
        b.style.display = n ? 'block' : 'none';
        $('#cartCount').textContent = n ? n + ' 件' : '空空的';
    }

    function addToCart(id) {
        var p = byId(id);
        if (!p || p.stock <= 0) { toast('已售罄'); return; }
        if ((cart[id] || 0) + 1 > p.stock) { toast('库存只剩 ' + p.stock + ' 件'); return; }
        cart[id] = (cart[id] || 0) + 1;
        saveCart(); renderBadge();
        toast('已加入购物车 · ' + p.name);
    }

    function renderCart() {
        renderBadge();
        var ids = Object.keys(cart).filter(function (k) { return cart[k] > 0 && byId(k); });
        var panel = $('#cartPanel');
        var foot = $('#cartFoot');
        if (!ids.length) {
            panel.innerHTML = '<div class="empty"><div class="ico">🛍</div>购物车还是空的<br>去首页挑几款新年烟花吧</div>';
            foot.style.display = 'none';
            return;
        }
        var total = 0;
        panel.innerHTML = ids.map(function (id) {
            var p = byId(id), q = cart[id];
            total += p.price * q;
            return '' +
                '<div class="cart-item">' +
                    '<img src="' + p.img + '" alt="">' +
                    '<div class="info">' +
                        '<div class="n serif">' + p.name + '</div>' +
                        '<div class="muted">' + p.spec + '</div>' +
                        '<div class="p">' + money(p.price) + '</div>' +
                        '<div class="stepper">' +
                            '<button data-dec="' + id + '">−</button>' +
                            '<span class="q">' + q + '</span>' +
                            '<button data-inc="' + id + '">＋</button>' +
                        '</div>' +
                    '</div>' +
                '</div>';
        }).join('');
        $('#cartTotal').textContent = money(total);
        foot.style.display = 'flex';

        panel.querySelectorAll('[data-inc]').forEach(function (b) {
            b.addEventListener('click', function () {
                var id = b.getAttribute('data-inc');
                var p = byId(id);
                if (cart[id] + 1 > p.stock) { toast('库存只剩 ' + p.stock + ' 件'); return; }
                cart[id]++; saveCart(); renderCart();
            });
        });
        panel.querySelectorAll('[data-dec]').forEach(function (b) {
            b.addEventListener('click', function () {
                var id = b.getAttribute('data-dec');
                cart[id]--;
                if (cart[id] <= 0) delete cart[id];
                saveCart(); renderCart();
            });
        });
    }

    /* ---------------- 结算 ---------------- */
    function openCheckout() {
        var ids = Object.keys(cart).filter(function (k) { return cart[k] > 0; });
        if (!ids.length) { toast('购物车是空的'); return; }
        var total = 0;
        ids.forEach(function (id) { total += byId(id).price * cart[id]; });
        $('#coTotal').textContent = money(total);
        $('#checkoutMask').classList.add('show');
    }

    function submitOrder() {
        var name = $('#coName').value.trim();
        var phone = $('#coPhone').value.trim();
        var addr = $('#coAddr').value.trim();
        var note = $('#coNote').value.trim();
        if (!name) { toast('请填写收货人'); return; }
        if (!/^1[3-9]\d{9}$/.test(phone)) { toast('手机号格式不正确'); return; }
        if (addr.length < 4) { toast('请填写详细地址'); return; }

        var items = Object.keys(cart).filter(function (k) { return cart[k] > 0; }).map(function (id) {
            return { id: id, qty: cart[id] };
        });
        var btn = $('#btnSubmitOrder');
        btn.disabled = true;

        api('api/orders', { method: 'POST', body: { name: name, phone: phone, addr: addr, note: note, items: items } })
            .then(function (json) {
                btn.disabled = false;
                if (json.code !== 0) { toast(json.msg); return; }
                cart = {}; saveCart();
                $('#checkoutMask').classList.remove('show');
                $('#coNote').value = '';
                toast('下单成功，请扫码付款');
                refreshCatalog();
                renderBadge();
                showView('orders');
            })
            .catch(function () { btn.disabled = false; toast('网络异常，请重试'); });
    }

    /* ---------------- 订单 ---------------- */
    function renderOrders() {
        api('api/orders?mine=1').then(function (json) {
            var list = (json.data || []);
            $('#orderSummary').textContent = list.length ? list.length + ' 笔' : '';
            var box = $('#orderList');
            if (!list.length) {
                box.innerHTML = '<div class="empty"><div class="ico">📦</div>还没有订单<br>去挑一款新年烟花吧</div>';
                return;
            }
            box.innerHTML = list.map(function (o) {
                var done = o.status !== '待发货';
                return '' +
                    '<div class="order">' +
                        '<div class="top-row">' +
                            '<span class="no">' + o.no + ' · ' + o.time + '</span>' +
                            '<span class="state' + (done ? ' done' : '') + '">' + o.status + '</span>' +
                        '</div>' +
                        '<div class="items">' + o.items.map(function (it) {
                            return '<div class="li"><span><b>' + it.name + '</b> × ' + it.qty + '</span><span>' + money(it.price * it.qty) + '</span></div>';
                        }).join('') + '</div>' +
                        '<div class="muted">' + o.name + ' · ' + o.phone + ' · ' + o.addr + '</div>' +
                        '<div class="foot">' +
                            '<span class="t">合计 ' + money(o.total) + '</span>' +
                            '<div class="acts">' +

                                (o.status === '待付款' || o.status === '待发货' ? '<button data-cancel="' + o.no + '">取消订单</button>' : '') +
                                (o.status === '待发货' ? '<button data-done="' + o.no + '">确认收货</button>' : '') +
                            '</div>' +
                        '</div>' +
                    '</div>';
            }).join('');

            box.querySelectorAll('[data-pay]').forEach(function (b) {
                b.addEventListener('click', function () {
                    var no = b.getAttribute('data-pay');
                    api('api/orders/by-no/' + encodeURIComponent(no)).then(function (j) {
                        if (j.code !== 0) { toast(j.msg); return; }
                        showView('orders');
                    });
                });
            });
            box.querySelectorAll('[data-cancel]').forEach(function (b) {
                b.addEventListener('click', function () {
                    api('api/orders/' + b.getAttribute('data-cancel') + '/cancel', { method: 'POST' })
                        .then(function (j) { toast(j.code === 0 ? '订单已取消，库存已退回' : j.msg); renderOrders(); refreshCatalog(); });
                });
            });
            box.querySelectorAll('[data-done]').forEach(function (b) {
                b.addEventListener('click', function () {
                    api('api/orders/' + b.getAttribute('data-done') + '/done', { method: 'POST' })
                        .then(function (j) { toast(j.code === 0 ? '已确认收货 🎆' : j.msg); renderOrders(); });
                });
            });
        });
    }

    /* ---------------- 盲盒 ---------------- */
    function openBox(tier) {
        api('api/box', { method: 'POST', body: { tier: Number(tier) } }).then(function (json) {
            if (json.code !== 0) { toast(json.msg); return; }
            var d = json.data;
            $('#boxImg').src = d.items[0].img;
            $('#boxName').textContent = d.items.map(function (i) { return i.name; }).join(' + ');
            $('#boxValue').textContent = '市场价 ' + money(d.value) + ' · 你只花了 ¥' + tier;
            $('#boxTip').textContent = '已放入订单 ' + d.order.no + '，可在「我的订单」查看';
            $('#boxMask').classList.add('show');
            $('#btnBoxAgain').setAttribute('data-order', d.order.no);
            refreshCatalog();
            renderBoxHistory();
        });
    }

    function renderBoxHistory() {
        api('api/orders?mine=1').then(function (json) {
            var boxes = (json.data || []).filter(function (o) { return o.boxTier; });
            var box = $('#boxHistory');
            if (!boxes.length) { box.innerHTML = '还没有开过盲盒，试试 ¥19 的手气？'; return; }
            box.innerHTML = boxes.slice(0, 6).map(function (b) {
                return '<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px dashed var(--line)">' +
                    '<span>' + b.items.map(function (i) { return i.name.replace('（盲盒）', ''); }).join('、') + '</span>' +
                    '<span>¥' + b.boxTier + ' · ' + b.time + '</span></div>';
            }).join('');
        });
    }

    /* ---------------- 拼单 ---------------- */
    function renderGroups() {
        api('api/groups').then(function (json) {
            var list = json.data || [];
            var box = $('#groupList');
            if (!list.length) {
                box.innerHTML = '<div class="empty"><div class="ico">👥</div>还没有进行中的拼单<br>发起一个，喊朋友一起拼</div>';
                return;
            }
            box.innerHTML = list.map(function (g) {
                var p = byId(g.productId);
                if (!p) return '';
                var full = g.members.length >= 2;
                var avatars = '';
                for (var k = 0; k < Math.max(2, g.members.length); k++) {
                    avatars += g.members[k]
                        ? '<span class="m">' + g.members[k].slice(0, 1) + '</span>'
                        : '<span class="m empty">＋</span>';
                }
                var pct = Math.min(100, Math.round(g.members.length / 2 * 100));
                return '' +
                    '<div class="group-card">' +
                        '<div class="hd">' +
                            '<div><b class="serif">' + p.name + '</b> <span class="muted">× ' + g.qty + '</span></div>' +
                            '<span class="code">' + g.code + '</span>' +
                        '</div>' +
                        '<div class="progress"><i style="width:' + pct + '%"></i></div>' +
                        '<div style="display:flex;justify-content:space-between;align-items:center">' +
                            '<div class="members">' + avatars + '</div>' +
                            '<span class="muted">' + (full ? '已成团 · 9 折' : '还差 ' + (2 - g.members.length) + ' 人成团') + '</span>' +
                        '</div>' +
                        '<div style="display:flex;gap:8px;margin-top:12px">' +
                            '<button class="btn ghost" style="flex:1;height:36px" data-share="' + g.code + '">分享给好友</button>' +
                            (full ? '<button class="btn" style="flex:1;height:36px" data-gorder="' + g.code + '">9 折下单</button>' : '') +
                        '</div>' +
                    '</div>';
            }).join('');

            box.querySelectorAll('[data-share]').forEach(function (b) {
                b.addEventListener('click', function () {
                    var url = location.origin + location.pathname + '?join=' + b.getAttribute('data-share');
                    copyText(url).then(function () { toast('拼单链接已复制，发给朋友吧'); });
                });
            });
            box.querySelectorAll('[data-gorder]').forEach(function (b) {
                b.addEventListener('click', function () {
                    api('api/groups/' + b.getAttribute('data-gorder') + '/order', { method: 'POST' })
                        .then(function (j) {
                            if (j.code !== 0) { toast(j.msg); return; }
                            toast('拼单下单成功，请扫码付款');
                            refreshCatalog(); renderGroups();
                            showView('orders');
                        });
                });
            });
        });
    }

    function openGroupModal() {
        var sel = $('#gProduct');
        sel.innerHTML = products.filter(function (p) { return p.stock > 0; }).map(function (p) {
            return '<option value="' + p.id + '">' + p.name + ' · ' + money(p.price) + ' · ' + p.size + '</option>';
        }).join('');
        $('#gQty').value = 2;
        $('#gName').value = '';
        $('#groupMask').classList.add('show');
    }

    function submitGroup() {
        var pid = $('#gProduct').value;
        var qty = parseInt($('#gQty').value, 10) || 1;
        var name = $('#gName').value.trim() || '团长';
        api('api/groups', { method: 'POST', body: { productId: pid, qty: qty, owner: name } }).then(function (json) {
            if (json.code !== 0) { toast(json.msg); return; }
            $('#groupMask').classList.remove('show');
            renderGroups();
            var url = location.origin + location.pathname + '?join=' + json.data.code;
            copyText(url).then(function () { toast('拼单码 ' + json.data.code + ' · 链接已复制'); });
        });
    }

    function handleJoinLink() {
        var code = new URLSearchParams(location.search).get('join');
        if (!code) return;
        api('api/groups').then(function (json) {
            var g = (json.data || []).filter(function (x) { return x.code === code; })[0];
            if (!g) { toast('拼单不存在或已结束'); return; }
            var p = byId(g.productId);
            $('#joinInfo').innerHTML = '<b>' + g.owner + '</b> 邀请你拼 <b>' + (p ? p.name : g.productId) + '</b> × ' + g.qty +
                '<br><span style="font-size:12px">2 人成团，成团后 9 折 · 拼单码 ' + g.code + '</span>';
            $('#joinMask').classList.add('show');
            $('#btnJoinGroup').onclick = function () {
                var name = $('#joinName').value.trim() || '好友';
                api('api/groups/' + g.code + '/join', { method: 'POST', body: { name: name } }).then(function (j) {
                    if (j.code !== 0) { toast(j.msg); return; }
                    $('#joinMask').classList.remove('show');
                    toast('已加入拼单，去「拼单」页看进度');
                    showView('group');
                });
            };
        });
    }

    /* ---------------- 烟花动画 ---------------- */
    function fireworks() {
        var cv = $('#fireCanvas');
        if (!cv) return;
        var ctx = cv.getContext('2d');
        var w, h, parts = [];
        function resize() {
            var r = cv.parentElement.getBoundingClientRect();
            w = cv.width = r.width * devicePixelRatio;
            h = cv.height = r.height * devicePixelRatio;
            cv.style.width = r.width + 'px';
            cv.style.height = r.height + 'px';
        }
        resize();
        window.addEventListener('resize', resize);

        function burst() {
            var x = (0.18 + Math.random() * 0.64) * w;
            var y = (0.12 + Math.random() * 0.38) * h;
            var hue = Math.random() < 0.55 ? 42 : (Math.random() < 0.5 ? 8 : 200);
            var n = 34 + Math.floor(Math.random() * 18);
            for (var i = 0; i < n; i++) {
                var a = (Math.PI * 2 * i) / n + Math.random() * 0.12;
                var sp = (1.2 + Math.random() * 2.4) * devicePixelRatio;
                parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, hue: hue + Math.random() * 18 });
            }
        }
        var last = 0;
        function loop(t) {
            requestAnimationFrame(loop);
            if (t - last > 1100) { last = t; burst(); }
            ctx.globalCompositeOperation = 'destination-out';
            ctx.fillStyle = 'rgba(0,0,0,0.14)';
            ctx.fillRect(0, 0, w, h);
            ctx.globalCompositeOperation = 'lighter';
            for (var i = parts.length - 1; i >= 0; i--) {
                var p = parts[i];
                p.x += p.vx; p.y += p.vy;
                p.vy += 0.028 * devicePixelRatio;
                p.vx *= 0.992; p.vy *= 0.992;
                p.life -= 0.012;
                if (p.life <= 0) { parts.splice(i, 1); continue; }
                ctx.beginPath();
                ctx.fillStyle = 'hsla(' + p.hue + ',95%,' + (55 + p.life * 20) + '%,' + p.life + ')';
                ctx.arc(p.x, p.y, 1.6 * devicePixelRatio * p.life, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        requestAnimationFrame(loop);
    }

    /* ---------------- 事件 ---------------- */
    function bind() {
        $$('.tab').forEach(function (t) {
            t.addEventListener('click', function () { showView(t.getAttribute('data-view')); });
        });
        $$('[data-jump]').forEach(function (el) {
            el.addEventListener('click', function () {
                var v = el.getAttribute('data-jump');
                if (v === 'home-list') {
                    $('#productGrid').scrollIntoView({ behavior: 'smooth', block: 'start' });
                    return;
                }
                showView(v);
            });
        });
        $('#btnTopCart').addEventListener('click', function () { showView('cart'); });
        $('#btnCheckout').addEventListener('click', openCheckout);
        $('#btnSubmitOrder').addEventListener('click', submitOrder);

        $$('[data-tier]').forEach(function (b) {
            b.addEventListener('click', function () { openBox(b.getAttribute('data-tier')); });
        });
        $('#btnBoxAgain').addEventListener('click', function () {
            $('#boxMask').classList.remove('show');   // 再开一个：留在盲盒页
        });

        $('#btnCreateGroup').addEventListener('click', openGroupModal);
        $('#btnSubmitGroup').addEventListener('click', submitGroup);

        $$('[data-close]').forEach(function (b) {
            b.addEventListener('click', function () {
                var id = b.getAttribute('data-close');
                $('#' + id).classList.remove('show');
            });
        });
        $$('.mask').forEach(function (m) {
            m.addEventListener('click', function (e) { if (e.target === m) m.classList.remove('show'); });
        });

    }

    /* ---------------- 启动 ---------------- */
    function refreshCatalog() {
        return api('api/catalog').then(function (json) {
            if (json.code !== 0) return;
            products = json.data.products;
            renderProducts();
            renderChips();
            renderBadge();
            if (ui.view === 'cart') renderCart();
        });
    }

    function init() {
        bind();
        refreshCatalog().then(function () {
            renderCart();
            renderOrders();
            renderGroups();
            renderBoxHistory();
            handleJoinLink();
        });
        fireworks();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();