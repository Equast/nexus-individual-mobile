import axios from 'axios';

// Replace this with your current ngrok URL
const baseURL = ' https://cea7-139-5-10-191.ngrok-free.app/api';

const api = axios.create({
    baseURL,
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json',
    },
});

export default api;
