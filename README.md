# shop_cascade_selector

固定尺寸（300 × 54）的级联多选筛选器组件，基于 **Vue 3 + Element Plus**。Demo 中包含两个使用场景：

- **场馆 / 楼层筛选**：父子联动 + 子节点两列布局 + 同名楼层用 `场馆 / 楼层` 区分。
- **商铺类别筛选**：父子联动 + 每项右侧显示商铺数量徽标 + 子标签全局唯一，无需父级前缀。

## 功能特性

- **父子联动**：勾选父节点自动勾选全部子节点；取消最后一个子节点会取消父节点。基于 `el-tree` 默认行为。
- **多选 + 任意节点可选**：父级、子级都能独立勾选。
- **300 × 54 固定尺寸**：触发框宽高锁死，不会随选中数量撑开。
- **超出折叠**：左→右测量选中标签的真实宽度，能放下的全部渲染，剩余部分用 `+N` 徽标聚合，徽标悬浮 tooltip 显示完整列表。
- **父级折叠展示**：当一个父节点的全部子节点都被选中，触发框里只显示一个父级标签。
- **可移除标签**：每个标签右侧 × 一键取消选中（父级标签会同时取消其全部子节点）。

## 技术栈

- Vue 3 (`<script setup>`)
- Vite 5
- Element Plus 2.7
- `@element-plus/icons-vue`

## 运行

```bash
npm install
npm run dev
```

打开终端打印的本地 URL（默认 http://localhost:5173/）。

构建：

```bash
npm run build
npm run preview
```

## 组件 API：`CascadeFilter`

| Prop                   | 类型      | 默认值                  | 说明 |
| ---------------------- | --------- | ----------------------- | ---- |
| `modelValue`           | `Array`   | `[]`                    | 选中的 `value` 数组（含被整选的父节点 value），支持 `v-model`。 |
| `data`                 | `Array`   | `venueTree`             | 树形数据，节点结构见下方。 |
| `placeholder`          | `String`  | `'Select venue / floor'`| 空选时显示的占位文本。 |
| `gridColumns`          | `Number`  | `1`                     | 设为 `2` 时把顶层节点的直接子节点改为两列网格布局（用于楼层这种短标签场景）。 |
| `prefixChipWithParent` | `Boolean` | `true`                  | 控制标签是否带父级前缀。子标签在全树中**有重名**时设为 `true`（如多个场馆都有 `2F`），全局**唯一**时设为 `false`。 |

事件：

- `update:modelValue(keys: string[])` — 每次勾选状态变化时触发。

### 节点数据结构

```js
{
  value: 'unique-id',   // 必填，唯一标识
  label: '显示文本',    // 必填
  count: 32,            // 可选；存在时在节点行右侧渲染计数徽标
  children: [ /* 同上 */ ]
}
```

## 示例

```vue
<script setup>
import { ref } from 'vue';
import CascadeFilter from './components/CascadeFilter.vue';
import { venueTree } from './data/venues.js';
import { shopCategories } from './data/categories.js';

const venues = ref([]);
const categories = ref([]);
</script>

<template>
  <div class="filters">
    <!-- 场馆 / 楼层：两列布局，标签带父级前缀 -->
    <CascadeFilter
      v-model="venues"
      :data="venueTree"
      :grid-columns="2"
      placeholder="Select venue / floor"
    />

    <!-- 商铺类别：单列，标签不带父级前缀 -->
    <CascadeFilter
      v-model="categories"
      :data="shopCategories"
      :prefix-chip-with-parent="false"
      placeholder="Select category"
    />
  </div>
</template>
```

## 示例数据

**场馆 / 楼层**（`src/data/venues.js`）：

- Empire Center → 2F / 1F / UGF / GF
- Tsim Sha Tsui Center → 2F / 1F / UGF / GF

**商铺类别**（`src/data/categories.js`）：

- 全部店铺 (70)
  - 时装 (32)
  - 身心健康 (8)
  - 便利店 (12)
  - 电子产品 (15)
  - 影院 (3)

## 项目结构

```
shop_cascade_selector/
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── main.js
    ├── App.vue                       # Demo 页：并排展示两个筛选框
    ├── components/
    │   └── CascadeFilter.vue         # 级联多选组件
    └── data/
        ├── venues.js                 # 场馆 / 楼层 示例数据
        └── categories.js             # 商铺类别 示例数据
```

## 关键实现说明

- **父级折叠展示**：`el-tree.getCheckedKeys()` 返回的数组里同时包含被整选的父节点和其子节点。组件遍历这些 key，跳过「父节点也在选中集合里」的子节点 —— 等价于 Ant Design 的 `SHOW_PARENT`。
- **超出折叠的宽度测量**：为了精确按真实文字宽度折叠，组件在屏幕外（`left: -9999px`）渲染一份隐藏的标签行，按 `offsetWidth` 累加左→右判定能塞下几个；剩余进 `hiddenItems`，渲染成 `+N`。`ResizeObserver` 监听触发框宽度变化时重新计算。
- **打开时同步勾选状态**：组件外部修改 `modelValue` 时，下次 popover 打开会调用 `setCheckedKeys` 把 `el-tree` 状态同步过来。运行期间 `el-tree` 自己是真相源。
