/**
 * Нууц үг сэргээх — /forgot-password (утсаар, verify.mn SMS — components/VerifyFlow)
 */
import VerifyFlow from '../components/VerifyFlow'

export default function ForgotPassword() {
  return <VerifyFlow mode="reset" />
}
