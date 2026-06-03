const children = [
  { value: 'fashion',     label: '时装',     count: 32 },
  { value: 'wellness',    label: '身心健康', count: 8  },
  { value: 'convenience', label: '便利店',   count: 12 },
  { value: 'electronics', label: '电子产品', count: 15 },
  { value: 'cinema',      label: '影院',     count: 3  },
];

const totalCount = children.reduce((sum, c) => sum + c.count, 0);

export const shopCategories = [
  {
    value: 'all',
    label: '全部店铺',
    count: totalCount,
    children,
  },
];
