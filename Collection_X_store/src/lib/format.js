export const LOW_STOCK_THRESHOLD = 3;
export const formatPrice = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
export function stockStatus(qty) {
    if (qty <= 0)
        return { label: 'Out of Stock', color: 'error', icon: 'mdi-close-circle-outline' };
    if (qty <= LOW_STOCK_THRESHOLD)
        return { label: 'Low Stock', color: 'warning', icon: 'mdi-alert-outline' };
    return { label: 'In Stock', color: 'success', icon: 'mdi-check-circle-outline' };
}
export const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
