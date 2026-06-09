import admin from 'firebase-admin'
import { prisma } from '../lib/prisma'

let initialized = false

function initFirebase(): boolean {
  if (initialized) return true
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY
  if (!raw) return false
  try {
    const serviceAccount = JSON.parse(raw) as admin.ServiceAccount
    admin.initializeApp({ credential: admin.credential.cert(serviceAccount) })
    initialized = true
    return true
  } catch {
    console.error('[FCM] Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY')
    return false
  }
}

export async function getTokensForRole(targetRole: string | null): Promise<string[]> {
  const devices = await prisma.userDevice.findMany({
    where: {
      user: {
        deletedAt: null,
        ...(targetRole ? { role: targetRole as never } : {}),
      },
    },
    select: { fcmToken: true },
  })
  return devices.map((d) => d.fcmToken)
}

export async function sendPushToTokens(
  tokens: string[],
  title: string,
  body: string,
  data?: Record<string, string>,
): Promise<void> {
  if (tokens.length === 0) return

  if (!initFirebase()) {
    console.log(`[FCM stub] "${title}" → ${tokens.length} device(s)`)
    return
  }

  const message: admin.messaging.MulticastMessage = {
    tokens,
    notification: { title, body },
    ...(data ? { data } : {}),
  }

  const result = await admin.messaging().sendEachForMulticast(message)
  const failed = result.responses.filter((r) => !r.success).length
  if (failed > 0) {
    console.warn(`[FCM] ${failed}/${tokens.length} notifications failed`)
  }
}

export async function sendAnnouncementPush(
  title: string,
  content: string,
  targetRole: string | null,
  announcementId: string,
): Promise<void> {
  const tokens = await getTokensForRole(targetRole)
  await sendPushToTokens(tokens, title, content, { announcementId, type: 'announcement' })
}
