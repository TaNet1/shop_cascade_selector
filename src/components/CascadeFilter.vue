<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { CaretBottom } from '@element-plus/icons-vue';
import { venueTree as defaultData } from '../data/venues.js';

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  data: { type: Array, default: () => defaultData },
  placeholder: { type: String, default: 'Select venue / floor' },
  gridColumns: { type: Number, default: 1 },
  // When true, a leaf chip is prefixed with its parent label (e.g. "Empire Center / 2F")
  // to disambiguate duplicate child labels. Set false when child labels are globally unique.
  prefixChipWithParent: { type: Boolean, default: true },
});

const popoverWidth = computed(() => (props.gridColumns === 2 ? 320 : 280));
const emit = defineEmits(['update:modelValue']);

const wrapperRef = ref(null);
const measureRowRef = ref(null);
const treeRef = ref(null);
const popoverVisible = ref(false);

const nodeMap = computed(() => {
  const map = new Map();
  const walk = (nodes) => {
    for (const n of nodes) {
      map.set(n.value, n);
      if (n.children) walk(n.children);
    }
  };
  walk(props.data);
  return map;
});

const parentMap = computed(() => {
  const map = new Map();
  const walk = (nodes, parent = null) => {
    for (const n of nodes) {
      map.set(n.value, parent);
      if (n.children) walk(n.children, n);
    }
  };
  walk(props.data);
  return map;
});

const checkedSet = computed(() => new Set(props.modelValue));

// Collapse rule: when a parent is fully checked, el-tree includes that parent's
// key in getCheckedKeys() alongside its children. We hide any node whose parent
// is also in the checked set, so a fully-selected venue shows one parent chip.
const displayItems = computed(() => {
  const items = [];
  for (const key of props.modelValue) {
    const node = nodeMap.value.get(key);
    if (!node) continue;
    const parent = parentMap.value.get(key);
    if (parent && checkedSet.value.has(parent.value)) continue;
    items.push(node);
  }
  return items;
});

function chipLabel(node) {
  if (!props.prefixChipWithParent) return node.label;
  const parent = parentMap.value.get(node.value);
  if (parent && !checkedSet.value.has(parent.value)) {
    return `${parent.label} / ${node.label}`;
  }
  return node.label;
}

function onCheck(_node, state) {
  emit('update:modelValue', state?.checkedKeys ?? []);
}

function syncTreeFromModel() {
  if (treeRef.value) treeRef.value.setCheckedKeys(props.modelValue || [], false);
}

watch(popoverVisible, (v) => {
  if (v) nextTick(syncTreeFromModel);
});

const visibleCount = ref(0);
const GAP = 4;
const RESERVED_FOR_BADGE = 44;
const RESERVED_FOR_CARET = 24;
const WRAPPER_PADDING_X = 16;

function recomputeOverflow() {
  if (!wrapperRef.value || !measureRowRef.value) return;
  const items = displayItems.value;
  if (items.length === 0) {
    visibleCount.value = 0;
    return;
  }
  const wrapperWidth = wrapperRef.value.clientWidth;
  const available = wrapperWidth - WRAPPER_PADDING_X - RESERVED_FOR_CARET;
  const chipEls = measureRowRef.value.querySelectorAll('.measure-chip');

  let totalAll = 0;
  chipEls.forEach((el, i) => {
    totalAll += el.offsetWidth + (i > 0 ? GAP : 0);
  });
  if (totalAll <= available) {
    visibleCount.value = items.length;
    return;
  }

  const availableWithBadge = available - RESERVED_FOR_BADGE;
  let used = 0;
  let count = 0;
  for (let i = 0; i < chipEls.length; i++) {
    const w = chipEls[i].offsetWidth + (i > 0 ? GAP : 0);
    if (used + w > availableWithBadge) break;
    used += w;
    count++;
  }
  visibleCount.value = Math.max(count, 1);
}

const visibleItems = computed(() => displayItems.value.slice(0, visibleCount.value));
const hiddenItems = computed(() => displayItems.value.slice(visibleCount.value));
const hiddenLabels = computed(() => hiddenItems.value.map(chipLabel).join(', '));

watch(displayItems, () => nextTick(recomputeOverflow), { deep: true });

let ro = null;
onMounted(() => {
  ro = new ResizeObserver(() => recomputeOverflow());
  if (wrapperRef.value) ro.observe(wrapperRef.value);
  nextTick(recomputeOverflow);
});
onBeforeUnmount(() => {
  if (ro) ro.disconnect();
});

function removeItem(node) {
  const target = nodeMap.value.get(node.value);
  const toRemove = new Set([node.value]);
  if (target?.children) {
    const stack = [...target.children];
    while (stack.length) {
      const n = stack.pop();
      toRemove.add(n.value);
      if (n.children) stack.push(...n.children);
    }
  }
  const parent = parentMap.value.get(node.value);
  if (parent && checkedSet.value.has(parent.value)) {
    toRemove.add(parent.value);
  }
  emit('update:modelValue', props.modelValue.filter((k) => !toRemove.has(k)));
}
</script>

<template>
  <el-popover
    v-model:visible="popoverVisible"
    :width="popoverWidth"
    placement="bottom-start"
    trigger="click"
    popper-class="cascade-filter__popper"
    :show-arrow="false"
  >
    <template #reference>
      <div ref="wrapperRef" class="cascade-filter" :class="{ 'is-open': popoverVisible }">
        <div class="cascade-filter__chips">
          <span v-if="displayItems.length === 0" class="cascade-filter__placeholder">
            {{ placeholder }}
          </span>
          <template v-else>
            <el-tag
              v-for="node in visibleItems"
              :key="node.value"
              size="small"
              effect="light"
              closable
              class="cascade-filter__chip"
              @click.stop
              @close="removeItem(node)"
            >
              {{ chipLabel(node) }}
            </el-tag>
            <el-tooltip
              v-if="hiddenItems.length"
              :content="hiddenLabels"
              placement="top"
            >
              <el-tag
                size="small"
                effect="light"
                class="cascade-filter__more"
                @click.stop
              >
                +{{ hiddenItems.length }}
              </el-tag>
            </el-tooltip>
          </template>
        </div>
        <el-icon class="cascade-filter__caret"><CaretBottom /></el-icon>

        <div ref="measureRowRef" class="cascade-filter__measure" aria-hidden="true">
          <el-tag
            v-for="node in displayItems"
            :key="'m-' + node.value"
            size="small"
            effect="light"
            closable
            class="cascade-filter__chip measure-chip"
          >
            {{ chipLabel(node) }}
          </el-tag>
        </div>
      </div>
    </template>

    <el-tree
      ref="treeRef"
      :data="data"
      show-checkbox
      node-key="value"
      default-expand-all
      :check-on-click-node="true"
      :expand-on-click-node="false"
      :class="['cascade-filter__tree', { 'cascade-filter__tree--grid': gridColumns === 2 }]"
      @check="onCheck"
    >
      <template #default="{ data: node }">
        <span class="cascade-filter__node">
          <span class="cascade-filter__node-label">{{ node.label }}</span>
          <span v-if="node.count != null" class="cascade-filter__node-count">{{ node.count }}</span>
        </span>
      </template>
    </el-tree>
  </el-popover>
</template>

<style scoped>
.cascade-filter {
  width: 300px;
  height: 54px;
  padding: 0 8px;
  border: 1px solid var(--el-border-color, #dcdfe6);
  border-radius: 6px;
  background: #fff;
  display: flex;
  align-items: center;
  cursor: pointer;
  box-sizing: border-box;
  position: relative;
  transition: border-color 0.2s;
}
.cascade-filter:hover,
.cascade-filter.is-open {
  border-color: var(--el-color-primary, #409eff);
}
.cascade-filter__chips {
  flex: 1;
  display: flex;
  flex-wrap: nowrap;
  gap: 4px;
  overflow: hidden;
  align-items: center;
  min-width: 0;
}
.cascade-filter__placeholder {
  color: #606266;
  font-size: 14px;
}
.cascade-filter__chip,
.cascade-filter__more {
  flex: none;
  background: #eef0ff;
  border-color: #eef0ff;
  color: #4f5bd5;
  font-weight: 500;
  border-radius: 4px;
}
.cascade-filter__chip {
  max-width: 200px;
}
.cascade-filter__more {
  cursor: pointer;
}
.cascade-filter__chip :deep(.el-tag__close),
.cascade-filter__more :deep(.el-tag__close) {
  color: #4f5bd5;
}
.cascade-filter__chip :deep(.el-tag__close:hover),
.cascade-filter__more :deep(.el-tag__close:hover) {
  background: #4f5bd5;
  color: #fff;
}
.cascade-filter__caret {
  color: #1f2937;
  margin-left: 4px;
  flex: none;
  font-size: 14px;
}
.cascade-filter__measure {
  position: absolute;
  visibility: hidden;
  pointer-events: none;
  left: -9999px;
  top: 0;
  display: flex;
  gap: 4px;
  white-space: nowrap;
}
</style>

<style>
.cascade-filter__popper {
  padding: 8px !important;
}
.cascade-filter__tree {
  max-height: 320px;
  overflow: auto;
}
.cascade-filter__tree .el-tree-node__content {
  height: 30px;
}
.cascade-filter__node {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex: 1;
  min-width: 0;
  gap: 8px;
  padding-right: 8px;
}
.cascade-filter__node-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cascade-filter__node-count {
  flex: none;
  padding: 0 8px;
  height: 18px;
  line-height: 18px;
  border-radius: 9px;
  background: #f0f2f5;
  color: #606266;
  font-size: 12px;
  font-weight: 500;
}
.cascade-filter__tree--grid > .el-tree-node > .el-tree-node__children {
  display: grid;
  grid-template-columns: 1fr 1fr;
  column-gap: 4px;
}
.cascade-filter__tree--grid > .el-tree-node > .el-tree-node__children .el-tree-node {
  white-space: nowrap;
}
</style>
