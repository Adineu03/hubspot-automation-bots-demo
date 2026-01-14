/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        hubspot: {
          orange: '#ff7a59',
          dark: '#2d3e50',
          light: '#f5f8fa'
        }
      }
    }
  },
  plugins: []
}
