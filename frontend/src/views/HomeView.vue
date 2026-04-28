<template>
  <div class="home-view">
    <header class="header">
      <span class="header-title">附近商家</span>
    </header>
    
    <div class="search-bar">
      <div class="search-input-wrapper">
        <span class="search-icon">🔍</span>
        <input 
          v-model="searchKeyword" 
          type="text" 
          placeholder="搜索商家或菜品" 
          class="search-input"
        />
      </div>
    </div>
    
    <div class="home-content">
      <div v-if="loading" class="loading">加载中...</div>
      
      <div v-else-if="filteredShops.length === 0" class="empty-state">
        <span class="empty-icon">🏪</span>
        <span class="empty-text">暂无可用商家</span>
      </div>
      
      <div v-else>
        <div 
          v-for="shop in filteredShops" 
          :key="shop.id" 
          class="shop-card"
          @click="goToShop(shop.id)"
        >
          <img :src="shop.logo" :alt="shop.name" class="shop-logo" />
          <div class="shop-info">
            <div class="shop-name">{{ shop.name }}</div>
            <div class="shop-rating">
              <span class="star">★</span>
              <span class="rating-text">{{ shop.rating }}</span>
            </div>
            <div class="shop-tags">
              <span v-for="tag in shop.tags" :key="tag" class="tag">{{ tag }}</span>
            </div>
            <div class="shop-delivery">
              <span class="delivery-item">⏱ {{ shop.deliveryTime }}</span>
              <span class="delivery-item">
                ¥{{ shop.deliveryFee }}配送 · 起送¥{{ shop.minOrder }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const shops = ref([])
const loading = ref(true)
const searchKeyword = ref('')

const filteredShops = computed(() => {
  if (!searchKeyword.value) return shops.value
  const keyword = searchKeyword.value.toLowerCase()
  return shops.value.filter(shop => 
    shop.name.toLowerCase().includes(keyword) ||
    shop.tags.some(tag => tag.toLowerCase().includes(keyword))
  )
})

const fetchShops = async () => {
  try {
    const response = await fetch('/api/shops')
    const result = await response.json()
    if (result.code === 200) {
      shops.value = result.data
    }
  } catch (error) {
    console.error('获取商家列表失败:', error)
  } finally {
    loading.value = false
  }
}

const goToShop = (shopId) => {
  router.push(`/shop/${shopId}`)
}

onMounted(() => {
  fetchShops()
})
</script>
