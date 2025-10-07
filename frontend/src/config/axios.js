import axios from "axios";

const axiosInstance = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    headers: {   // <-- changed Headers to headers
        "Authorization": `Bearer ${localStorage.getItem("token")}`
    }
});

export default axiosInstance;
