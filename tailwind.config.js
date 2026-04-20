/** @type {import('tailwindcss').Config} */
const config = {
    content: [
        './app/**/*.{js,ts,jsx,tsx,mdx}',
        './components/**/*.{js,ts,jsx,tsx,mdx}',
        './lib/**/*.{js,ts,jsx,tsx,mdx}',
    ],
    theme: {
        extend: {
            colors: {
                primary: '#0050cb',
                'primary-container': '#1e293b',
                'primary-fixed': '#dae1ff',
                secondary: '#515f74',
                'on-secondary-fixed-variant': '#334155',
                surface: '#faf8ff',
                'surface-container-low': '#f2f3ff',
                'surface-container-lowest': '#ffffff',
                'surface-container': '#eaedff',
                'surface-container-high': '#e2e7ff',
                'surface-container-highest': '#dae2fd',
                'on-surface': '#131b2e',
                'on-surface-variant': '#424656',
                outline: '#727687',
            },
            fontFamily: {
                headline: ['var(--font-manrope)'],
                body: ['var(--font-inter)'],
            },
            boxShadow: {
                ambient: '0 20px 40px rgba(19, 27, 46, 0.06)',
            },
            backgroundImage: {
                'brand-gradient': 'linear-gradient(135deg, #0050cb, #0066ff)',
            },
        },
    },
    plugins: [],
};

export default config;


