<template>
    <div class="scanner-page barcode-scanner-modal">
        <!-- 摄像头预览 -->
        <video ref="videoElement" class="camera-preview"></video>

        <!-- 自定义UI可以放在这里，例如扫描框 -->
        <div class="scan-box"></div>
        <div class="controls">
            <button @click="toggleTorch">手电筒</button>
            <button @click="stopScan">停止扫描</button>
        </div>
        <div v-if="barcodeResult" class="result">
            扫描结果：{{ barcodeResult }}
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch } from 'vue';
import { BarcodeScanner, BarcodeFormat, LensFacing } from '@capacitor-mlkit/barcode-scanning';
import { Torch } from '@capawesome/capacitor-torch';

const videoElement = ref<HTMLVideoElement | null>(null);
const barcodeResult = ref<string | null>(null);
const isScanning = ref(false);
const debugInfo = ref({
    supported: '检查中...',
    permissionStatus: '检查中...',
    cameraStatus: '未知',
    videoElementReady: false,
    listenerActive: false,
    lastError: '',
    scanCount: 0,
    retryCount: 0
});
let listener: any = null;
let errorListener: any = null;

const emit = defineEmits<{
    (e: 'scan', result: { success: boolean; result?: string; error?: string; cancelled?: boolean }): void;
    (e: 'debug', info: any): void;
}>();

/**
 * 更新调试信息
 */
const updateDebugInfo = (key: string, value: any) => {
    debugInfo.value = { ...debugInfo.value, [key]: value };
    emit('debug', debugInfo.value);
};

/**
 * 检查设备支持情况
 */
const checkDeviceSupport = async (): Promise<boolean> => {
    try {
        const { supported } = await BarcodeScanner.isSupported();
        updateDebugInfo('supported', supported ? '支持' : '不支持');
        return supported;
    } catch (error: any) {
        updateDebugInfo('supported', `错误: ${error.message}`);
        return false;
    }
};

/**
 * 检查并请求权限
 */
const checkAndRequestPermissions = async (): Promise<boolean> => {
    try {
        const { camera } = await BarcodeScanner.checkPermissions();
        updateDebugInfo('permissionStatus', camera);

        if (camera !== 'granted') {
            const { camera: newCamera } = await BarcodeScanner.requestPermissions();
            updateDebugInfo('permissionStatus', newCamera);

            if (newCamera !== 'granted') {
                emit('scan', { success: false, error: '相机权限被拒绝' });
                return false;
            }
        }
        return true;
    } catch (error: any) {
        updateDebugInfo('permissionStatus', `错误: ${error.message}`);
        return false;
    }
};

/**
 * 开始扫描
 * 根据文档，startScan 会将摄像头视图置于 WebView 之后。
 * 我们需要通过 CSS 使 WebView 背景透明，并隐藏其他UI元素。
 */
const startScan = async (retry = false) => {
    if (isScanning.value && !retry) return;

    if (!videoElement.value) {
        console.error("Video element not found");
        updateDebugInfo('lastError', '视频元素未找到');
        emit('scan', { success: false, error: '视频元素未找到' });
        return;
    }

    try {
        isScanning.value = true;
        updateDebugInfo('cameraStatus', '初始化中...');

        // 1. 检查设备支持
        const supported = await checkDeviceSupport();
        if (!supported) {
            updateDebugInfo('lastError', '设备不支持ML Kit');
            emit('scan', { success: false, error: '设备不支持ML Kit条码扫描' });
            isScanning.value = false;
            return;
        }

        // 2. 检查权限
        const hasPermission = await checkAndRequestPermissions();
        if (!hasPermission) {
            isScanning.value = false;
            return;
        }

        // 3. 清理之前的监听器
        if (listener) {
            await listener.remove();
            listener = null;
        }
        if (errorListener) {
            await errorListener.remove();
            errorListener = null;
        }

        // 4. 根据官方文档，启动扫描时需要隐藏其他UI元素
        document.body.classList.add('barcode-scanner-active');
        updateDebugInfo('videoElementReady', true);

        // 5. 添加条码扫描监听器
        listener = await BarcodeScanner.addListener('barcodesScanned', async event => {
            if (event.barcodes.length > 0) {
                const result = event.barcodes.map(b => b.displayValue || b.rawValue).join(', ');
                barcodeResult.value = result;
                updateDebugInfo('scanCount', debugInfo.value.scanCount + 1);
                updateDebugInfo('listenerActive', true);
                emit('scan', { success: true, result });
            }
        });

        // 6. 添加扫描错误监听器
        errorListener = await BarcodeScanner.addListener('scanError', async event => {
            console.error("扫描错误:", event.message);
            updateDebugInfo('lastError', event.message);
            updateDebugInfo('listenerActive', false);
            emit('scan', { success: false, error: `扫描错误: ${event.message}` });

            // 自动重试机制
            if (debugInfo.value.retryCount < 3) {
                updateDebugInfo('retryCount', debugInfo.value.retryCount + 1);
                setTimeout(() => startScan(true), 1000);
            }
        });

        // 7. 确保视频元素已连接到DOM
        await new Promise(resolve => setTimeout(resolve, 200));

        // 8. 启动扫描，使用自定义 videoElement
        console.log("启动ML Kit扫描...");
        updateDebugInfo('cameraStatus', '启动中...');

        await BarcodeScanner.startScan({
            formats: [BarcodeFormat.QrCode, BarcodeFormat.Code128],
            lensFacing: LensFacing.Back,
            videoElement: videoElement.value // 在 Web 上显示摄像头预览
        });

        console.log("ML Kit扫描已启动");
        updateDebugInfo('cameraStatus', '运行中');
        updateDebugInfo('lastError', '');
        updateDebugInfo('retryCount', 0);

    } catch (error: any) {
        console.error("启动扫描失败", error);
        let errorMessage = error.message || '启动扫描失败';

        // 处理特定错误
        if (errorMessage.includes('camera') || errorMessage.includes('permission')) {
            errorMessage = '相机权限问题: ' + errorMessage;
        } else if (errorMessage.includes('sensor') || errorMessage.includes('hardware')) {
            errorMessage = '相机硬件问题: ' + errorMessage;
        }

        updateDebugInfo('lastError', errorMessage);
        updateDebugInfo('cameraStatus', '错误');
        emit('scan', { success: false, error: errorMessage });
        stopScan(); // 启动失败时也需要清理
    }
};

/**
 * 停止扫描
 */
const stopScan = async () => {
    try {
        isScanning.value = false;
        updateDebugInfo('cameraStatus', '停止中...');

        // 停止摄像头预览
        await BarcodeScanner.stopScan();
    } catch (error) {
        console.error("停止扫描时出错", error);
        updateDebugInfo('lastError', `停止错误: ${error}`);
    }

    // 移除监听器
    if (listener) {
        await listener.remove();
        listener = null;
    }
    if (errorListener) {
        await errorListener.remove();
        errorListener = null;
    }

    // 作为保险措施，移除所有监听
    try {
        await BarcodeScanner.removeAllListeners();
    } catch (error) {
        console.warn("移除所有监听器时出错:", error);
    }

    updateDebugInfo('listenerActive', false);
    updateDebugInfo('videoElementReady', false);
    updateDebugInfo('cameraStatus', '已停止');

    // 恢复其他UI元素的显示
    document.body.classList.remove('barcode-scanner-active');
};

/**
 * 外部调用的停止方法
 */
const stop = () => {
    stopScan().then(() => {
        emit('scan', { success: false, cancelled: true, error: '扫描已停止' });
    });
};

/**
 * 切换手电筒
 */
const toggleTorch = async () => {
    try {
        await Torch.toggle();
    } catch (error) {
        console.error("切换手电筒失败", error);
    }
};

// 监听视频元素引用
watch(videoElement, (newVal) => {
    updateDebugInfo('videoElementReady', !!newVal);
});

onMounted(async () => {
    // 初始化调试信息
    updateDebugInfo('videoElementReady', !!videoElement.value);

    // 等待视频元素完全加载
    await new Promise(resolve => setTimeout(resolve, 500));

    // 检查权限等准备工作可以在这里添加
    try {
        // 先检查ML Kit支持情况
        const supported = await checkDeviceSupport();
        if (!supported) {
            emit('scan', { success: false, error: '设备不支持ML Kit条码扫描' });
            return;
        }

        const hasPermission = await checkAndRequestPermissions();
        if (!hasPermission) {
            return;
        }

        // 确保视频元素已正确引用
        if (!videoElement.value) {
            console.warn("视频元素尚未准备好，等待重试...");
            await new Promise(resolve => setTimeout(resolve, 500));

            // 再次检查
            if (!videoElement.value) {
                updateDebugInfo('lastError', '视频元素初始化超时');
                emit('scan', { success: false, error: '视频元素初始化失败' });
                return;
            }
        }

        startScan();
    } catch (error: any) {
        console.error("组件挂载时出错:", error);
        updateDebugInfo('lastError', `挂载错误: ${error.message}`);
        emit('scan', {
            success: false,
            error: `初始化失败: ${error.message || '未知错误'}`
        });
    }
});

onBeforeUnmount(() => {
    // 确保组件卸载时停止扫描并清理资源
    stopScan();

    // 确保移除body类，防止组件卸载后UI仍然被隐藏
    document.body.classList.remove('barcode-scanner-active');
});

// 暴露 stop 方法给父组件
defineExpose({
    stop: () => stopScan(),
    start: () => startScan(),
    getDebugInfo: () => debugInfo.value
});
</script>

<style scoped>
.scanner-page {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: 1000;
    /* 确保在最上层 */
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    background: #000;
    /* 黑色背景确保视频元素可见 */
}

.camera-preview {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    /* 确保视频填充整个容器 */
    z-index: 1;
    /* 置于底层 */
}

.scan-box {
    width: 80vw;
    height: 80vw;
    max-width: 400px;
    max-height: 400px;
    border: 2px solid rgba(255, 255, 255, 0.7);
    border-radius: 8px;
    position: relative;
    z-index: 2;
    /* 置于视频之上 */
}

.controls {
    position: absolute;
    bottom: 50px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    gap: 20px;
    z-index: 3;
    /* 置于最上层 */
}

button {
    padding: 12px 24px;
    font-size: 16px;
    background: rgba(255, 255, 255, 0.8);
    color: #333;
    border: none;
    border-radius: 8px;
    cursor: pointer;
}

.result {
    position: absolute;
    top: 40px;
    left: 50%;
    transform: translateX(-50%);
    color: #0f0;
    font-size: 18px;
    background: rgba(0, 0, 0, 0.6);
    padding: 8px 16px;
    border-radius: 6px;
    z-index: 3;
    /* 置于最上层 */
}
</style>