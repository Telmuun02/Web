/**
 * Axios бол HTTP хүсэлт илгээдэг JavaScript сан. Frontend болон backend хоёуланд ажилладаг.
 */

import axios from 'axios'
import { t, ts } from '../i18n'

// нэг удаадаа тохиргоотой axios үүсгэж түүнийгээ дахин дахин ашиглана.
const api = axios.create({ baseURL: '/api' })

// http req явуулаад response бүр дээр ажиллах хэсэг, 
api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const error = new Error(ts(err.response?.data?.error) || t('Сервертэй холбогдож чадсангүй'))
    error.status = err.response?.status
    return Promise.reject(error)
  },
)

// тэгээд үүнийгээ бусад газар ажиллах тул export 
export default api
