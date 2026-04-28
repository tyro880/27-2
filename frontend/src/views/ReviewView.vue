<template>
  <div class="review-view page-container">
    <header class="header">
      <button class="back-btn" @click="goBack">← 返回</button>
      <span class="header-title">评价订单</span>
    </header>
    
    <div v-if="loading" class="loading">加载中...</div>
    
    <template v-else-if="order">
      <div class="order-info-section">
        <div class="shop-name">{{ order.shopName }}</div>
        <div class="order-id">订单 #{{ order.id }}</div>
      </div>
      
      <div class="rating-section">
        <div class="section-title">服务评分</div>
        <div class="stars-container">
          <span 
            v-for="star in 5" 
            :key="star" 
            class="star" 
            :class="{ active: star <= rating }"
            @click="setRating(star)"
          >
            ★
          </span>
        </div>
        <div class="rating-text">{{ ratingText }}</div>
      </div>
      
      <div class="content-section">
        <div class="section-title">评价内容</div>
        <textarea 
          v-model="content" 
          class="content-textarea" 
          placeholder="请输入您的评价内容（选填）"
          rows="5"
        ></textarea>
        <div class="char-count">{{ content.length }}/500</div>
      </div>
      
      <div class="action-section">
        <button class="submit-btn" @click="submitReview" :disabled="submitting || rating === 0">
          {{ submitting ? '提交中...' : '提交评价' }}
        </button>
      </div>
    </template>
    
    <div v-else class="empty-state">
      <span class="empty-icon">❌</span>
      <span class="empty-text">订单不存在</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

const order = ref(null)
const loading = ref(true)
const rating = ref(0)
const content = ref('')
const submitting = ref(false)

const ratingText = computed(() => {
  switch (rating.value) {
    case 1: return '非常差'
    case 2: return '较差'
    case 3: return '一般'
    case 4: return '满意'
    case 5: return '非常满意'
    default: return '请选择评分'
  }
})

const setRating = (star) => {
  rating.value = star
}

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

const submitReview = async () => {
  if (rating.value === 0) {
    alert('请选择评分')
    return
  }
  
  submitting.value = true
  try {
    const response = await fetch(`/api/orders/${route.params.id}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        rating: rating.value,
        content: content.value
      })
    })
    
    const result = await response.json()
    
    if (result.code === 200) {
      alert('评价提交成功！')
      router.push(`/orders/${route.params.id}`)
    } else {
      alert(result.message || '提交失败')
    }
  } catch (error) {
    console.error('提交评价失败:', error)
    alert('提交失败，请稍后重试')
  } finally {
    submitting.value = false
  }
}

const goBack = () => {
  router.back()
}

onMounted(() => {
  fetchOrderDetail()
})
</script>

<style scoped>
.review-view {
  padding-bottom: 80px;
}

.order-info-section {
  background: white;
  padding: 16px;
  margin: 16px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.shop-name {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin-bottom: 4px;
}

.order-id {
  font-size: 12px;
  color: #999;
}

.rating-section, .content-section {
  background: white;
  padding: 16px;
  margin: 0 16px 16px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.section-title {
  font-size: 15px;
  font-weight: 600;
  color: #333;
  margin-bottom: 12px;
}

.stars-container {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
}

.star {
  font-size: 32px;
  color: #e0e0e0;
  cursor: pointer;
  transition: color 0.2s;
}

.star.active {
  color: #ff9500;
}

.rating-text {
  font-size: 14px;
  color: #666;
  text-align: center;
}

.content-textarea {
  width: 100%;
  padding: 12px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  resize: none;
  outline: none;
  box-sizing: border-box;
}

.content-textarea:focus {
  border-color: #ff6b35;
}

.char-count {
  text-align: right;
  font-size: 12px;
  color: #999;
  margin-top: 4px;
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

.submit-btn {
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

.submit-btn:disabled {
  background: #e0e0e0;
  cursor: not-allowed;
}

.submit-btn:active:not(:disabled) {
  transform: scale(0.98);
}
</style>