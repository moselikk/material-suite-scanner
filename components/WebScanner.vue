<template>
    <div class="web-scanner-container">
        <video ref="videoEl" class="scanner-video" muted autoplay playsinline></video>
        <canvas ref="canvasEl" class="scanner-overlay"></canvas>
        <div v-if="error" class="error-message">
            {{ error }}
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { scanImageData, type ZBarSymbol, setModuleArgs } from '@undecaf/zbar-wasm';
import type { ScanResult } from '../types';

setModuleArgs({
    /**
     * This function must return the URL or path of the WASM file.
     * 
     * @param filename default WASM filename ('zbar.wasm')
     * @param directory default WASM directory (URL or directory of the current script)
     * @returns {string} URL or path of the WASM file
     */
    locateFile: (filename, directory) => {
        console.log(filename, directory);
        return '/zbar/zbar.wasm'
    }
})

const emit = defineEmits<{
    (e: 'scan', result: ScanResult): void;
}>();

const videoEl = ref<HTMLVideoElement | null>(null);
const canvasEl = ref<HTMLCanvasElement | null>(null);
const error = ref<string>('');

let animationFrameId: number | null = null;
let stream: MediaStream | null = null;

// 扫描并绘制
const scanAndDraw = async () => {
    if (videoEl.value && videoEl.value.readyState === videoEl.value.HAVE_ENOUGH_DATA && canvasEl.value) {
        const video = videoEl.value;
        const canvas = canvasEl.value;
        const ctx = canvas.getContext('2d');

        if (ctx) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

            try {
                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const symbols = await scanImageData(imageData);

                if (symbols.length > 0) {
                    // 清除上一帧的框
                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                    // 重新绘制视频帧
                    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

                    // 绘制定位框
                    symbols.forEach((symbol: ZBarSymbol) => {
                        const lastPoint = symbol.points[symbol.points.length - 1];
                        ctx.beginPath();
                        ctx.moveTo(lastPoint.x, lastPoint.y);
                        symbol.points.forEach((point: any) => ctx.lineTo(point.x, point.y));
                        ctx.lineWidth = 3;
                        ctx.strokeStyle = '#00e00090';
                        ctx.stroke();
                        ctx.closePath();
                    });

                    const resultValue = symbols[0].decode('UTF-8');
                    emit('scan', { success: true, result: resultValue });
                }
            } catch (e) {
                console.error('ZBar扫描出错:', e);
            }
        }
    }
    animationFrameId = requestAnimationFrame(scanAndDraw);
};

// 启动摄像头
const startCamera = async () => {
    try {
        const constraints: MediaStreamConstraints = {
            audio: false,
            video: {
                width: { ideal: 1280 },
                height: { ideal: 720 },
                // 优先尝试后置摄像头 (ideal)，如果失败，浏览器会自动尝试其他摄像头
                facingMode: { ideal: 'environment' },
            },
        };

        stream = await navigator.mediaDevices.getUserMedia(constraints);
        if (videoEl.value) {
            videoEl.value.srcObject = stream;
            // 等待视频开始播放以获取正确的尺寸
            videoEl.value.onloadedmetadata = () => {
                animationFrameId = requestAnimationFrame(scanAndDraw);
            };
        }
    } catch (err: any) {
        error.value = `无法访问摄像头: ${err.message}`;
        console.error('摄像头访问失败:', err);
        emit('scan', { success: false, error: error.value });
    }
};

// 停止摄像头
const stopCamera = () => {
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
    }
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
    }
};

onMounted(() => {
    startCamera();
});

onUnmounted(() => {
    stopCamera();
});
</script>

<style scoped>
.web-scanner-container {
    position: relative;
    width: 100%;
    overflow: hidden;
    background-color: #000;
}

.scanner-video {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.scanner-overlay {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    /* 保持与视频一致的缩放 */
}

.error-message {
    position: absolute;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    background-color: rgba(0, 0, 0, 0.7);
    color: white;
    padding: 8px 16px;
    border-radius: 4px;
    z-index: 10;
}
</style>
