<template>
  <div class="checkout-view page-container">
    <header class="header">
      <button class="back-btn" @click="goBack">← 返回</button>
      <span class="header-title">确认订单</span>
    </header>
    
    <div v-if="!checkoutData" class="empty-state">
      <span class="empty-icon">🛒</span>
      <span class="empty-text">购物车为空，请先去选购商品</span>
    </div>
    
    <template v-else>
      <div class="section" @click="goToAddresses">
        <div class="section-title">
          收货地址
          <span class="change-text">更换 ></span>
        </div>
        <div v-if="selectedAddress" class="address-display">
          <div class="address-header">
            <span class="address-name">{{ selectedAddress.name }}</span>
            <span class="address-phone">{{ selectedAddress.phone }}</span>
            <span v-if="selectedAddress.isDefault" class="default-tag">默认</span>
          </div>
          <div class="address-detail">{{ selectedAddress.address }}</div>
        </div>
        <div v-else class="address-empty">
          <span class="empty-icon">📍</span>
          <span class="empty-text">请添加收货地址</span>
          <span class="arrow">></span>
        </div>
      </div>
      
      <div class="section">
        <div class="section-title">商家：{{ checkoutData.shopName }}</div>
        <div class="order-items">
          <div v-for="item in checkoutData.items" :key="item.dishId" class="order-item-row">
            <div>
              <span class="order-item-name">{{ item.name }}</span>
              <span class="order-item-quantity">×{{ item.count }}</span>
            </div>
            <span class="order-item-price">¥{{ (item.price * item.count).toFixed(1) }}</span>
          </div>
        </div>
      </div>
      
      <div class="section">
        <div class="section-title">
          订单金额
          <template v-if="checkoutData.isGroupOrder">
            <span class="group-tag">(拼单)</span>
          </template>
        </div>
        
        <template v-if="checkoutData.isGroupOrder">
          <div class="group-order-info">
            <div class="group-info-row">
              <span class="group-info-label">参与人数</span>
              <span class="group-info-value">{{ checkoutData.userCount }} 人</span>
            </div>
            <div class="group-info-row">
              <span class="group-info-label">房间号</span>
              <span class="group-info-value room-id-display">{{ checkoutData.roomId }}</span>
            </div>
          </div>
        </template>
        
        <div class="summary-row">
          <span class="summary-label">商品小计</span>
          <span class="summary-value">¥{{ (checkoutData.subtotal || checkoutData.totalPrice - checkoutData.deliveryFee).toFixed(1) }}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">配送费</span>
          <span class="summary-value">¥{{ checkoutData.deliveryFee.toFixed(1) }}</span>
        </div>
        <template v-if="checkoutData.discountAmount > 0">
          <div class="summary-row discount-row">
            <span class="summary-label">
              满减优惠
              <span v-if="checkoutData.appliedPromotion" class="promotion-tag-small">
                {{ checkoutData.appliedPromotion.description }}
              </span>
            </span>
            <span class="summary-value discount-value">-¥{{ checkoutData.discountAmount.toFixed(1) }}</span>
          </div>
        </template>
        <div class="summary-total">
          <span class="label">合计</span>
          <span class="value">¥{{ checkoutData.totalPrice.toFixed(1) }}</span>
        </div>
        
        <template v-if="checkoutData.isGroupOrder">
          <div class="split-summary">
            <div class="split-title">💰 金额分摊</div>
            <div class="split-row">
              <span class="split-label">人均应付</span>
              <span class="split-value">¥{{ checkoutData.perPersonPrice.toFixed(2) }}</span>
            </div>
            <div class="split-desc">
              总金额 ¥{{ checkoutData.totalPrice.toFixed(2) }} ÷ {{ checkoutData.userCount }} 人
            </div>
          </div>
        </template>
      </div>
      
      <div style="padding: 0 16px 80px;">
        <button 
          class="submit-order-btn" 
          :disabled="!canSubmit || submitting"
          @click="submitOrder"
        >
          {{ submitting ? '提交中...' : '提交订单 ¥' + checkoutData.totalPrice.toFixed(1) }}
        </button>
      </div>
    </template>
    
    <div v-if="showToast" class="toast">{{ toastMessage }}</div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onActivated } from 'vue'
import { useRouter, useRoute } from 'vue-router'

const router = useRouter()
const route = useRoute()

const checkoutData = ref(null)
const selectedAddress = ref(null)
const addresses = ref([])
const submitting = ref(false)
const showToast = ref(false)
const toastMessage = ref('')

const canSubmit = computed(() => {
  return selectedAddress.value && 
         selectedAddress.value.name && 
         selectedAddress.value.phone && 
         selectedAddress.value.address &&
         !submitting.value
})

const showToastMessage = (message) => {
  toastMessage.value = message
  showToast.value = true
  setTimeout(() => {
    showToast.value = false
  }, 2000)
}

const fetchAddresses = async () => {
  try {
    const response = await fetch('/api/addresses')
    const result = await response.json()
    if (result.code === 200) {
      addresses.value = result.data
      
      if (!selectedAddress.value) {
        const defaultAddr = addresses.value.find(a => a.isDefault)
        if (defaultAddr) {
          selectedAddress.value = defaultAddr
        } else if (addresses.value.length > 0) {
          selectedAddress.value = addresses.value[0]
        }
      }
    }
  } catch (error) {
    console.error('获取地址列表失败:', error)
  }
}

const goToAddresses = () => {
  localStorage.removeItem('selectedAddress')
  router.push('/addresses?select=true')
}

const submitOrder = async () => {
  if (!canSubmit.value) return
  
  submitting.value = true
  
  const subtotal = checkoutData.value.subtotal || (checkoutData.value.totalPrice - checkoutData.value.deliveryFee)
  const originalPrice = subtotal + checkoutData.value.deliveryFee
  
  const orderData = {
    shopId: checkoutData.value.shopId,
    items: checkoutData.value.items,
    address: selectedAddress.value.address,
    name: selectedAddress.value.name,
    phone: selectedAddress.value.phone,
    totalPrice: checkoutData.value.totalPrice,
    deliveryFee: checkoutData.value.deliveryFee,
    originalPrice,
    discountAmount: checkoutData.value.discountAmount || 0,
    appliedPromotion: checkoutData.value.appliedPromotion
  }
  
  if (checkoutData.value.isGroupOrder) {
    orderData.isGroupOrder = true
    orderData.roomId = checkoutData.value.roomId
    orderData.groupParticipants = checkoutData.value.groupParticipants
    orderData.perPersonPrice = checkoutData.value.perPersonPrice
  }
  
  try {
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(orderData)
    })
    
    const result = await response.json()
    
    if (result.code === 200) {
      showToastMessage('下单成功！')
      setTimeout(() => {
        router.push(`/orders/${result.data.id}`)
      }, 1500)
    } else {
      showToastMessage(result.message || '下单失败')
      submitting.value = false
    }
  } catch (error) {
    console.error('提交订单失败:', error)
    showToastMessage('网络错误，请重试')
    submitting.value = false
  }
}

const goBack = () => {
  router.back()
}

onMounted(() => {
  const savedData = localStorage.getItem('checkoutData')
  if (savedData) {
    checkoutData.value = JSON.parse(savedData)
  }
  
  fetchAddresses()
})

onActivated(() => {
  const savedAddress = localStorage.getItem('selectedAddress')
  if (savedAddress) {
    selectedAddress.value = JSON.parse(savedAddress)
    localStorage.removeItem('selectedAddress')
  }
})
</script>

<style scoped>
.checkout-view {
  min-height: 100vh;
}

.address-display {
  cursor: pointer;
}

.address-display .address-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.address-display .address-name {
  font-size: 15px;
  font-weight: 600;
  color: #333;
}

.address-display .address-phone {
  font-size: 14px;
  color: #666;
}

.address-display .default-tag {
  background: linear-gradient(135deg, #ff6b35 0%, #ff9500 100%);
  color: white;
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 500;
}

.address-display .address-detail {
  font-size: 14px;
  color: #666;
  line-height: 1.5;
}

.address-empty {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 0;
  cursor: pointer;
}

.address-empty .empty-icon {
  font-size: 24px;
}

.address-empty .empty-text {
  flex: 1;
  color: #999;
  font-size: 14px;
}

.address-empty .arrow {
  color: #ccc;
  font-size: 14px;
}

.section {
  cursor: default;
}

.section-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.change-text {
  font-size: 13px;
  color: #ff6b35;
  font-weight: 400;
}
</style>
