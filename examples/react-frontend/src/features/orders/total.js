export const total = (orders) => orders.reduce((sum, o) => sum + o.total, 0);
