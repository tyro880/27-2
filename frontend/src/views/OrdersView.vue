<template>
  <div class="orders-view page-container">
    <header class="header">
      <span class="header-title">我的订单</span>
    </header>
    
    <div v-if="loading" class="loading">加载中...</div>
    
    <div v-else-if="orders.length === 0" class="empty-state">
      <span class="empty-icon">📋</span>
      <span class="empty-text">暂无订单，快去下单吧~</span>
    </div>
    
    <div v-else>
      <div 
        v-for="order in orders" 
        :key="order.id" 
        class="order-card"
        @click="goToOrderDetail(order.id)"
      >
        <div class="order-header">
          <div class="order-header-left">
            <span class="order-shop-name">{{ order.shopName }}</span>
            <template v-if="order.isGroupOrder">
              <span class="group-badge">拼单</span>
              <span class="group-count">{{ order.groupParticipants?.length || 0 }}人</span>
            </template>
          </div>
          <span 
            class="order-status" 
            :class="{ completed: order.status === 'completed' }"
          >
            {{ order.statusText }}
          </span>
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
        <div class="order-footer">
          <span class="order-time">{{ formatTime(order.createdAt) }}</span>
          <span class="order-total">
            共{{ order.items.reduce((sum, i) => sum + i.count, 0) }}件商品
            <span class="price">实付 ¥{{ order.totalPrice.toFixed(1) }}</span>
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onActivated } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

const orders = ref([])
const loading = ref(true)

const fetchOrders = async () => {
  loading.value = true
  try {
    const response = await fetch('/api/orders')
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

const formatTime = (isoString) => {
  const date = new Date(isoString)
  const month = date.getMonth() + 1
  const day = date.getDate()
  const hours = date.getHours().toString().padStart(2, '0')
  const minutes = date.getMinutes().toString().padStart(2, '0')
  return `${month}月${day}日 ${hours}:${minutes}`
}

const goToOrderDetail = (orderId) => {
  router.push(`/orders/${orderId}`)
}

onMounted(() => {
  fetchOrders()
})

onActivated(() => {
  fetchOrders()
})
</script>
