import 'vuetify/styles';
import '@mdi/font/css/materialdesignicons.css';
import { createVuetify } from 'vuetify';
export default createVuetify({
    theme: {
        defaultTheme: 'shop',
        themes: {
            shop: {
                dark: false,
                colors: {
                    background: '#F4F2EF', // warm off-white
                    surface: '#FFFFFF',
                    'on-background': '#26262A', // charcoal
                    'on-surface': '#26262A',
                    primary: '#2F4A43', // deep green-grey, restrained
                    secondary: '#8A8278', // warm grey
                    success: '#3F7D58',
                    warning: '#B7791F',
                    error: '#B3402F',
                },
            },
        },
    },
    defaults: {
        VCard: { elevation: 1, rounded: 'lg' },
        VBtn: { rounded: 'lg', style: 'text-transform:none;letter-spacing:0;' },
        VTextField: { variant: 'outlined', density: 'comfortable' },
        VTextarea: { variant: 'outlined', density: 'comfortable' },
        VSelect: { variant: 'outlined', density: 'comfortable' },
        VFileInput: { variant: 'outlined', density: 'comfortable' },
    },
});
