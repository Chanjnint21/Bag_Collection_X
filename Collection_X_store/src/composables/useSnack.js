import { reactive } from 'vue';
export const snack = reactive({ show: false, text: '', color: 'primary' });
export function useSnack() {
    const notify = (text, color = 'success') => {
        snack.text = text;
        snack.color = color;
        snack.show = true;
    };
    return { notify };
}
