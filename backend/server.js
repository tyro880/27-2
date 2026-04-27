const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = 8080;

app.use(cors());
app.use(bodyParser.json());

const shops = [
  {
    id: 1,
    name: '肯德基（万达广场店）',
    logo: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=KFC%20fried%20chicken%20restaurant%20logo%20icon&image_size=square',
    rating: 4.8,
    deliveryTime: '30-40分钟',
    deliveryFee: 5,
    minOrder: 20,
    tags: ['快餐', '汉堡', '炸鸡'],
    promotions: [
      { type: 'fullReduction', minAmount: 30, discount: 5, description: '满30减5' },
      { type: 'fullReduction', minAmount: 50, discount: 12, description: '满50减12' }
    ],
    dishes: [
      { id: 101, name: '香辣鸡腿堡', price: 18.8, image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=spicy%20chicken%20burger%20sandwich%20food%20photo&image_size=square', description: '香辣鸡腿肉配生菜沙拉酱', sales: 230 },
      { id: 102, name: '原味鸡套餐', price: 29.9, image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=original%20recipe%20fried%20chicken%20meal%20food%20photo&image_size=square', description: '三块原味鸡+中可乐', sales: 180 },
      { id: 103, name: '薯条（大）', price: 12.5, image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=french%20fries%20large%20portion%20food%20photo&image_size=square', description: '金黄酥脆大份薯条', sales: 320 },
      { id: 104, name: '上校鸡块', price: 15.8, image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=chicken%20nuggets%20food%20photo&image_size=square', description: '六块上校鸡块配番茄酱', sales: 280 },
      { id: 105, name: '葡式蛋挞', price: 8.5, image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=portuguese%20egg%20tart%20dessert%20food%20photo&image_size=square', description: '酥脆外皮香浓内馅', sales: 420 }
    ]
  },
  {
    id: 2,
    name: '麦当劳（大悦城店）',
    logo: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=McDonalds%20restaurant%20logo%20icon&image_size=square',
    rating: 4.7,
    deliveryTime: '25-35分钟',
    deliveryFee: 6,
    minOrder: 19,
    tags: ['快餐', '汉堡', '薯条'],
    promotions: [
      { type: 'fullReduction', minAmount: 25, discount: 4, description: '满25减4' },
      { type: 'fullReduction', minAmount: 40, discount: 8, description: '满40减8' }
    ],
    dishes: [
      { id: 201, name: '麦辣鸡腿堡', price: 19.9, image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=spicy%20chicken%20burger%20mcdonalds%20style%20food%20photo&image_size=square', description: '经典麦辣鸡腿汉堡', sales: 350 },
      { id: 202, name: '巨无霸', price: 24.8, image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=big%20mac%20burger%20food%20photo&image_size=square', description: '双层牛肉饼经典巨无霸', sales: 290 },
      { id: 203, name: '麦旋风', price: 12.9, image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=mcflurry%20ice%20cream%20dessert%20food%20photo&image_size=square', description: '奥利奥麦旋风', sales: 410 },
      { id: 204, name: '中薯条', price: 11.5, image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=medium%20french%20fries%20food%20photo&image_size=square', description: '金黄酥脆中份薯条', sales: 380 }
    ]
  },
  {
    id: 3,
    name: '真功夫（国贸店）',
    logo: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=chinese%20food%20restaurant%20logo%20icon&image_size=square',
    rating: 4.6,
    deliveryTime: '35-45分钟',
    deliveryFee: 4,
    minOrder: 25,
    tags: ['中式快餐', '米饭', '套餐'],
    promotions: [
      { type: 'fullReduction', minAmount: 35, discount: 6, description: '满35减6' },
      { type: 'fullReduction', minAmount: 60, discount: 15, description: '满60减15' }
    ],
    dishes: [
      { id: 301, name: '香滑蒸蛋', price: 6.5, image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=steamed%20egg%20custard%20chinese%20food%20photo&image_size=square', description: '嫩滑蒸水蛋', sales: 520 },
      { id: 302, name: '香菇滑鸡饭', price: 26.8, image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=steamed%20chicken%20with%20mushroom%20rice%20chinese%20food%20photo&image_size=square', description: '香菇滑鸡配米饭套餐', sales: 340 },
      { id: 303, name: '排骨蒸饭', price: 28.9, image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=steamed%20pork%20ribs%20rice%20chinese%20food%20photo&image_size=square', description: '清蒸排骨配米饭', sales: 280 },
      { id: 304, name: '例汤', price: 8.8, image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=chinese%20daily%20soup%20food%20photo&image_size=square', description: '今日例汤', sales: 450 }
    ]
  },
  {
    id: 4,
    name: '必胜客（恒隆店）',
    logo: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=pizza%20hut%20restaurant%20logo%20icon&image_size=square',
    rating: 4.5,
    deliveryTime: '40-50分钟',
    deliveryFee: 8,
    minOrder: 30,
    tags: ['披萨', '意面', '西餐'],
    promotions: [
      { type: 'fullReduction', minAmount: 50, discount: 10, description: '满50减10' },
      { type: 'fullReduction', minAmount: 100, discount: 25, description: '满100减25' }
    ],
    dishes: [
      { id: 401, name: '超级至尊披萨', price: 89.9, image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=supreme%20pizza%20with%20toppings%20food%20photo&image_size=square', description: '12寸超级至尊披萨', sales: 180 },
      { id: 402, name: '意式肉酱面', price: 36.8, image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=spaghetti%20bolognese%20italian%20food%20photo&image_size=square', description: '经典意大利肉酱面', sales: 260 },
      { id: 403, name: '鸡翅拼盘', price: 32.9, image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=chicken%20wings%20platter%20food%20photo&image_size=square', description: '六只烤鸡翅', sales: 210 },
      { id: 404, name: '提拉米苏', price: 22.8, image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=tiramisu%20dessert%20cake%20food%20photo&image_size=square', description: '经典意式提拉米苏', sales: 310 }
    ]
  }
];

let orders = [];
let orderIdCounter = 1000;

app.get('/api/shops', (req, res) => {
  res.json({
    code: 200,
    data: shops.map(shop => ({
      id: shop.id,
      name: shop.name,
      logo: shop.logo,
      rating: shop.rating,
      deliveryTime: shop.deliveryTime,
      deliveryFee: shop.deliveryFee,
      minOrder: shop.minOrder,
      tags: shop.tags
    }))
  });
});

app.get('/api/shops/:id', (req, res) => {
  const shopId = parseInt(req.params.id);
  const shop = shops.find(s => s.id === shopId);
  
  if (!shop) {
    return res.status(404).json({ code: 404, message: '店铺不存在' });
  }
  
  res.json({
    code: 200,
    data: shop
  });
});

app.post('/api/orders', (req, res) => {
  const { shopId, items, address, name, phone, totalPrice, deliveryFee, originalPrice, discountAmount, appliedPromotion } = req.body;
  
  if (!shopId || !items || items.length === 0 || !address || !name || !phone) {
    return res.status(400).json({ code: 400, message: '参数不完整' });
  }
  
  const shop = shops.find(s => s.id === shopId);
  if (!shop) {
    return res.status(404).json({ code: 404, message: '店铺不存在' });
  }
  
  const orderDeliveryFee = deliveryFee !== undefined ? deliveryFee : shop.deliveryFee;
  
  const order = {
    id: orderIdCounter++,
    shopId,
    shopName: shop.name,
    items,
    address,
    name,
    phone,
    totalPrice,
    deliveryFee: orderDeliveryFee,
    originalPrice: originalPrice || totalPrice,
    discountAmount: discountAmount || 0,
    appliedPromotion: appliedPromotion || null,
    status: 'pending',
    statusText: '等待商家接单',
    createdAt: new Date().toISOString()
  };
  
  orders.unshift(order);
  
  setTimeout(() => {
    order.status = 'accepted';
    order.statusText = '商家已接单，正在制作';
  }, 3000);
  
  setTimeout(() => {
    order.status = 'delivering';
    order.statusText = '骑手已取餐，正在配送';
  }, 8000);
  
  setTimeout(() => {
    order.status = 'completed';
    order.statusText = '订单已完成';
  }, 15000);
  
  res.json({
    code: 200,
    data: order
  });
});

app.get('/api/orders', (req, res) => {
  res.json({
    code: 200,
    data: orders
  });
});

app.get('/api/orders/:id', (req, res) => {
  const orderId = parseInt(req.params.id);
  const order = orders.find(o => o.id === orderId);
  
  if (!order) {
    return res.status(404).json({ code: 404, message: '订单不存在' });
  }
  
  res.json({
    code: 200,
    data: order
  });
});

app.listen(PORT, () => {
  console.log(`外卖点餐小程序后端服务器运行在 http://localhost:${PORT}`);
  console.log(`已加载 ${shops.length} 个商家数据`);
});
