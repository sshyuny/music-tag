import { resolve } from 'node:path'
import { backupDatabase } from './backup'

const dbPath = resolve(process.env.MUSIC_TAG_DB_PATH ?? 'data/music-tag.sqlite')
const backupDir = resolve(process.env.MUSIC_TAG_BACKUP_DIR ?? 'data/backups')
const startedAt = new Date()
try {
  const path = await backupDatabase({ dbPath, backupDir, now: startedAt })
  console.log(`${startedAt.toISOString()} 백업 완료: ${path}`)
} catch (error) {
  console.error(`${startedAt.toISOString()} 백업 실패:`, error)
  process.exitCode = 1
}
