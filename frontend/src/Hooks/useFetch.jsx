import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getToken, clearToken } from '../Helpers/auth';
export function useFetch(url, options = {}, { requireAuth = false } = {}, {enabled = true} = {}) {
   const [data, setData] = useState(null);
   const [loading, setLoading] = useState(enabled);
   const [error, setError] = useState(null);
   const navigate = useNavigate();
   const optionsKey = JSON.stringify(options);

   useEffect(() => {
       if (!enabled) {
           setLoading(false);
           setError(null);
           return undefined;
       }

       const controller = new AbortController();
       async function fetchData() {
           setLoading(true);
           setError(null);
           try {
               const token = getToken();
               const headers = {
                   ...(options.headers || {}),
                   ...(token ? { Authorization: `Bearer ${token}` } : {})
               };
               const res = await fetch(url, { ...options, headers, signal: controller.signal });
               if (res.status === 401 && requireAuth) {
                   clearToken();
                   navigate("/login");
                   return;
               }
               if (!res.ok) throw new Error(res.statusText);
               const json = await res.json();
               setData(json);
           } catch (err) {
               if (err.name !== "AbortError") setError(err);
           } finally {
               setLoading(false);
           }
       }
       fetchData();
       return () => controller.abort();
   }, [url, enabled, requireAuth, navigate, optionsKey]);
   return { data, loading, error };
}
