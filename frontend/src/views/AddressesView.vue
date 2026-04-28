<template>
  <div class="addresses-view page-container">
    <header class="header">
      <button class="back-btn" @click="goBack">← 返回</button>
      <span class="header-title">收货地址</span>
      <button class="add-btn-header" @click="openAddModal">+ 新增</button>
    </header>
    
    <div v-if="loading" class="loading">加载中...</div>
    
    <div v-else-if="addresses.length === 0" class="empty-state">
      <span class="empty-icon">📍</span>
      <span class="empty-text">暂无收货地址</span>
      <button class="add-empty-btn" @click="openAddModal">添加地址</button>
    </div>
    
    <div v-else>
      <div 
        v-for="address in addresses" 
        :key="address.id" 
        class="address-card"
        :class="{ selected: selectedAddressId === address.id }"
      >
        <div class="address-main" @click="selectAddress(address)">
          <div class="address-header">
            <span class="address-name">{{ address.name }}</span>
            <span class="address-phone">{{ address.phone }}</span>
            <span v-if="address.isDefault" class="default-tag">默认</span>
          </div>
          <div class="address-detail">{{ address.address }}</div>
        </div>
        <div class="address-actions">
          <button class="action-btn" @click="setDefault(address)">
            {{ address.isDefault ? '已默认' : '设默认' }}
          </button>
          <button class="action-btn" @click="openEditModal(address)">编辑</button>
          <button class="action-btn delete" @click="deleteAddress(address)">删除</button>
        </div>
      </div>
    </div>
    
    <div v-if="showModal" class="modal-mask" @click="closeModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <span class="modal-title">{{ isEdit ? '编辑地址' : '新增地址' }}</span>
          <button class="modal-close" @click="closeModal">×</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">收货人</label>
            <input 
              v-model="form.name" 
              type="text" 
              placeholder="请输入收货人姓名" 
              class="form-input"
            />
          </div>
          <div class="form-group">
            <label class="form-label">联系电话</label>
            <input 
              v-model="form.phone" 
              type="tel" 
              placeholder="请输入联系电话" 
              class="form-input"
            />
          </div>
          <div class="form-group">
            <label class="form-label">详细地址</label>
            <textarea 
              v-model="form.address" 
              placeholder="请输入详细收货地址" 
              class="form-textarea"
            ></textarea>
          </div>
          <div class="form-group">
            <label class="checkbox-label">
              <input 
                type="checkbox" 
                v-model="form.isDefault"
                class="checkbox-input"
              />
              设为默认地址
            </label>
          </div>
        </div>
        <div class="modal-footer">
          <button class="modal-cancel" @click="closeModal">取消</button>
          <button class="modal-confirm" :disabled="!canSave || submitting" @click="saveAddress">
            {{ submitting ? '保存中...' : '保存' }}
          </button>
        </div>
      </div>
    </div>
    
    <div v-if="showToast" class="toast">{{ toastMessage }}</div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'

const router = useRouter()
const route = useRoute()

const addresses = ref([])
const loading = ref(true)
const showModal = ref(false)
const isEdit = ref(false)
const editAddressId = ref(null)
const selectedAddressId = ref(null)
const submitting = ref(false)
const showToast = ref(false)
const toastMessage = ref('')

const form = ref({
  name: '',
  phone: '',
  address: '',
  isDefault: false
})

const canSave = computed(() => {
  return form.value.name && form.value.phone && form.value.address
})

const showToastMessage = (message) => {
  toastMessage.value = message
  showToast.value = true
  setTimeout(() => {
    showToast.value = false
  }, 2000)
}

const fetchAddresses = async () => {
  loading.value = true
  try {
    const response = await fetch('/api/addresses')
    const result = await response.json()
    if (result.code === 200) {
      addresses.value = result.data
      if (addresses.value.length === 0) {
        form.value.isDefault = true
      }
    }
  } catch (error) {
    console.error('获取地址列表失败:', error)
    showToastMessage('获取地址失败')
  } finally {
    loading.value = false
  }
}

const goBack = () => {
  router.back()
}

const selectAddress = (address) => {
  const selectMode = route.query.select === 'true'
  if (selectMode) {
    localStorage.setItem('selectedAddress', JSON.stringify(address))
    router.back()
  }
}

const openAddModal = () => {
  isEdit.value = false
  editAddressId.value = null
  form.value = {
    name: '',
    phone: '',
    address: '',
    isDefault: addresses.value.length === 0
  }
  showModal.value = true
}

const openEditModal = (address) => {
  isEdit.value = true
  editAddressId.value = address.id
  form.value = {
    name: address.name,
    phone: address.phone,
    address: address.address,
    isDefault: address.isDefault
  }
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
  isEdit.value = false
  editAddressId.value = null
  form.value = {
    name: '',
    phone: '',
    address: '',
    isDefault: false
  }
}

const saveAddress = async () => {
  if (!canSave.value || submitting.value) return
  
  submitting.value = true
  
  try {
    let response
    if (isEdit.value) {
      response = await fetch(`/api/addresses/${editAddressId.value}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(form.value)
      })
    } else {
      response = await fetch('/api/addresses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(form.value)
      })
    }
    
    const result = await response.json()
    
    if (result.code === 200) {
      showToastMessage(isEdit.value ? '修改成功' : '添加成功')
      closeModal()
      fetchAddresses()
    } else {
      showToastMessage(result.message || '保存失败')
    }
  } catch (error) {
    console.error('保存地址失败:', error)
    showToastMessage('网络错误，请重试')
  } finally {
    submitting.value = false
  }
}

const setDefault = async (address) => {
  if (address.isDefault) return
  
  try {
    const response = await fetch(`/api/addresses/${address.id}/default`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      }
    })
    
    const result = await response.json()
    
    if (result.code === 200) {
      showToastMessage('已设为默认地址')
      fetchAddresses()
    } else {
      showToastMessage('设置失败')
    }
  } catch (error) {
    console.error('设置默认地址失败:', error)
    showToastMessage('网络错误，请重试')
  }
}

const deleteAddress = async (address) => {
  if (!confirm('确定要删除这个地址吗？')) return
  
  try {
    const response = await fetch(`/api/addresses/${address.id}`, {
      method: 'DELETE'
    })
    
    const result = await response.json()
    
    if (result.code === 200) {
      showToastMessage('删除成功')
      fetchAddresses()
    } else {
      showToastMessage('删除失败')
    }
  } catch (error) {
    console.error('删除地址失败:', error)
    showToastMessage('网络错误，请重试')
  }
}

onMounted(() => {
  fetchAddresses()
})
</script>

<style scoped>
.addresses-view {
  min-height: 100vh;
}

.add-btn-header {
  color: white;
  font-size: 14px;
  font-weight: 500;
  padding: 4px 8px;
  margin-right: -8px;
}

.add-empty-btn {
  margin-top: 16px;
  padding: 10px 32px;
  background: linear-gradient(135deg, #ff6b35 0%, #ff9500 100%);
  color: white;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 500;
}

.address-card {
  background: white;
  margin: 12px;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  border: 2px solid transparent;
  transition: border-color 0.2s;
}

.address-card.selected {
  border-color: #ff6b35;
}

.address-main {
  cursor: pointer;
}

.address-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.address-name {
  font-size: 15px;
  font-weight: 600;
  color: #333;
}

.address-phone {
  font-size: 14px;
  color: #666;
}

.default-tag {
  background: linear-gradient(135deg, #ff6b35 0%, #ff9500 100%);
  color: white;
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 500;
}

.address-detail {
  font-size: 14px;
  color: #666;
  line-height: 1.5;
}

.address-actions {
  display: flex;
  justify-content: flex-end;
  gap: 16px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #f0f0f0;
}

.action-btn {
  font-size: 13px;
  color: #666;
  padding: 4px 8px;
  transition: color 0.2s;
}

.action-btn:hover {
  color: #ff6b35;
}

.action-btn.delete {
  color: #ff3b30;
}

.modal-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

@media (min-width: 480px) {
  .modal-mask {
    left: 50%;
    transform: translateX(-50%);
    width: 480px;
  }
}

.modal-content {
  width: 90%;
  max-width: 400px;
  background: white;
  border-radius: 16px;
  overflow: hidden;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #f0f0f0;
}

.modal-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.modal-close {
  font-size: 24px;
  color: #999;
  line-height: 1;
  padding: 0 8px;
  margin-right: -8px;
}

.modal-body {
  padding: 20px;
  overflow-y: auto;
}

.modal-footer {
  display: flex;
  padding: 16px 20px;
  border-top: 1px solid #f0f0f0;
  gap: 12px;
}

.modal-cancel {
  flex: 1;
  height: 44px;
  border-radius: 22px;
  font-size: 15px;
  font-weight: 500;
  background: #f5f5f5;
  color: #666;
}

.modal-confirm {
  flex: 1;
  height: 44px;
  border-radius: 22px;
  font-size: 15px;
  font-weight: 500;
  background: linear-gradient(135deg, #ff6b35 0%, #ff9500 100%);
  color: white;
  transition: all 0.2s;
}

.modal-confirm:disabled {
  background: #ddd;
  cursor: not-allowed;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: #333;
  cursor: pointer;
}

.checkbox-input {
  width: 18px;
  height: 18px;
  accent-color: #ff6b35;
}
</style>
