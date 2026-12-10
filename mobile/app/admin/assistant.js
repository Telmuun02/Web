/**
 * AI туслах — /admin/assistant (самбарын "AI туслах" товчоос). components/Assistant (POST /api/admin/chat, түүхтэй)
 */
import Assistant from '../../components/Assistant'

export default function AdminAssistant() {
  return <Assistant mode="admin" />
}
