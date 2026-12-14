# 冬日留影 · Merry Christmas

3D 圣诞树照片互动页面。支持旋转、散开、爱心形状、手势控制和查看照片。

线上:https://xuan2007623.github.io/winter-memories/

### 手势取照

1. 点击「手势」，允许摄像头访问，等待模型加载。镜头前只放一只手。
2. 伸出食指，其他三指收起，拇指与食指分开。移动光点，让想看的照片亮起金框。
3. 拇指和食指捏合片刻，取出照片。松开手指后仍可看大图，左右滑动或点击按钮翻页。
4. 张开手掌放回照片。先收手再张掌可让圣诞树散开，握拳聚合。收起食指后左右移手旋转。

圣诞树、散开和爱心三种形状都支持取照。关闭手势后仍可点击照片。

### 运行

使用 HTTPS 或本地 HTTP 服务访问，例如在该目录运行 `python -m http.server 8000 --bind 127.0.0.1` 后打开 http://127.0.0.1:8000/ 。首次开启手势时从本站按需加载模型和 WebAssembly 文件，摄像头画面和添加的照片都在当前浏览器内处理。刷新后恢复示例照片。

Three.js、Great Vibes 字体、MediaPipe Tasks Vision 0.10.22-rc.20250304 及[手势识别模型](https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task)的许可见仓库内对应的 license.txt 文件。
