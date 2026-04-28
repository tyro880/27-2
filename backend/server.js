const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const http = require('http');
const WebSocket = require('ws');

const app = express();
const PORT = 8081;
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const rooms = new Map();
const ROOM_TIMEOUT = 15 * 60 * 1000;

const ORDER_STATES = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
  DELIVERING: 'delivering',
  COMPLETED: 'completed'
};

const ORDER_STATE_TEXTS = {
  pending: '等待商家接单',
  accepted: '商家已接单，正在制作',
  rejected: '商家已拒绝接单',
  delivering: '骑手已取餐，正在配送',
  completed: '订单已完成'
};

const VALID_STATE_TRANSITIONS = {
  [ORDER_STATES.PENDING]: [ORDER_STATES.ACCEPTED, ORDER_STATES.REJECTED],
  [ORDER_STATES.ACCEPTED]: [ORDER_STATES.DELIVERING],
  [ORDER_STATES.DELIVERING]: [ORDER_STATES.COMPLETED],
  [ORDER_STATES.REJECTED]: [],
  [ORDER_STATES.COMPLETED]: []
};

const validateStateTransition = (currentState, newState) => {
  const validTransitions = VALID_STATE_TRANSITIONS[currentState] || [];
  return validTransitions.includes(newState);
};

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
let reviews = [];
let reviewIdCounter = 1000;
let addresses = [];
let addressIdCounter = 1000;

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
  const { shopId, items, address, name, phone, totalPrice, deliveryFee, originalPrice, discountAmount, appliedPromotion, isGroupOrder, roomId, groupParticipants, perPersonPrice } = req.body;
  
  console.log('创建订单请求:', { isGroupOrder, roomId, groupParticipants, perPersonPrice, totalPrice });
  
  if (!shopId || !items || items.length === 0 || !address || !name || !phone) {
    return res.status(400).json({ code: 400, message: '参数不完整' });
  }
  
  const shop = shops.find(s => s.id === shopId);
  if (!shop) {
    return res.status(404).json({ code: 404, message: '店铺不存在' });
  }
  
  const orderDeliveryFee = deliveryFee !== undefined ? deliveryFee : shop.deliveryFee;
  
  let processedParticipants = [];
  let processedPerPersonPrice = perPersonPrice || 0;
  
  if (isGroupOrder && groupParticipants && groupParticipants.length > 0) {
    const userCount = groupParticipants.length;
    if (processedPerPersonPrice <= 0 && userCount > 0) {
      processedPerPersonPrice = totalPrice / userCount;
    }
    
    processedParticipants = groupParticipants.map(p => ({
      id: p.id,
      name: p.name,
      isCreator: p.isCreator || false,
      amount: p.amount || processedPerPersonPrice
    }));
    
    console.log('处理后的参与人:', processedParticipants);
  }
  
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
    status: ORDER_STATES.PENDING,
    statusText: ORDER_STATE_TEXTS[ORDER_STATES.PENDING],
    createdAt: new Date().toISOString(),
    isGroupOrder: isGroupOrder || false,
    roomId: roomId || null,
    groupParticipants: processedParticipants,
    perPersonPrice: processedPerPersonPrice,
    isReviewed: false
  };
  
  orders.unshift(order);
  
  res.json({
    code: 200,
    data: order
  });
});

const broadcastOrderUpdate = (order) => {
  const message = {
    type: 'orderStatusUpdated',
    orderId: order.id,
    status: order.status,
    statusText: order.statusText,
    order: order
  };
  
  wss.clients.forEach((ws) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  });
};

const updateOrderStatus = (orderId, newState) => {
  const order = orders.find(o => o.id === orderId);
  if (!order) {
    return { success: false, message: '订单不存在' };
  }
  
  if (!validateStateTransition(order.status, newState)) {
    return { 
      success: false, 
      message: `无效的状态转换: ${order.status} -> ${newState}` 
    };
  }
  
  order.status = newState;
  order.statusText = ORDER_STATE_TEXTS[newState];
  order.updatedAt = new Date().toISOString();
  
  broadcastOrderUpdate(order);
  
  return { success: true, order };
};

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

app.get('/api/merchant/orders', (req, res) => {
  const pendingOrders = orders.filter(order => order.status === ORDER_STATES.PENDING);
  
  res.json({
    code: 200,
    data: pendingOrders
  });
});

app.post('/api/merchant/orders/:id/accept', (req, res) => {
  const orderId = parseInt(req.params.id);
  const result = updateOrderStatus(orderId, ORDER_STATES.ACCEPTED);
  
  if (!result.success) {
    return res.status(400).json({ code: 400, message: result.message });
  }
  
  res.json({
    code: 200,
    data: result.order
  });
});

app.post('/api/merchant/orders/:id/reject', (req, res) => {
  const orderId = parseInt(req.params.id);
  const result = updateOrderStatus(orderId, ORDER_STATES.REJECTED);
  
  if (!result.success) {
    return res.status(400).json({ code: 400, message: result.message });
  }
  
  res.json({
    code: 200,
    data: result.order
  });
});

app.get('/api/rider/orders', (req, res) => {
  const readyOrders = orders.filter(order => 
    order.status === ORDER_STATES.ACCEPTED || order.status === ORDER_STATES.DELIVERING
  );
  
  res.json({
    code: 200,
    data: readyOrders
  });
});

app.post('/api/rider/orders/:id/pickup', (req, res) => {
  const orderId = parseInt(req.params.id);
  const result = updateOrderStatus(orderId, ORDER_STATES.DELIVERING);
  
  if (!result.success) {
    return res.status(400).json({ code: 400, message: result.message });
  }
  
  res.json({
    code: 200,
    data: result.order
  });
});

app.post('/api/rider/orders/:id/deliver', (req, res) => {
  const orderId = parseInt(req.params.id);
  const result = updateOrderStatus(orderId, ORDER_STATES.COMPLETED);
  
  if (!result.success) {
    return res.status(400).json({ code: 400, message: result.message });
  }
  
  res.json({
    code: 200,
    data: result.order
  });
});

app.post('/api/orders/:id/review', (req, res) => {
  const orderId = parseInt(req.params.id);
  const { rating, content } = req.body;
  
  const order = orders.find(o => o.id === orderId);
  
  if (!order) {
    return res.status(404).json({ code: 404, message: '订单不存在' });
  }
  
  if (order.status !== ORDER_STATES.COMPLETED) {
    return res.status(400).json({ code: 400, message: '只有已完成的订单才能评价' });
  }
  
  if (order.isReviewed) {
    return res.status(400).json({ code: 400, message: '该订单已评价' });
  }
  
  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ code: 400, message: '评分必须在1-5星之间' });
  }
  
  const review = {
    id: reviewIdCounter++,
    orderId: order.id,
    shopId: order.shopId,
    shopName: order.shopName,
    rating,
    content: content || '',
    createdAt: new Date().toISOString()
  };
  
  reviews.unshift(review);
  
  order.isReviewed = true;
  order.reviewId = review.id;
  
  res.json({
    code: 200,
    data: review
  });
});

app.get('/api/merchant/reviews', (req, res) => {
  const { shopId } = req.query;
  
  if (!shopId) {
    return res.status(400).json({ code: 400, message: '缺少商家ID' });
  }
  
  const shopReviews = reviews.filter(review => review.shopId === parseInt(shopId));
  
  res.json({
    code: 200,
    data: shopReviews
  });
});

app.get('/api/orders/:id/review-status', (req, res) => {
  const orderId = parseInt(req.params.id);
  const order = orders.find(o => o.id === orderId);
  
  if (!order) {
    return res.status(404).json({ code: 404, message: '订单不存在' });
  }
  
  const canReview = order.status === ORDER_STATES.COMPLETED && !order.isReviewed;
  
  res.json({
    code: 200,
    data: {
      canReview,
      isReviewed: order.isReviewed,
      reviewId: order.reviewId || null
    }
  });
});

const generateRoomId = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const broadcastToRoom = (roomId, message, excludeWs = null) => {
  const room = rooms.get(roomId);
  if (!room) return;
  
  room.clients.forEach((ws) => {
    if (ws !== excludeWs && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  });
};

const updateRoomActivity = (roomId) => {
  const room = rooms.get(roomId);
  if (!room) return;
  
  room.lastActivity = Date.now();
  
  if (room.timeout) {
    clearTimeout(room.timeout);
  }
  
  room.timeout = setTimeout(() => {
    console.log(`房间 ${roomId} 15分钟无操作，自动解散`);
    broadcastToRoom(roomId, {
      type: 'roomDisbanded',
      message: '房间15分钟无操作，已自动解散'
    });
    
    room.clients.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    });
    
    rooms.delete(roomId);
  }, ROOM_TIMEOUT);
};

wss.on('connection', (ws) => {
  console.log('新的 WebSocket 连接');
  let currentRoomId = null;
  let userId = null;
  let userName = null;

  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data);
      console.log('收到消息:', message.type);
      
      switch (message.type) {
        case 'createRoom': {
          const { shopId, userId: creatorId, userName: creatorName } = message;
          
          if (!shopId || !creatorId) {
            ws.send(JSON.stringify({ type: 'error', message: '参数不完整' }));
            return;
          }
          
          let roomId = generateRoomId();
          while (rooms.has(roomId)) {
            roomId = generateRoomId();
          }
          
          const room = {
            id: roomId,
            shopId,
            creatorId,
            clients: new Set(),
            users: new Map(),
            cartItems: [],
            lastActivity: Date.now(),
            timeout: null
          };
          
          room.clients.add(ws);
          room.users.set(creatorId, { id: creatorId, name: creatorName || '用户' + creatorId.slice(-4), isCreator: true });
          
          rooms.set(roomId, room);
          updateRoomActivity(roomId);
          
          currentRoomId = roomId;
          userId = creatorId;
          userName = creatorName || '用户' + creatorId.slice(-4);
          
          ws.send(JSON.stringify({
            type: 'roomCreated',
            roomId,
            users: Array.from(room.users.values()),
            cartItems: room.cartItems
          }));
          
          console.log(`房间 ${roomId} 已创建，商家ID: ${shopId}`);
          break;
        }
        
        case 'joinRoom': {
          const { roomId: joinRoomId, userId: joinerId, userName: joinerName } = message;
          
          if (!joinRoomId || !joinerId) {
            ws.send(JSON.stringify({ type: 'error', message: '参数不完整' }));
            return;
          }
          
          const room = rooms.get(joinRoomId);
          if (!room) {
            ws.send(JSON.stringify({ type: 'error', message: '房间不存在' }));
            return;
          }
          
          room.clients.add(ws);
          const isCreator = room.creatorId === joinerId;
          room.users.set(joinerId, { id: joinerId, name: joinerName || '用户' + joinerId.slice(-4), isCreator });
          
          currentRoomId = joinRoomId;
          userId = joinerId;
          userName = joinerName || '用户' + joinerId.slice(-4);
          
          updateRoomActivity(joinRoomId);
          
          ws.send(JSON.stringify({
            type: 'roomJoined',
            roomId: joinRoomId,
            shopId: room.shopId,
            users: Array.from(room.users.values()),
            cartItems: room.cartItems,
            isCreator
          }));
          
          broadcastToRoom(joinRoomId, {
            type: 'userJoined',
            user: { id: joinerId, name: userName, isCreator }
          }, ws);
          
          console.log(`用户 ${joinerId} 加入房间 ${joinRoomId}`);
          break;
        }
        
        case 'updateCart': {
          if (!currentRoomId) {
            ws.send(JSON.stringify({ type: 'error', message: '未加入任何房间' }));
            return;
          }
          
          const room = rooms.get(currentRoomId);
          if (!room) {
            ws.send(JSON.stringify({ type: 'error', message: '房间不存在' }));
            return;
          }
          
          room.cartItems = message.cartItems || [];
          updateRoomActivity(currentRoomId);
          
          broadcastToRoom(currentRoomId, {
            type: 'cartUpdated',
            cartItems: room.cartItems,
            updatedBy: { id: userId, name: userName }
          }, ws);
          
          ws.send(JSON.stringify({
            type: 'cartUpdateConfirmed',
            cartItems: room.cartItems
          }));
          
          console.log(`房间 ${currentRoomId} 购物车已更新`);
          break;
        }
        
        case 'leaveRoom': {
          if (currentRoomId) {
            const room = rooms.get(currentRoomId);
            if (room) {
              room.clients.delete(ws);
              room.users.delete(userId);
              
              broadcastToRoom(currentRoomId, {
                type: 'userLeft',
                user: { id: userId, name: userName }
              });
              
              console.log(`用户 ${userId} 离开房间 ${currentRoomId}`);
              
              if (room.clients.size === 0) {
                if (room.timeout) {
                  clearTimeout(room.timeout);
                }
                rooms.delete(currentRoomId);
                console.log(`房间 ${currentRoomId} 已解散`);
              } else {
                updateRoomActivity(currentRoomId);
              }
            }
          }
          
          currentRoomId = null;
          userId = null;
          userName = null;
          break;
        }
        
        case 'startCheckout': {
          if (!currentRoomId) {
            ws.send(JSON.stringify({ type: 'error', message: '未加入任何房间' }));
            return;
          }
          
          const room = rooms.get(currentRoomId);
          if (!room) {
            ws.send(JSON.stringify({ type: 'error', message: '房间不存在' }));
            return;
          }
          
          if (room.creatorId !== userId) {
            ws.send(JSON.stringify({ type: 'error', message: '只有发起人才能发起结算' }));
            return;
          }
          
          updateRoomActivity(currentRoomId);
          
          const userCount = room.users.size;
          const subtotal = room.cartItems.reduce((sum, item) => sum + item.dish.price * item.count, 0);
          const shop = shops.find(s => s.id === room.shopId);
          const deliveryFee = shop ? shop.deliveryFee : 0;
          const total = subtotal + deliveryFee;
          const perPerson = total / userCount;
          
          const participants = Array.from(room.users.values()).map(user => ({
            id: user.id,
            name: user.name,
            isCreator: user.isCreator,
            amount: perPerson
          }));
          
          broadcastToRoom(currentRoomId, {
            type: 'checkoutReady',
            cartItems: room.cartItems,
            userCount,
            users: participants,
            subtotal,
            deliveryFee,
            total,
            perPerson,
            shopId: room.shopId,
            shopName: shop ? shop.name : '',
            roomId: currentRoomId
          });
          
          console.log(`房间 ${currentRoomId} 开始结算，人均: ${perPerson}`);
          break;
        }
      }
    } catch (error) {
      console.error('WebSocket 消息处理错误:', error);
      ws.send(JSON.stringify({ type: 'error', message: '消息处理失败' }));
    }
  });

  ws.on('close', () => {
    console.log('WebSocket 连接关闭');
    if (currentRoomId) {
      const room = rooms.get(currentRoomId);
      if (room) {
        room.clients.delete(ws);
        room.users.delete(userId);
        
        broadcastToRoom(currentRoomId, {
          type: 'userLeft',
          user: { id: userId, name: userName }
        });
        
        console.log(`用户 ${userId} 断开连接，离开房间 ${currentRoomId}`);
        
        if (room.clients.size === 0) {
          if (room.timeout) {
            clearTimeout(room.timeout);
          }
          rooms.delete(currentRoomId);
          console.log(`房间 ${currentRoomId} 已解散`);
        } else {
          updateRoomActivity(currentRoomId);
        }
      }
    }
  });

  ws.on('error', (error) => {
    console.error('WebSocket 错误:', error);
  });
});

app.get('/api/addresses', (req, res) => {
  res.json({
    code: 200,
    data: addresses
  });
});

app.get('/api/addresses/:id', (req, res) => {
  const addressId = parseInt(req.params.id);
  const address = addresses.find(a => a.id === addressId);
  
  if (!address) {
    return res.status(404).json({ code: 404, message: '地址不存在' });
  }
  
  res.json({
    code: 200,
    data: address
  });
});

app.get('/api/addresses/default', (req, res) => {
  const defaultAddress = addresses.find(a => a.isDefault === true);
  
  res.json({
    code: 200,
    data: defaultAddress || null
  });
});

app.post('/api/addresses', (req, res) => {
  const { name, phone, address, isDefault } = req.body;
  
  if (!name || !phone || !address) {
    return res.status(400).json({ code: 400, message: '参数不完整' });
  }
  
  let shouldBeDefault = isDefault;
  
  if (shouldBeDefault) {
    addresses.forEach(a => {
      a.isDefault = false;
    });
  }
  
  if (addresses.length === 0) {
    shouldBeDefault = true;
  }
  
  const newAddress = {
    id: addressIdCounter++,
    name,
    phone,
    address,
    isDefault: shouldBeDefault || (addresses.length === 0),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  addresses.push(newAddress);
  
  res.json({
    code: 200,
    data: newAddress
  });
});

app.put('/api/addresses/:id', (req, res) => {
  const addressId = parseInt(req.params.id);
  const { name, phone, address, isDefault } = req.body;
  
  const index = addresses.findIndex(a => a.id === addressId);
  if (index === -1) {
    return res.status(404).json({ code: 404, message: '地址不存在' });
  }
  
  if (isDefault) {
    addresses.forEach(a => {
      if (a.id !== addressId) {
        a.isDefault = false;
      }
    });
  }
  
  addresses[index] = {
    ...addresses[index],
    name: name || addresses[index].name,
    phone: phone || addresses[index].phone,
    address: address || addresses[index].address,
    isDefault: isDefault !== undefined ? isDefault : addresses[index].isDefault,
    updatedAt: new Date().toISOString()
  };
  
  res.json({
    code: 200,
    data: addresses[index]
  });
});

app.put('/api/addresses/:id/default', (req, res) => {
  const addressId = parseInt(req.params.id);
  
  const address = addresses.find(a => a.id === addressId);
  if (!address) {
    return res.status(404).json({ code: 404, message: '地址不存在' });
  }
  
  addresses.forEach(a => {
    a.isDefault = a.id === addressId;
  });
  
  res.json({
    code: 200,
    data: address
  });
});

app.delete('/api/addresses/:id', (req, res) => {
  const addressId = parseInt(req.params.id);
  
  const index = addresses.findIndex(a => a.id === addressId);
  if (index === -1) {
    return res.status(404).json({ code: 404, message: '地址不存在' });
  }
  
  const wasDefault = addresses[index].isDefault;
  addresses.splice(index, 1);
  
  if (wasDefault && addresses.length > 0) {
    addresses[0].isDefault = true;
  }
  
  res.json({
    code: 200,
    message: '删除成功'
  });
});

server.listen(PORT, () => {
  console.log(`外卖点餐小程序后端服务器运行在 http://localhost:${PORT}`);
  console.log(`WebSocket 服务运行在 ws://localhost:${PORT}`);
  console.log(`已加载 ${shops.length} 个商家数据`);
});
