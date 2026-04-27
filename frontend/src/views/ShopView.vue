<template>
  <div class="shop-view">
    <header class="header">
      <button class="back-btn" @click="goBack">← 返回</button>
      <span class="header-title">{{ shop?.name || '加载中...' }}</span>
      <template v-if="inRoom">
        <span class="room-id-badge">房间: {{ currentRoomId }}</span>
      </template>
    </header>
    
    <div v-if="loading" class="loading">加载中...</div>
    
    <template v-else-if="shop">
      <div class="shop-header">
        <img :src="shop.logo" :alt="shop.name" class="shop-header-logo" />
        <div class="shop-header-info">
          <div class="shop-header-name">{{ shop.name }}</div>
          <div class="shop-header-rating">
            <span class="star">★</span>
            <span class="rating-text">{{ shop.rating }}</span>
          </div>
          <div class="shop-header-delivery">
            <span>⏱ {{ shop.deliveryTime }}</span>
            <span>配送费 ¥{{ shop.deliveryFee }}</span>
            <span>起送 ¥{{ shop.minOrder }}</span>
          </div>
        </div>
      </div>
      
      <div v-if="shop.promotions && shop.promotions.length > 0" class="promotion-banner">
        <div class="promotion-banner-title">🎉 限时优惠</div>
        <div class="promotion-banner-items">
          <div v-for="promo in shop.promotions" :key="promo.description" class="promotion-item">
            <span class="promotion-tag">减</span>
            <span class="promotion-desc">{{ promo.description }}</span>
          </div>
        </div>
      </div>
      
      <template v-if="!inRoom">
        <div class="group-order-section">
          <div class="group-order-title">拼单模式</div>
          <div class="group-order-actions">
            <button class="group-btn create" @click="showCreateRoomModal = true">
              🎉 发起拼单
            </button>
            <div class="join-room-input-wrapper">
              <input 
                v-model="joinRoomId" 
                type="text" 
                placeholder="输入房间号" 
                class="room-id-input"
                maxlength="6"
              />
              <button class="group-btn join" @click="tryJoinRoom">加入</button>
            </div>
          </div>
        </div>
      </template>
      
      <template v-else>
        <div class="room-info-bar">
          <div class="room-users">
            <span class="room-users-title">参与人:</span>
            <div class="user-list">
              <div 
                v-for="user in roomUsers" 
                :key="user.id" 
                :class="['user-item', { creator: user.isCreator }]"
              >
                <span class="user-avatar">{{ user.name.charAt(0) }}</span>
                <span class="user-name">{{ user.name }}</span>
                <span v-if="user.isCreator" class="creator-badge">发起人</span>
              </div>
            </div>
          </div>
          <button class="leave-room-btn" @click="leaveRoom">离开房间</button>
        </div>
        
        <div v-if="showToast" class="toast">{{ toastMessage }}</div>
      </template>
      
      <div class="dishes-list">
        <div v-for="dish in shop.dishes" :key="dish.id" class="dish-item">
          <img :src="dish.image" :alt="dish.name" class="dish-image" />
          <div class="dish-info">
            <div class="dish-name">{{ dish.name }}</div>
            <div class="dish-desc">{{ dish.description }}</div>
            <div class="dish-sales">月售 {{ dish.sales }}</div>
            <div class="dish-bottom">
              <div class="dish-price">
                <span class="price-symbol">¥</span>
                <span class="price-num">{{ dish.price }}</span>
              </div>
              <div class="count-control">
                <template v-if="getCartItemCount(dish.id) > 0">
                  <button class="count-btn minus" @click="removeFromCart(dish)">−</button>
                  <span class="count-num">{{ getCartItemCount(dish.id) }}</span>
                </template>
                <button class="count-btn plus" @click="addToCart(dish)">+</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
    
    <div v-else class="empty-state">
      <span class="empty-icon">❌</span>
      <span class="empty-text">店铺不存在</span>
    </div>
    
    <template v-if="cartTotalCount > 0">
      <div v-if="showCartDropdown" class="cart-mask" @click="toggleCartDropdown"></div>
      <div v-if="showCartDropdown" class="cart-items-dropdown">
        <div class="cart-items-header">
          <span class="cart-items-title">已选商品</span>
          <button class="cart-clear-btn" @click="clearCart">清空</button>
        </div>
        <div v-for="item in cartItems" :key="item.dish.id" class="cart-item-row">
          <div class="cart-item-info">
            <div class="cart-item-name">{{ item.dish.name }}</div>
            <div class="cart-item-price">¥{{ item.dish.price }}</div>
          </div>
          <div class="count-control">
            <button class="count-btn minus" @click="removeFromCart(item.dish)">−</button>
            <span class="count-num">{{ item.count }}</span>
            <button class="count-btn plus" @click="addToCart(item.dish)">+</button>
          </div>
        </div>
      </div>
    </template>
    
    <div class="cart-bar">
      <div class="cart-icon-wrapper" @click="cartTotalCount > 0 && toggleCartDropdown()">
        <div class="cart-icon">🛒</div>
        <div v-if="cartTotalCount > 0" class="cart-badge">{{ cartTotalCount }}</div>
      </div>
      <div class="cart-info">
        <div class="cart-total">
          <span class="symbol">¥</span>{{ cartTotalPrice }}
          <template v-if="inRoom && roomUserCount > 1">
            <span class="split-info">(人均 ¥{{ perPersonPrice }})</span>
          </template>
        </div>
        <div class="cart-delivery">
          另需配送费 ¥{{ shop?.deliveryFee || 0 }}
          <template v-if="inRoom && roomUserCount > 1">
            <span class="split-info">({{ roomUserCount }}人拼单)</span>
          </template>
        </div>
      </div>
      <button 
        :class="['cart-submit-btn', canCheckout ? 'active' : 'disabled']"
        :disabled="!canCheckout"
        @click="goToCheckout"
      >
        {{ checkoutButtonText }}
      </button>
    </div>
    
    <div v-if="showCreateRoomModal" class="modal-overlay" @click.self="showCreateRoomModal = false">
      <div class="modal-content">
        <div class="modal-title">发起拼单</div>
        <div class="form-group">
          <label class="form-label">您的昵称</label>
          <input 
            v-model="creatorName" 
            type="text" 
            placeholder="请输入您的昵称" 
            class="form-input"
          />
        </div>
        <div class="modal-actions">
          <button class="modal-btn cancel" @click="showCreateRoomModal = false">取消</button>
          <button class="modal-btn confirm" @click="createRoom">创建房间</button>
        </div>
      </div>
    </div>
    
    <div v-if="showJoinRoomModal" class="modal-overlay" @click.self="showJoinRoomModal = false">
      <div class="modal-content">
        <div class="modal-title">加入拼单</div>
        <div class="form-group">
          <label class="form-label">您的昵称</label>
          <input 
            v-model="joinerName" 
            type="text" 
            placeholder="请输入您的昵称" 
            class="form-input"
          />
        </div>
        <div class="modal-actions">
          <button class="modal-btn cancel" @click="showJoinRoomModal = false">取消</button>
          <button class="modal-btn confirm" @click="joinRoom">加入房间</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

const shop = ref(null)
const loading = ref(true)
const cartItems = ref([])
const showCartDropdown = ref(false)

const showCreateRoomModal = ref(false)
const showJoinRoomModal = ref(false)
const creatorName = ref('')
const joinerName = ref('')
const joinRoomId = ref('')

const inRoom = ref(false)
const currentRoomId = ref('')
const roomUsers = ref([])
const isRoomCreator = ref(false)

const ws = ref(null)
const showToast = ref(false)
const toastMessage = ref('')

const shopId = computed(() => parseInt(route.params.id))

const cartTotalCount = computed(() => {
  return cartItems.value.reduce((sum, item) => sum + item.count, 0)
})

const cartTotalPrice = computed(() => {
  return cartItems.value.reduce((sum, item) => sum + item.dish.price * item.count, 0)
})

const roomUserCount = computed(() => {
  return roomUsers.value.length
})

const perPersonPrice = computed(() => {
  if (roomUserCount.value <= 0) return '0.00'
  const subtotal = cartTotalPrice.value
  const deliveryFee = shop.value?.deliveryFee || 0
  const total = subtotal + deliveryFee
  return (total / roomUserCount.value).toFixed(2)
})

const canCheckout = computed(() => {
  if (!shop.value) return false
  return cartTotalPrice.value >= shop.value.minOrder && cartTotalCount.value > 0
})

const checkoutButtonText = computed(() => {
  if (!shop.value) return '去结算'
  if (cartTotalCount.value === 0) return '¥' + shop.value.minOrder + '起送'
  if (cartTotalPrice.value < shop.value.minOrder) return '还差¥' + (shop.value.minOrder - cartTotalPrice.value).toFixed(1)
  
  if (inRoom.value && isRoomCreator.value) {
    return '发起结算'
  }
  return '去结算'
})

const fetchShop = async () => {
  try {
    const response = await fetch(`/api/shops/${shopId.value}`)
    const result = await response.json()
    if (result.code === 200) {
      shop.value = result.data
    }
  } catch (error) {
    console.error('获取店铺信息失败:', error)
  } finally {
    loading.value = false
  }
}

const getCartItemCount = (dishId) => {
  const item = cartItems.value.find(i => i.dish.id === dishId)
  return item ? item.count : 0
}

const addToCart = (dish) => {
  const existingItem = cartItems.value.find(i => i.dish.id === dish.id)
  if (existingItem) {
    existingItem.count++
  } else {
    cartItems.value.push({ dish, count: 1 })
  }
  
  if (inRoom.value) {
    sendCartUpdate()
  }
}

const removeFromCart = (dish) => {
  const existingItem = cartItems.value.find(i => i.dish.id === dish.id)
  if (existingItem) {
    existingItem.count--
    if (existingItem.count <= 0) {
      cartItems.value = cartItems.value.filter(i => i.dish.id !== dish.id)
      showCartDropdown.value = false
    }
    
    if (inRoom.value) {
      sendCartUpdate()
    }
  }
}

const clearCart = () => {
  cartItems.value = []
  showCartDropdown.value = false
  
  if (inRoom.value) {
    sendCartUpdate()
  }
}

const toggleCartDropdown = () => {
  if (cartTotalCount.value > 0) {
    showCartDropdown.value = !showCartDropdown.value
  }
}

const goBack = () => {
  if (inRoom.value) {
    leaveRoom()
  }
  router.back()
}

const calculatePromotion = (subtotal) => {
  if (!shop.value || !shop.value.promotions || shop.value.promotions.length === 0) {
    return { discount: 0, promotion: null }
  }
  
  let bestDiscount = 0
  let bestPromotion = null
  
  for (const promo of shop.value.promotions) {
    if (promo.type === 'fullReduction' && subtotal >= promo.minAmount) {
      if (promo.discount > bestDiscount) {
        bestDiscount = promo.discount
        bestPromotion = promo
      }
    }
  }
  
  return { discount: bestDiscount, promotion: bestPromotion }
}

const showToastMessage = (message) => {
  toastMessage.value = message
  showToast.value = true
  setTimeout(() => {
    showToast.value = false
  }, 2000)
}

const getUserId = () => {
  let userId = localStorage.getItem('userId')
  if (!userId) {
    userId = 'user_' + Date.now() + '_' + Math.floor(Math.random() * 1000)
    localStorage.setItem('userId', userId)
  }
  return userId
}

const connectWebSocket = () => {
  const wsUrl = 'ws://localhost:8081'
  
  ws.value = new WebSocket(wsUrl)
  
  ws.value.onopen = () => {
    console.log('WebSocket 连接成功')
  }
  
  ws.value.onmessage = (event) => {
    const message = JSON.parse(event.data)
    handleWebSocketMessage(message)
  }
  
  ws.value.onclose = () => {
    console.log('WebSocket 连接关闭')
    if (inRoom.value) {
      showToastMessage('房间连接已断开')
      inRoom.value = false
      currentRoomId.value = ''
      roomUsers.value = []
      cartItems.value = []
    }
  }
  
  ws.value.onerror = (error) => {
    console.error('WebSocket 错误:', error)
    showToastMessage('连接失败，请重试')
  }
}

const handleWebSocketMessage = (message) => {
  console.log('收到消息:', message.type)
  
  switch (message.type) {
    case 'roomCreated':
      currentRoomId.value = message.roomId
      roomUsers.value = message.users
      inRoom.value = true
      isRoomCreator.value = true
      showCreateRoomModal.value = false
      showToastMessage(`房间创建成功！房间号: ${message.roomId}`)
      break
      
    case 'roomJoined':
      currentRoomId.value = message.roomId
      roomUsers.value = message.users
      cartItems.value = message.cartItems || []
      inRoom.value = true
      isRoomCreator.value = message.isCreator
      showJoinRoomModal.value = false
      joinRoomId.value = ''
      showToastMessage(`成功加入房间 ${message.roomId}`)
      break
      
    case 'userJoined':
      roomUsers.value.push(message.user)
      showToastMessage(`${message.user.name} 加入了拼单`)
      break
      
    case 'userLeft':
      roomUsers.value = roomUsers.value.filter(u => u.id !== message.user.id)
      showToastMessage(`${message.user.name} 离开了拼单`)
      break
      
    case 'cartUpdated':
      cartItems.value = message.cartItems || []
      if (message.updatedBy) {
        showToastMessage(`${message.updatedBy.name} 更新了购物车`)
      }
      break
      
    case 'cartUpdateConfirmed':
      console.log('购物车更新已确认')
      break
      
    case 'checkoutReady':
      const { cartItems: checkoutCart, userCount, users, subtotal, deliveryFee, total, perPerson, shopId: checkoutShopId, shopName, roomId: msgRoomId } = message
      
      const checkoutData = {
        isGroupOrder: true,
        roomId: msgRoomId || currentRoomId.value,
        userCount,
        groupParticipants: users,
        shopId: checkoutShopId,
        shopName,
        deliveryFee,
        items: checkoutCart.map(item => ({
          dishId: item.dish.id,
          name: item.dish.name,
          price: item.dish.price,
          count: item.count
        })),
        subtotal,
        discountAmount: 0,
        appliedPromotion: null,
        totalPrice: total,
        perPersonPrice: perPerson
      }
      
      localStorage.setItem('checkoutData', JSON.stringify(checkoutData))
      router.push('/checkout')
      break
      
    case 'roomDisbanded':
      showToastMessage(message.message || '房间已解散')
      inRoom.value = false
      currentRoomId.value = ''
      roomUsers.value = []
      cartItems.value = []
      break
      
    case 'error':
      showToastMessage(message.message || '操作失败')
      break
  }
}

const sendCartUpdate = () => {
  if (ws.value && ws.value.readyState === WebSocket.OPEN) {
    ws.value.send(JSON.stringify({
      type: 'updateCart',
      cartItems: cartItems.value
    }))
  }
}

const createRoom = () => {
  if (!creatorName.value.trim()) {
    showToastMessage('请输入您的昵称')
    return
  }
  
  if (!ws.value || ws.value.readyState !== WebSocket.OPEN) {
    connectWebSocket()
    setTimeout(() => createRoom(), 500)
    return
  }
  
  ws.value.send(JSON.stringify({
    type: 'createRoom',
    shopId: shopId.value,
    userId: getUserId(),
    userName: creatorName.value.trim()
  }))
}

const tryJoinRoom = () => {
  if (!joinRoomId.value.trim() || joinRoomId.value.length !== 6) {
    showToastMessage('请输入6位房间号')
    return
  }
  
  joinerName.value = ''
  showJoinRoomModal.value = true
}

const joinRoom = () => {
  if (!joinerName.value.trim()) {
    showToastMessage('请输入您的昵称')
    return
  }
  
  if (!ws.value || ws.value.readyState !== WebSocket.OPEN) {
    connectWebSocket()
    setTimeout(() => joinRoom(), 500)
    return
  }
  
  ws.value.send(JSON.stringify({
    type: 'joinRoom',
    roomId: joinRoomId.value.trim(),
    userId: getUserId(),
    userName: joinerName.value.trim()
  }))
}

const leaveRoom = () => {
  if (ws.value && ws.value.readyState === WebSocket.OPEN) {
    ws.value.send(JSON.stringify({
      type: 'leaveRoom'
    }))
  }
  
  inRoom.value = false
  currentRoomId.value = ''
  roomUsers.value = []
  cartItems.value = []
  isRoomCreator.value = false
  showToastMessage('已离开拼单房间')
}

const goToCheckout = () => {
  if (!canCheckout.value) return
  
  if (inRoom.value) {
    if (!isRoomCreator.value) {
      showToastMessage('只有发起人才能发起结算')
      return
    }
    
    if (ws.value && ws.value.readyState === WebSocket.OPEN) {
      ws.value.send(JSON.stringify({
        type: 'startCheckout'
      }))
    }
  } else {
    const subtotal = cartTotalPrice.value
    const deliveryFee = shop.value.deliveryFee
    const { discount, promotion } = calculatePromotion(subtotal)
    const totalPrice = Math.max(0, subtotal + deliveryFee - discount)
    
    const checkoutData = {
      isGroupOrder: false,
      shopId: shop.value.id,
      shopName: shop.value.name,
      deliveryFee,
      items: cartItems.value.map(item => ({
        dishId: item.dish.id,
        name: item.dish.name,
        price: item.dish.price,
        count: item.count
      })),
      subtotal,
      discountAmount: discount,
      appliedPromotion: promotion,
      totalPrice
    }
    
    localStorage.setItem('checkoutData', JSON.stringify(checkoutData))
    router.push('/checkout')
  }
}

watch(shopId, () => {
  fetchShop()
  cartItems.value = []
  showCartDropdown.value = false
  
  if (inRoom.value) {
    leaveRoom()
  }
})

onMounted(() => {
  fetchShop()
  connectWebSocket()
})

onUnmounted(() => {
  if (inRoom.value) {
    leaveRoom()
  }
  if (ws.value) {
    ws.value.close()
  }
})
</script>

<style scoped>
/* 原有样式保持不变 */
.shop-view {
  min-height: 100vh;
  background: #f5f5f5;
  padding-bottom: 70px;
}

.header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 50px;
  background: #fff;
  display: flex;
  align-items: center;
  padding: 0 16px;
  z-index: 100;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.back-btn {
  background: none;
  border: none;
  font-size: 16px;
  color: #333;
  cursor: pointer;
  padding: 8px;
}

.header-title {
  flex: 1;
  text-align: center;
  font-size: 16px;
  font-weight: 600;
}

.room-id-badge {
  background: #ff6b6b;
  color: white;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.loading {
  padding: 100px 0;
  text-align: center;
  color: #999;
}

.shop-header {
  background: #fff;
  padding: 16px;
  margin-top: 50px;
  display: flex;
  gap: 16px;
}

.shop-header-logo {
  width: 80px;
  height: 80px;
  border-radius: 8px;
  object-fit: cover;
}

.shop-header-info {
  flex: 1;
}

.shop-header-name {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 8px;
}

.shop-header-rating {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 8px;
}

.star {
  color: #ffc107;
  font-size: 14px;
}

.rating-text {
  font-size: 14px;
  color: #666;
}

.shop-header-delivery {
  display: flex;
  gap: 16px;
  font-size: 12px;
  color: #999;
}

.promotion-banner {
  background: #fff8f0;
  padding: 12px 16px;
  margin-top: 8px;
}

.promotion-banner-title {
  font-size: 14px;
  font-weight: 600;
  color: #ff6b6b;
  margin-bottom: 8px;
}

.promotion-banner-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.promotion-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.promotion-tag {
  background: #ff6b6b;
  color: white;
  padding: 2px 6px;
  border-radius: 2px;
  font-size: 12px;
}

.promotion-desc {
  color: #666;
}

.group-order-section {
  background: #fff;
  padding: 16px;
  margin-top: 8px;
}

.group-order-title {
  font-size: 15px;
  font-weight: 600;
  margin-bottom: 12px;
  color: #333;
}

.group-order-actions {
  display: flex;
  gap: 12px;
  align-items: center;
}

.group-btn {
  padding: 10px 20px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  cursor: pointer;
  font-weight: 500;
}

.group-btn.create {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.group-btn.join {
  background: #4ecdc4;
  color: white;
}

.join-room-input-wrapper {
  display: flex;
  gap: 8px;
  flex: 1;
}

.room-id-input {
  flex: 1;
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 14px;
  text-align: center;
  letter-spacing: 4px;
}

.room-info-bar {
  background: #fff;
  padding: 12px 16px;
  margin-top: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.room-users {
  flex: 1;
}

.room-users-title {
  font-size: 13px;
  color: #666;
  margin-bottom: 8px;
}

.user-list {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.user-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  background: #f5f5f5;
  border-radius: 16px;
  font-size: 13px;
}

.user-item.creator {
  background: #fff8f0;
}

.user-avatar {
  width: 24px;
  height: 24px;
  background: #667eea;
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 600;
}

.user-item.creator .user-avatar {
  background: #ff6b6b;
}

.user-name {
  color: #333;
}

.creator-badge {
  background: #ff6b6b;
  color: white;
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 10px;
}

.leave-room-btn {
  background: #f5f5f5;
  border: none;
  padding: 8px 16px;
  border-radius: 8px;
  font-size: 13px;
  color: #666;
  cursor: pointer;
}

.dishes-list {
  margin-top: 8px;
}

.dish-item {
  background: #fff;
  padding: 16px;
  margin-bottom: 8px;
  display: flex;
  gap: 12px;
}

.dish-image {
  width: 80px;
  height: 80px;
  border-radius: 8px;
  object-fit: cover;
}

.dish-info {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.dish-name {
  font-size: 15px;
  font-weight: 600;
  margin-bottom: 4px;
}

.dish-desc {
  font-size: 12px;
  color: #999;
  margin-bottom: 4px;
  flex: 1;
}

.dish-sales {
  font-size: 11px;
  color: #bbb;
  margin-bottom: 8px;
}

.dish-bottom {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.dish-price {
  display: flex;
  align-items: baseline;
}

.price-symbol {
  font-size: 12px;
  color: #ff6b6b;
}

.price-num {
  font-size: 18px;
  font-weight: 600;
  color: #ff6b6b;
}

.count-control {
  display: flex;
  align-items: center;
  gap: 12px;
}

.count-btn {
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 50%;
  font-size: 18px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.count-btn.plus {
  background: #ff6b6b;
  color: white;
}

.count-btn.minus {
  background: #fff;
  border: 1px solid #ddd;
  color: #666;
}

.count-num {
  font-size: 15px;
  font-weight: 600;
  min-width: 20px;
  text-align: center;
}

.empty-state {
  padding: 100px 0;
  text-align: center;
}

.empty-icon {
  font-size: 48px;
  display: block;
  margin-bottom: 16px;
}

.empty-text {
  color: #999;
}

.cart-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 60px;
  background: #fff;
  display: flex;
  align-items: center;
  padding: 0 16px;
  box-shadow: 0 -2px 8px rgba(0,0,0,0.1);
  z-index: 100;
}

.cart-icon-wrapper {
  position: relative;
  width: 50px;
  height: 50px;
  background: #333;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  margin-top: -20px;
}

.cart-icon {
  font-size: 22px;
}

.cart-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  background: #ff6b6b;
  color: white;
  font-size: 12px;
  font-weight: 600;
  min-width: 18px;
  height: 18px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.cart-info {
  flex: 1;
  padding-left: 12px;
}

.cart-total {
  font-size: 18px;
  font-weight: 600;
  color: #333;
}

.cart-total .symbol {
  font-size: 14px;
}

.split-info {
  font-size: 12px;
  color: #ff6b6b;
  margin-left: 8px;
}

.cart-delivery {
  font-size: 12px;
  color: #999;
  margin-top: 2px;
}

.cart-submit-btn {
  height: 40px;
  padding: 0 24px;
  border: none;
  border-radius: 20px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
}

.cart-submit-btn.active {
  background: #ff6b6b;
  color: white;
}

.cart-submit-btn.disabled {
  background: #ccc;
  color: #666;
  cursor: not-allowed;
}

.cart-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 60px;
  background: rgba(0,0,0,0.5);
  z-index: 99;
}

.cart-items-dropdown {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 60px;
  background: #fff;
  max-height: 300px;
  overflow-y: auto;
  z-index: 100;
  border-radius: 16px 16px 0 0;
}

.cart-items-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #eee;
}

.cart-items-title {
  font-size: 15px;
  font-weight: 600;
}

.cart-clear-btn {
  background: none;
  border: none;
  color: #999;
  font-size: 13px;
  cursor: pointer;
}

.cart-item-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid #f5f5f5;
}

.cart-item-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.cart-item-name {
  font-size: 14px;
}

.cart-item-price {
  font-size: 13px;
  color: #ff6b6b;
}

.toast {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: rgba(0,0,0,0.8);
  color: white;
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 14px;
  z-index: 1000;
}

/* Modal styles */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  border-radius: 16px;
  padding: 24px;
  width: 90%;
  max-width: 320px;
}

.modal-title {
  font-size: 18px;
  font-weight: 600;
  text-align: center;
  margin-bottom: 20px;
}

.form-group {
  margin-bottom: 16px;
}

.form-label {
  display: block;
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
}

.form-input {
  width: 100%;
  padding: 12px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 15px;
  box-sizing: border-box;
}

.modal-actions {
  display: flex;
  gap: 12px;
  margin-top: 24px;
}

.modal-btn {
  flex: 1;
  padding: 12px;
  border: none;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
}

.modal-btn.cancel {
  background: #f5f5f5;
  color: #666;
}

.modal-btn.confirm {
  background: #ff6b6b;
  color: white;
}
</style>
