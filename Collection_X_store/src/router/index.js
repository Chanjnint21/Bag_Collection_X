import { createRouter, createWebHistory } from 'vue-router';
import { supabase } from '@/lib/supabase';
const router = createRouter({
    history: createWebHistory(),
    routes: [
        { path: '/', name: 'store', component: () => import('@/views/StorefrontView.vue') },
        { path: '/admin', name: 'admin', component: () => import('@/views/AdminView.vue'), meta: { requiresAdmin: true } },
        { path: '/:pathMatch(.*)*', redirect: '/' },
    ],
    scrollBehavior: () => ({ top: 0 }),
});
/** True when the current session belongs to a profile with role = 'admin'. */
export async function isAdmin() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session)
        return false;
    const { data } = await supabase.from('profiles').select('role').eq('id', session.user.id).single();
    return data?.role === 'admin';
}
// Guard: a signed-in non-admin is signed out and sent to the storefront.
// Anonymous visitors reach /admin only to see the login card; AdminView shows no data
// until isAdmin() passes, and RLS enforces the same rule server-side.
router.beforeEach(async (to) => {
    if (!to.meta.requiresAdmin)
        return true;
    const { data: { session } } = await supabase.auth.getSession();
    if (!session)
        return true;
    if (!(await isAdmin())) {
        await supabase.auth.signOut();
        return { path: '/', query: { denied: '1' } };
    }
    return true;
});
export default router;
