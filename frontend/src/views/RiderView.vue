<template>
  <div class="rider-view page-container">
    <header class="header">
      <span class="header-title">骑手配送端</span>
    </header>
    
    <div v-if="loading" class="loading">加载中...</div>
    
    <div v-else-if="orders.length === 0" class="empty-state">
      <span class="empty-icon">🛵</span>
      <span class="empty-text">暂无待配送订单</span>
    </div>
    
    <div v-else>
      <div 
        v-for="order in orders" 
        :key="order.id" 
        class="order-card rider-order-card"
      >
        <div class="order-header">
          <div class="order-header-left">
            <span class="order-shop-name">订单 #{{ order.id }}</span>
            <span class="order-customer">{{ order.name }} - {{ order.phone }}</span>
          </div>
          <span 
            class="order-status" 
            :class="{ 
              accepted: order.status === 'accepted',
              delivering: order.status === 'delivering'
            }"
          >
            {{ order.status === 'accepted' ? '待取餐' : '配送中' }}
          </span>
        </div>
        
        <div class="order-items">
          <div class="shop-info-row">
            <span class="shop-label">商家：</span>
            <span class="shop-name">{{ order.shopName }}</span>
          </div>
          <div v-for="item in order.items" :key="item.dishId" class="order-item-row">
            <div>
              <span class="order-item-name">{{ item.name }}</span>
              <span class="order-item-quantity">×{{ item.count }}</span>
            </div>
            <span class="order-item-price">¥{{ (item.price * item.count).toFixed(1) }}</span>
          </div>
        </div>
        
        <div class="order-detail-section rider-detail">
          <div class="order-detail-row">
            <span class="order-detail-label">配送地址</span>
            <span class="order-detail-value">{{ order.address }}</span>
          </div>
          <div class="order-detail-row">
            <span class="order-detail-label">下单时间</span>
            <span class="order-detail-value">{{ formatTime(order.createdAt) }}</span>
          </div>
        </div>
        
        <div class="order-footer rider-footer">
          <div class="order-total-info">
            <span class="order-total">
              共{{ order.items.reduce((sum, i) => sum + i.count, 0) }}件商品
              <span class="price">¥{{ order.totalPrice.toFixed(1) }}</span>
            </span>
          </div>
          <div class="order-actions">
            <button 
              v-if="order.status === 'accepted'" 
              class="action-btn pickup-btn" 
              @click="pickupOrder(order)"
            >
              确认取餐
            </button>
            <button 
              v-if="order.status === 'delivering'" 
              class="action-btn deliver-btn" 
              @click="deliverOrder(order)"
            >
              确认送达
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onActivated } from 'vue'

const orders = ref([])
const loading = ref(true)
const ws = ref(null)

const fetchOrders = async () => {
  loading.value = true
  try {
    const response = await fetch('/api/rider/orders')
    const result = await response.json()
    if (result.code === 200) {
      orders.value = result.data
    }
  } catch (error) {
    console.error('获取订单列表失败:', error)
  } finally {
    loading.value = false
  }
}

const connectWebSocket = () => {
  const wsUrl = 'ws://localhost:8081'
  ws.value = new WebSocket(wsUrl)
  
  ws.value.onopen = () => {
    console.log('骑手端 WebSocket 连接成功')
  }
  
  ws.value.onmessage = (event) => {
    const message = JSON.parse(event.data)
    if (message.type === 'orderStatusUpdated') {
      fetchOrders()
    }
  }
  
  ws.value.onclose = () => {
    console.log('骑手端 WebSocket 连接关闭，尝试重连...')
    setTimeout(connectWebSocket, 3000)
  }
  
  ws.value.onerror = (error) => {
    console.error('骑手端 WebSocket 错误:', error)
  }
}

const pickupOrder = async (order) => {
  if (!confirm('确定已取餐吗？')) {
    return
  }
  
  try {
    const response = await fetch(`/api/rider/orders/${order.id}/pickup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    })
    const result = await response.json()
    if (result.code === 200) {
      fetchOrders()
    } else {
      alert(result.message || '确认取餐失败')
    }
  } catch (error) {
    console.error('确认取餐失败:', error)
    alert('确认取餐失败，请稍后重试')
  }
}

const deliverOrder = async (order) => {
  if (!confirm('确定已送达吗？')) {
    return
  }
  
  try {
    const response = await fetch(`/api/rider/orders/${order.id}/deliver`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    })
    const result = await response.json()
    if (result.code === 200) {
      fetchOrders()
    } else {
      alert(result.message || '确认送达失败')
    }
  } catch (error) {
    console.error('确认送达失败:', error)
    alert('确认送达失败，请稍后重试')
  }
}

const formatTime = (isoString) => {
  const date = new Date(isoString)
  const month = date.getMonth() + 1
  const day = date.getDate()
  const hours = date.getHours().toString().padStart(2, '0')
  const minutes = date.getMinutes().toString().padStart(2, '0')
  return `${month}月${day}日 ${hours}:${minutes}`
}

onMounted(() => {
  fetchOrders()
  connectWebSocket()
})

onActivated(() => {
  fetchOrders()
})
</script>

<style scoped>
.rider-view {
  padding-bottom: 20px;
}

.rider-order-card {
  margin: 16px;
}

.order-customer {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
  display: block;
}

.order-status.accepted {
  color: #ff9500;
  background: #fff5e6;
  padding: 4px 12px;
  border-radius: 4px;
  font-size: 13px;
}

.order-status.delivering {
  color: #007aff;
  background: #e5f1ff;
  padding: 4px 12px;
  border-radius: 4px;
  font-size: 13px;
}

.shop-info-row {
  display: flex;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid #f0f0f0;
  margin-bottom: 8px;
}

.shop-label {
  font-size: 13px;
  color: #999;
}

.shop-name {
  font-size: 14px;
  font-weight: 500;
  color: #333;
}

.rider-detail {
  margin: 0;
  padding: 12px 16px;
  border-radius: 0;
  box-shadow: none;
  background: #fafafa;
}

.rider-footer {
  padding: 12px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: white;
  border-top: 1px solid #f0f0f0;
}

.order-total-info {
  flex: 1;
}

.order-actions {
  display: flex;
  gap: 12px;
}

.action-btn {
  height: 36px;
  padding: 0 20px;
  border-radius: 18px;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.2s;
}

.pickup-btn {
  background: linear-gradient(135deg, #ff6b35 0%, #ff9500 100%);
  color: white;
}

.deliver-btn {
  background: linear-gradient(135deg, #34c759 0%, #30d158 100%);
  color: white;
}

.action-btn:active {
  transform: scale(0.98);
}
</style>