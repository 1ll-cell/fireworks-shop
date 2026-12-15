/* ============================================================================
   data.js —— 商品数据（来自《烟花.docx》：名字、售价、成本、规格）
   ----------------------------------------------------------------------------
   售价（成本）：
   中洲三分钟 35(25) 网红扇 25(15) 大力金刚 30(20) 情有独钟 30(15)
   星光魔法(两根) 10(5) 狗尾巴草 10(5) 小熊转转 25(15) 快乐360(两个) 20(10)
   心动丘比特(两个) 8(5) 牛气冲天 25(15) 水母(三个) 15(8) 步惊云(六个) 8(5)
   星星之火 30(20) 爆暴战队(八个) 15(10) 大舞龙棒 15(10) 笑脸 25(15)
   孔雀开屏 35(20) 多福 15(8) 时尚之星(两个) 15(8) 快乐仙女棒(五根) 18(10)
   加特林 50(35) 手持瀑布 10(5)
   ============================================================================ */

const PRODUCTS = [
    { id: 'p01', name: '中洲三分钟', price: 35, cost: 25, spec: '单支 · 约 3 分钟', size: '大型', type: '高空', img: 'img/p01.jpg', hot: true,  stock: 18 },
    { id: 'p02', name: '网红扇',     price: 25, cost: 15, spec: '单把 · 扇形喷花', size: '中型', type: '地面', img: 'img/p02.jpg', hot: true,  stock: 24 },
    { id: 'p03', name: '大力金刚',   price: 30, cost: 20, spec: '单支 · 手持喷花', size: '中型', type: '地面', img: 'img/p03.jpg', hot: false, stock: 20 },
    { id: 'p04', name: '情有独钟',   price: 30, cost: 15, spec: '单支 · 心形喷花', size: '中型', type: '地面', img: 'img/p04.jpg', hot: false, stock: 0  },
    { id: 'p05', name: '星光魔法',   price: 10, cost: 5,  spec: '两根装 · 手持', size: '小型', type: '手持', img: 'img/p05.jpg', hot: false, stock: 60 },
    { id: 'p06', name: '狗尾巴草',   price: 10, cost: 5,  spec: '单支 · 手持', size: '小型', type: '手持', img: 'img/p06.jpg', hot: false, stock: 50 },
    { id: 'p07', name: '小熊转转',   price: 25, cost: 15, spec: '单支 · 旋转升空', size: '中型', type: '地面', img: 'img/p07.jpg', hot: false, stock: 16 },
    { id: 'p08', name: '快乐360',    price: 20, cost: 10, spec: '两个装 · 旋转喷花', size: '小型', type: '地面', img: 'img/p08.jpg', hot: false, stock: 28 },
    { id: 'p09', name: '心动丘比特', price: 8,  cost: 5,  spec: '两个装 · 手持', size: '小型', type: '手持', img: 'img/p09.jpg', hot: false, stock: 70 },
    { id: 'p10', name: '牛气冲天',   price: 25, cost: 15, spec: '单支 · 冲天喷花', size: '中型', type: '地面', img: 'img/p10.jpg', hot: false, stock: 22 },
    { id: 'p11', name: '水母',       price: 15, cost: 8,  spec: '三个装 · 低空', size: '小型', type: '手持', img: 'img/p11.jpg', hot: false, stock: 40 },
    { id: 'p12', name: '步惊云',     price: 8,  cost: 5,  spec: '六个装 · 地面旋转', size: '小型', type: '手持', img: 'img/p12.jpg', hot: false, stock: 55 },
    { id: 'p13', name: '星星之火',   price: 30, cost: 20, spec: '单支 · 星形喷花', size: '大型', type: '高空', img: 'img/p13.jpg', hot: true,  stock: 12 },
    { id: 'p14', name: '爆暴战队',   price: 15, cost: 10, spec: '八个装 · 组合', size: '小型', type: '组合', img: 'img/p14.jpg', hot: false, stock: 30 },
    { id: 'p15', name: '大舞龙棒',   price: 15, cost: 10, spec: '单支 · 长杆喷花', size: '小型', type: '手持', img: 'img/p15.jpg', hot: false, stock: 26 },
    { id: 'p16', name: '笑脸',       price: 25, cost: 15, spec: '单支 · 笑脸造型', size: '中型', type: '地面', img: 'img/p16.jpg', hot: false, stock: 0  },
    { id: 'p17', name: '孔雀开屏',   price: 35, cost: 20, spec: '单支 · 开屏喷花', size: '大型', type: '高空', img: 'img/p17.jpg', hot: true,  stock: 14 },
    { id: 'p18', name: '多福',       price: 15, cost: 8,  spec: '单支 · 福字喷花', size: '小型', type: '手持', img: 'img/p18.jpg', hot: false, stock: 36 },
    { id: 'p19', name: '时尚之星',   price: 15, cost: 8,  spec: '两个装 · 手持', size: '小型', type: '手持', img: 'img/p19.jpg', hot: false, stock: 32 },
    { id: 'p20', name: '快乐仙女棒', price: 18, cost: 10, spec: '五根装 · 手持', size: '小型', type: '手持', img: 'img/p20.jpg', hot: true,  stock: 44 },
    { id: 'p21', name: '加特林',     price: 50, cost: 35, spec: '单支 · 连发', size: '大型', type: '组合', img: 'img/p21.jpg', hot: true,  stock: 4  },
    { id: 'p22', name: '手持瀑布',   price: 10, cost: 5,  spec: '单支 · 瀑布喷花', size: '小型', type: '手持', img: 'img/p22.jpg', hot: false, stock: 48 }
];

const SIZES = ['全部', '小型', '中型', '大型'];
const TYPES = ['全部', '手持', '地面', '高空', '组合'];
const STORE_KEY = 'fireworks_shop_v1';

/* ---------- 本地存储 ---------- */
function loadStore() {
    try {
        const raw = localStorage.getItem(STORE_KEY);
        if (raw) return JSON.parse(raw);
    } catch (e) { /* ignore */ }
    return null;
}

function saveStore(s) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { /* ignore */ }
}

function defaultStore() {
    const stock = {};
    PRODUCTS.forEach(p => { stock[p.id] = p.stock; });
    return {
        stock: stock,          // 各商品剩余库存
        cart: {},              // { p01: 2 }
        orders: [],            // 订单
        groups: [],            // 拼单
        boxes: [],             // 盲盒记录
        user: { name: '新年快乐' },
        seq: 1000
    };
}

/* 初次访问写入默认数据 */
if (!loadStore()) saveStore(defaultStore());