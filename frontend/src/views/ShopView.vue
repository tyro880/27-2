<template>
  <div class="shop-view">
    <header class="header">
      <button class="back-btn" @click="goBack">← 返回</button>
      <span class="header-title">{{ shop?.name || '加载中...' }}</span>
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
        </div>
        <div class="cart-delivery">
          另需配送费 ¥{{ shop?.deliveryFee || 0 }}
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
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

const shop = ref(null)
const loading = ref(true)
const cartItems = ref([])
const showCartDropdown = ref(false)

const shopId = computed(() => parseInt(route.params.id))

const cartTotalCount = computed(() => {
  return cartItems.value.reduce((sum, item) => sum + item.count, 0)
})

const cartTotalPrice = computed(() => {
  return cartItems.value.reduce((sum, item) => sum + item.dish.price * item.count, 0)
})

const canCheckout = computed(() => {
  if (!shop.value) return false
  return cartTotalPrice.value >= shop.value.minOrder && cartTotalCount.value > 0
})

const checkoutButtonText = computed(() => {
  if (!shop.value) return '去结算'
  if (cartTotalCount.value === 0) return '¥' + shop.value.minOrder + '起送'
  if (cartTotalPrice.value < shop.value.minOrder) return '还差¥' + (shop.value.minOrder - cartTotalPrice.value).toFixed(1)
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
}

const removeFromCart = (dish) => {
  const existingItem = cartItems.value.find(i => i.dish.id === dish.id)
  if (existingItem) {
    existingItem.count--
    if (existingItem.count <= 0) {
      cartItems.value = cartItems.value.filter(i => i.dish.id !== dish.id)
      showCartDropdown.value = false
    }
  }
}

const clearCart = () => {
  cartItems.value = []
  showCartDropdown.value = false
}

const toggleCartDropdown = () => {
  if (cartTotalCount.value > 0) {
    showCartDropdown.value = !showCartDropdown.value
  }
}

const goBack = () => {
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

const goToCheckout = () => {
  if (!canCheckout.value) return
  
  const subtotal = cartTotalPrice.value
  const deliveryFee = shop.value.deliveryFee
  const { discount, promotion } = calculatePromotion(subtotal)
  const totalPrice = Math.max(0, subtotal + deliveryFee - discount)
  
  const checkoutData = {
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

watch(shopId, () => {
  fetchShop()
  cartItems.value = []
  showCartDropdown.value = false
})

onMounted(() => {
  fetchShop()
})
</script>
