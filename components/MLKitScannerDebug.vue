<template>
    <div v-if="showDebug" class="debug-panel">
        <h3>ML Kit Scanner 调试信息</h3>
        <div class="debug-info">
            <p><strong>支持状态:</strong> {{ debugInfo.supported }}</p>
            <p><strong>权限状态:</strong> {{ debugInfo.permissionStatus }}</p>
            <p><strong>相机状态:</strong> {{ debugInfo.cameraStatus }}</p>
            <p><strong>视频元素:</strong> {{ debugInfo.videoElementReady ? '就绪' : '未就绪' }}</p>
            <p><strong>监听器状态:</strong> {{ debugInfo.listenerActive ? '活跃' : '未激活' }}</p>
            <p><strong>最后错误:</strong> {{ debugInfo.lastError || '无' }}</p>
            <p><strong>扫描次数:</strong> {{ debugInfo.scanCount }}</p>
        </div>
        <div class="debug-actions">
            <button @click="checkPermissions">检查权限</button>
            <button @click="checkSupport">检查支持</button>
            <button @click="forceRestart">强制重启扫描</button>
            <button @click="showDebug = false">隐藏调试</button>
        </div>
    </div>
    <button v-else @click="showDebug = true" class="debug-toggle">显示调试</button>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { BarcodeScanner } from '@capacitor-mlkit/barcode-scanning';

const showDebug = ref(false);
const debugInfo = reactive({
    supported: '检查中...',
    permissionStatus: '检查中...',
    cameraStatus: '未知',
    videoElementReady: false,
    listenerActive: false,
    lastError: '',
    scanCount: 0
});

// 检查ML Kit支持状态
const checkSupport = async () => {
    try {
        const { supported } = await BarcodeScanner.isSupported();
        debugInfo.supported = supported ? '支持' : '不支持';
    } catch (error: any) {
        debugInfo.supported = `错误: ${error.message}`;
    }
};

// 检查权限状态
const checkPermissions = async () => {
    try {
        const { camera } = await BarcodeScanner.checkPermissions();
        debugInfo.permissionStatus = camera;
    } catch (error: any) {
        debugInfo.permissionStatus = `错误: ${error.message}`;
    }
};

// 强制重启扫描
const forceRestart = () => {
    // 发送自定义事件让父组件处理重启
    window.dispatchEvent(new CustomEvent('mlkit-scanner-restart'));
};

// 更新调试信息
const updateDebugInfo = (key: string, value: any) => {
    (debugInfo as any)[key] = value;
};

// 暴露方法给父组件
defineExpose({
    updateDebugInfo,
    showDebugPanel: () => showDebug.value = true
});

onMounted(async () => {
    await checkSupport();
    await checkPermissions();
});
</script>

<style scoped>
.debug-panel {
    position: fixed;
    top: 10px;
    right: 10px;
    background: rgba(0, 0, 0, 0.8);
    color: white;
    padding: 15px;
    border-radius: 8px;
    z-index: 9999;
    max-width: 300px;
    font-size: 12px;
}

.debug-info p {
    margin: 5px 0;
    line-height: 1.4;
}

.debug-actions {
    margin-top: 10px;
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
}

.debug-actions button {
    padding: 4px 8px;
    font-size: 10px;
    background: #007bff;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
}

.debug-actions button:hover {
    background: #0056b3;
}

.debug-toggle {
    position: fixed;
    top: 10px;
    right: 10px;
    padding: 5px 10px;
    font-size: 12px;
    background: #007bff;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    z-index: 9999;
}
</style>