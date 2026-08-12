# 小狗踢足球

一个使用 **pnpm + Vite + Three.js** 构建的响应式 3D 互动页面。

## 特性

- 🐶  procedurally 生成的可爱小狗，带有自然毛发质感、活泼表情与动态尾巴
- ⚽  标准黑白五边形拼接样式的足球
- 🌱  草地使用程序纹理 + instanced grass blades，避免塑料感与单调
- ☀️  柔和阳光、阴影与补光，无雾化，远景干净
- 🖱️  支持鼠标 / 触摸拖拽旋转（OrbitControls）
- 📱  响应式布局，移动端文本与模型不重叠

## 本地开发

```bash
pnpm install
pnpm run dev
```

## 生产构建

```bash
pnpm run build
```

构建产物输出到 `dist/` 目录。

## 技术栈

- [Three.js](https://threejs.org/)
- [Vite](https://vitejs.dev/)
- [pnpm](https://pnpm.io/)
