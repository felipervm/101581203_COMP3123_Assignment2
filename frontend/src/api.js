import axios from 'axios';
export const api=axios.create({baseURL:import.meta.env.VITE_API_URL||'/api/v1',timeout:15000});
api.interceptors.request.use(config=>{const token=sessionStorage.getItem('staffhub_token');if(token)config.headers.Authorization=`Bearer ${token}`;return config});
api.interceptors.response.use(r=>r,e=>{if(e.response?.status===401&&!/\/user\/(login|signup)/.test(e.config?.url||'')){sessionStorage.removeItem('staffhub_token');sessionStorage.removeItem('staffhub_user');window.location.replace('/login')}return Promise.reject(e)});
export function errorMessage(e){const body=e.response?.data;return body?.errors?.map(x=>x.msg||x.message).join(' · ')||body?.message||e.message||'Unexpected error'}
export const employeesApi={list:()=>api.get('/emp/employees'),get:id=>api.get(`/emp/employees/${id}`),add:body=>api.post('/emp/employees',body),update:(id,body)=>api.put(`/emp/employees/${id}`,body),remove:id=>api.delete('/emp/employees',{params:{eid:id}})};
