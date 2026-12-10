/**
 * AI туслах — /assistant (нүүрний "AI туслах" товчоос). components/Assistant (POST /api/resident/chat)
 */
import Assistant from '../../components/Assistant'

export default function ResidentAssistant() {
  return <Assistant mode="resident" />
}
