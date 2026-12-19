/**
 * Axios бол HTTP хүсэлт илгээдэг JavaScript сан. Frontend болон backend хоёуланд ажилладаг.
 */

import axios from 'axios'

// нэг удаадаа тохиргоотой axios үүсгэж түүнийгээ дахин дахин ашиглана.
const api = axios.create({ baseURL: '/api' })

// http req явуулаад response бүр дээр ажиллах хэсэг, 
api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const error = new Error(err.response?.data?.error || 'Сервертэй холбогдож чадсангүй')
    error.status = err.response?.status
    return Promise.reject(error)
  },
)

// тэгээд үүнийгээ бусад газар ажиллах тул export 
export default api
