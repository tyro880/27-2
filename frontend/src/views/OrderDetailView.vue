<template>
  <div class="order-detail-view page-container">
    <header class="header">
      <button class="back-btn" @click="goBack">← 返回</button>
      <span class="header-title">订单详情</span>
    </header>
    
    <div v-if="loading" class="loading">加载中...</div>
    
    <template v-else-if="order">
      <div class="order-detail-section">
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
        <div style="text-align: center; padding: 0 0 12px; font-size: 14px; color: #666;">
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
    </template>
    
    <div v-else class="empty-state">
      <span class="empty-icon">❌</span>
      <span class="empty-text">订单不存在</span>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onActivated } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

const order = ref(null)
const loading = ref(true)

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

onMounted(() => {
  fetchOrderDetail()
  
  const interval = setInterval(() => {
    if (order.value && order.value.status !== 'completed') {
      fetchOrderDetail()
    }
  }, 3000)
  
  return () => clearInterval(interval)
})

onActivated(() => {
  fetchOrderDetail()
})
</script>
