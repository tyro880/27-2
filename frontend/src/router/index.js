import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import ShopView from '../views/ShopView.vue'
import CheckoutView from '../views/CheckoutView.vue'
import OrdersView from '../views/OrdersView.vue'
import OrderDetailView from '../views/OrderDetailView.vue'
import ReviewView from '../views/ReviewView.vue'
import MerchantView from '../views/MerchantView.vue'
import RiderView from '../views/RiderView.vue'
import AddressesView from '../views/AddressesView.vue'

const routes = [
  {
    path: '/',
    name: 'home',
    component: HomeView
  },
  {
    path: '/shop/:id',
    name: 'shop',
    component: ShopView
  },
  {
    path: '/checkout',
    name: 'checkout',
    component: CheckoutView
  },
  {
    path: '/orders',
    name: 'orders',
    component: OrdersView
  },
  {
    path: '/orders/:id',
    name: 'order-detail',
    component: OrderDetailView
  },
  {
    path: '/orders/:id/review',
    name: 'order-review',
    component: ReviewView
  },
  {
    path: '/merchant',
    name: 'merchant',
    component: MerchantView
  },
  {
    path: '/rider',
    name: 'rider',
    component: RiderView
  },
  {
    path: '/addresses',
    name: 'addresses',
    component: AddressesView
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})

export default router
