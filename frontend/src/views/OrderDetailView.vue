<template>
  <div class="order-detail-view page-container">
    <header class="header">
      <button class="back-btn" @click="goBack">← 返回</button>
      <span class="header-title">订单详情</span>
    </header>
    
    <div v-if="loading" class="loading">加载中...</div>
    
    <template v-else-if="order">
      <div class="order-detail-section">
        <template v-if="order.status !== 'rejected'">
          <div class="status-steps">
            <div 
              class="status-step" 
              :class="{ 
                active: ['pending', 'accepted', 'delivering', 'completed'].includes(order.status),
                completed: ['accepted', 'delivering', 'completed'].includes(order.status)
              }"
            >
              <div class="status-step-icon">{{ order.status === 'pending' || ['accepted', 'delivering', 'completed'].includes(order.status) ? '✓' : '1' }}</div>
              <span class="status-step-label">下单成功</span>
            </div>
            <div 
              class="status-step" 
              :class="{ 
                active: ['accepted', 'delivering', 'completed'].includes(order.status),
                completed: ['delivering', 'completed'].includes(order.status)
              }"
            >
              <div class="status-step-icon">{{ ['accepted', 'delivering', 'completed'].includes(order.status) ? '✓' : '2' }}</div>
              <span class="status-step-label">商家接单</span>
            </div>
            <div 
              class="status-step" 
              :class="{ 
                active: ['delivering', 'completed'].includes(order.status),
                completed: order.status === 'completed'
              }"
            >
              <div class="status-step-icon">{{ ['delivering', 'completed'].includes(order.status) ? '✓' : '3' }}</div>
              <span class="status-step-label">配送中</span>
            </div>
            <div 
              class="status-step" 
              :class="{ 
                active: order.status === 'completed',
                completed: order.status === 'completed'
              }"
            >
              <div class="status-step-icon">{{ order.status === 'completed' ? '✓' : '4' }}</div>
              <span class="status-step-label">已完成</span>
            </div>
          </div>
        </template>
        
        <template v-else>
          <div class="rejected-status">
            <div class="rejected-icon">✗</div>
            <div class="rejected-text">订单已取消</div>
          </div>
        </template>
        
        <div 
          class="status-text" 
          :class="{ 
            'rejected-status-text': order.status === 'rejected'
          }"
        >
          {{ order.statusText }}
        </div>
      </div>
      
      <div class="order-detail-section">
        <div class="order-detail-section-title">收货地址</div>
        <div class="order-detail-row">
          <span class="order-detail-label">收货人</span>
          <span class="order-detail-value">{{ order.name }} {{ order.phone }}</span>
        </div>
        <div class="order-detail-row">
          <span class="order-detail-label">收货地址</span>
          <span class="order-detail-value">{{ order.address }}</span>
        </div>
      </div>
      
      <div class="order-detail-section">
        <div class="order-detail-section-title">商家：{{ order.shopName }}</div>
        <div v-for="item in order.items" :key="item.dishId" class="order-detail-row">
          <span class="order-detail-label">{{ item.name }}</span>
          <span class="order-detail-value">
            ×{{ item.count }}
            <span style="margin-left: 8px;">¥{{ (item.price * item.count).toFixed(1) }}</span>
          </span>
        </div>
      </div>
      
      <div class="order-detail-section">
        <div class="order-detail-section-title">订单金额</div>
        <div class="order-detail-row">
          <span class="order-detail-label">商品小计</span>
          <span class="order-detail-value">¥{{ ((order.originalPrice || order.totalPrice) - (order.deliveryFee || 0)).toFixed(1) }}</span>
        </div>
        <div class="order-detail-row">
          <span class="order-detail-label">配送费</span>
          <span class="order-detail-value">¥{{ (order.deliveryFee || 0).toFixed(1) }}</span>
        </div>
        <template v-if="order.discountAmount > 0">
          <div class="order-detail-row discount-row">
            <span class="order-detail-label">
              满减优惠
              <span v-if="order.appliedPromotion" class="promotion-tag-small">
                {{ order.appliedPromotion.description }}
              </span>
            </span>
            <span class="order-detail-value discount-value">-¥{{ order.discountAmount.toFixed(1) }}</span>
          </div>
        </template>
        <div class="order-detail-row" style="border-top: 1px solid #f0f0f0; padding-top: 12px; margin-top: 8px;">
          <span class="order-detail-label" style="font-weight: 600;">实付金额</span>
          <span class="order-detail-value" style="font-weight: 600; color: #ff6b35; font-size: 18px;">
            ¥{{ order.totalPrice.toFixed(1) }}
          </span>
        </div>
      </div>
      
      <template v-if="order.isGroupOrder">
        <div class="order-detail-section">
          <div class="order-detail-section-title">
            拼单信息
            <span class="group-badge-small">拼单</span>
          </div>
          <div class="order-detail-row">
            <span class="order-detail-label">房间号</span>
            <span class="order-detail-value room-id-display">{{ order.roomId }}</span>
          </div>
          <div class="order-detail-row">
            <span class="order-detail-label">参与人数</span>
            <span class="order-detail-value">{{ order.groupParticipants?.length || 0 }} 人</span>
          </div>
          <div class="order-detail-row">
            <span class="order-detail-label">人均应付</span>
            <span class="order-detail-value" style="color: #ff6b35; font-weight: 600;">¥{{ order.perPersonPrice?.toFixed(2) || '0.00' }}</span>
          </div>
        </div>
        
        <div class="order-detail-section">
          <div class="order-detail-section-title">参与人明细</div>
          <div 
            v-for="(participant, index) in order.groupParticipants" 
            :key="participant.id" 
            class="participant-row"
          >
            <div class="participant-info">
              <span class="participant-avatar">{{ participant.name.charAt(0) }}</span>
              <span class="participant-name">
                {{ participant.name }}
                <span v-if="participant.isCreator" class="creator-tag">发起人</span>
              </span>
            </div>
            <span class="participant-amount">¥{{ participant.amount?.toFixed(2) || '0.00' }}</span>
          </div>
        </div>
      </template>
      
      <div class="order-detail-section">
        <div class="order-detail-section-title">订单信息</div>
        <div class="order-detail-row">
          <span class="order-detail-label">订单编号</span>
          <span class="order-detail-value">{{ order.id }}</span>
        </div>
        <div class="order-detail-row">
          <span class="order-detail-label">下单时间</span>
          <span class="order-detail-value">{{ formatTime(order.createdAt) }}</span>
        </div>
      </div>
      
      <div v-if="canReview" class="action-section">
        <button class="review-btn" @click="goToReview">去评价</button>
      </div>
    </template>
    
    <div v-else class="empty-state">
      <span class="empty-icon">❌</span>
      <span class="empty-text">订单不存在</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onActivated, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

const order = ref(null)
const loading = ref(true)
const ws = ref(null)

const canReview = computed(() => {
  return order.value && order.value.status === 'completed' && !order.value.isReviewed
})

const fetchOrderDetail = async () => {
  loading.value = true
  try {
    const response = await fetch(`/api/orders/${route.params.id}`)
    const result = await response.json()
    if (result.code === 200) {
      order.value = result.data
    }
  } catch (error) {
    console.error('获取订单详情失败:', error)
  } finally {
    loading.value = false
  }
}

const connectWebSocket = () => {
  const wsUrl = 'ws://localhost:8081'
  ws.value = new WebSocket(wsUrl)
  
  ws.value.onopen = () => {
    console.log('订单详情页 WebSocket 连接成功')
  }
  
  ws.value.onmessage = (event) => {
    const message = JSON.parse(event.data)
    if (message.type === 'orderStatusUpdated' && message.orderId === parseInt(route.params.id)) {
      fetchOrderDetail()
    }
  }
  
  ws.value.onclose = () => {
    console.log('订单详情页 WebSocket 连接关闭，尝试重连...')
    setTimeout(connectWebSocket, 3000)
  }
  
  ws.value.onerror = (error) => {
    console.error('订单详情页 WebSocket 错误:', error)
  }
}

const disconnectWebSocket = () => {
  if (ws.value) {
    ws.value.close()
    ws.value = null
  }
}

const isOrderCompleted = (status) => {
  return ['completed', 'rejected'].includes(status)
}

const formatTime = (isoString) => {
  const date = new Date(isoString)
  const year = date.getFullYear()
  const month = (date.getMonth() + 1).toString().padStart(2, '0')
  const day = date.getDate().toString().padStart(2, '0')
  const hours = date.getHours().toString().padStart(2, '0')
  const minutes = date.getMinutes().toString().padStart(2, '0')
  const seconds = date.getSeconds().toString().padStart(2, '0')
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}

const goBack = () => {
  router.back()
}

const goToReview = () => {
  router.push(`/orders/${route.params.id}/review`)
}

onMounted(() => {
  fetchOrderDetail()
  connectWebSocket()
})

onActivated(() => {
  fetchOrderDetail()
})

onUnmounted(() => {
  disconnectWebSocket()
})
</script>

<style scoped>
.status-text {
  text-align: center;
  padding: 0 0 12px;
  font-size: 14px;
  color: #666;
}

.rejected-status-text {
  color: #ff3b30;
  font-weight: 500;
}

.rejected-status {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px 0;
}

.rejected-icon {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: linear-gradient(135deg, #ff3b30 0%, #ff6b6b 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 32px;
  font-weight: bold;
  margin-bottom: 12px;
}

.rejected-text {
  font-size: 16px;
  font-weight: 600;
  color: #ff3b30;
}

.action-section {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 16px;
  background: white;
  border-top: 1px solid #f0f0f0;
  z-index: 100;
}

.review-btn {
  width: 100%;
  height: 44px;
  border-radius: 22px;
  background: linear-gradient(135deg, #ff6b35 0%, #ff9500 100%);
  color: white;
  font-size: 16px;
  font-weight: 600;
  border: none;
  cursor: pointer;
  transition: all 0.2s;
}

.review-btn:active {
  transform: scale(0.98);
}
</style>
