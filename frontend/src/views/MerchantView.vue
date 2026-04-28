<template>
  <div class="merchant-view page-container">
    <header class="header">
      <span class="header-title">商家管理后台</span>
    </header>
    
    <div v-if="loading" class="loading">加载中...</div>
    
    <div v-else-if="orders.length === 0" class="empty-state">
      <span class="empty-icon">📋</span>
      <span class="empty-text">暂无待接订单</span>
    </div>
    
    <div v-else>
      <div 
        v-for="order in orders" 
        :key="order.id" 
        class="order-card merchant-order-card"
      >
        <div class="order-header">
          <div class="order-header-left">
            <span class="order-shop-name">订单 #{{ order.id }}</span>
            <span class="order-customer">{{ order.name }} - {{ order.phone }}</span>
          </div>
          <span class="order-status pending">待接单</span>
        </div>
        
        <div class="order-items">
          <div v-for="item in order.items" :key="item.dishId" class="order-item-row">
            <div>
              <span class="order-item-name">{{ item.name }}</span>
              <span class="order-item-quantity">×{{ item.count }}</span>
            </div>
            <span class="order-item-price">¥{{ (item.price * item.count).toFixed(1) }}</span>
          </div>
        </div>
        
        <div class="order-detail-section merchant-detail">
          <div class="order-detail-row">
            <span class="order-detail-label">配送地址</span>
            <span class="order-detail-value">{{ order.address }}</span>
          </div>
          <div class="order-detail-row">
            <span class="order-detail-label">下单时间</span>
            <span class="order-detail-value">{{ formatTime(order.createdAt) }}</span>
          </div>
        </div>
        
        <div class="order-footer merchant-footer">
          <div class="order-total-info">
            <span class="order-total">
              共{{ order.items.reduce((sum, i) => sum + i.count, 0) }}件商品
              <span class="price">¥{{ order.totalPrice.toFixed(1) }}</span>
            </span>
          </div>
          <div class="order-actions">
            <button class="action-btn reject-btn" @click="rejectOrder(order)">拒绝</button>
            <button class="action-btn accept-btn" @click="acceptOrder(order)">接单</button>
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
    const response = await fetch('/api/merchant/orders')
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
    console.log('商家端 WebSocket 连接成功')
  }
  
  ws.value.onmessage = (event) => {
    const message = JSON.parse(event.data)
    if (message.type === 'orderStatusUpdated') {
      fetchOrders()
    }
  }
  
  ws.value.onclose = () => {
    console.log('商家端 WebSocket 连接关闭，尝试重连...')
    setTimeout(connectWebSocket, 3000)
  }
  
  ws.value.onerror = (error) => {
    console.error('商家端 WebSocket 错误:', error)
  }
}

const acceptOrder = async (order) => {
  try {
    const response = await fetch(`/api/merchant/orders/${order.id}/accept`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    })
    const result = await response.json()
    if (result.code === 200) {
      fetchOrders()
    } else {
      alert(result.message || '接单失败')
    }
  } catch (error) {
    console.error('接单失败:', error)
    alert('接单失败，请稍后重试')
  }
}

const rejectOrder = async (order) => {
  if (!confirm('确定要拒绝这个订单吗？')) {
    return
  }
  
  try {
    const response = await fetch(`/api/merchant/orders/${order.id}/reject`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    })
    const result = await response.json()
    if (result.code === 200) {
      fetchOrders()
    } else {
      alert(result.message || '拒绝失败')
    }
  } catch (error) {
    console.error('拒绝失败:', error)
    alert('拒绝失败，请稍后重试')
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
.merchant-view {
  padding-bottom: 20px;
}

.merchant-order-card {
  margin: 16px;
}

.order-customer {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
  display: block;
}

.order-status.pending {
  color: #ff9500;
  background: #fff5e6;
  padding: 4px 12px;
  border-radius: 4px;
  font-size: 13px;
}

.merchant-detail {
  margin: 0;
  padding: 12px 16px;
  border-radius: 0;
  box-shadow: none;
  background: #fafafa;
}

.merchant-footer {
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

.accept-btn {
  background: linear-gradient(135deg, #ff6b35 0%, #ff9500 100%);
  color: white;
}

.reject-btn {
  background: #f5f5f5;
  color: #666;
  border: 1px solid #e0e0e0;
}

.action-btn:active {
  transform: scale(0.98);
}
</style>