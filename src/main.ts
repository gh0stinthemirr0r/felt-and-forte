import { mount } from 'svelte'
import '@fontsource-variable/dm-sans'
import '@fontsource/fraunces/latin-400.css'
import '@fontsource/fraunces/latin-500.css'
import '@fontsource/fraunces/latin-400-italic.css'
import './style.css'
import App from './App.svelte'

mount(App, {target: document.getElementById('app')!})
