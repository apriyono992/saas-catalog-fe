import axios from 'axios'
import { storeEnv } from '@/config/env'

export const storeClient = axios.create({
  baseURL: storeEnv.apiBaseUrl,
})

if (import.meta.env.DEV && storeEnv.devTenantHost) {
  storeClient.interceptors.request.use((config) => {
    config.headers['x-tenant-host'] = storeEnv.devTenantHost
    return config
  })
}
