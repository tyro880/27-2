<template>
  <div id="app">
    <router-view />
    <BottomNav v-if="showBottomNav" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import BottomNav from './components/BottomNav.vue'

const route = useRoute()

const showBottomNav = computed(() => {
  return ['home', 'orders'].includes(route.name)
})
</script>

<style>
#app {
  min-height: 100vh;
}
</style>
