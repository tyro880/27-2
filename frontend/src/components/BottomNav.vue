<template>
  <nav class="bottom-nav">
    <router-link to="/" class="nav-item" :class="{ active: isActive('home') }">
      <span class="nav-icon">🏠</span>
      <span>首页</span>
    </router-link>
    <router-link to="/orders" class="nav-item" :class="{ active: isActive('orders') }">
      <span class="nav-icon">📋</span>
      <span>订单</span>
    </router-link>
  </nav>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()

const isActive = (name) => computed(() => route.name === name)
</script>
