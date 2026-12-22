import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { backup, DatabaseSync } from 'node:sqlite'

const BACKUP_NAME = /^music-tag-\d{8}-\d{6}\.sqlite$/

function backupName(now: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  const date = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`
  return `music-tag-${date}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}.sqlite`
}

function assertIntact(path: string): void {
  const db = new DatabaseSync(path, { readOnly: true })
  try {
    const rows = db.prepare('PRAGMA integrity_check').all()
    if (rows.length !== 1 || rows[0].integrity_check !== 'ok') {
      throw new Error(`백업 파일이 무결성 검사를 통과하지 못했습니다: ${JSON.stringify(rows)}`)
    }
  } finally { db.close() }
}

interface BackupOptions { dbPath: string; backupDir: string; now?: Date; keep?: number }

/** 검사를 통과한 백업만 최종 이름으로 남기고, 그 뒤에 오래된 백업을 지운다. */
export async function backupDatabase({ dbPath, backupDir, now = new Date(), keep = 30 }: BackupOptions): Promise<string> {
  const target = join(backupDir, backupName(now))
  const partial = `${target}.partial`
  if (existsSync(target)) throw new Error(`이미 있는 백업입니다: ${target}`)

  // 읽기 전용이라 원본이 없으면 빈 DB를 만들지 않고 실패한다.
  const source = new DatabaseSync(dbPath, { readOnly: true })
  try {
    mkdirSync(backupDir, { recursive: true })
    await backup(source, partial)
    assertIntact(partial)
    renameSync(partial, target)
  } finally {
    source.close()
    rmSync(partial, { force: true })
  }

  const expired = readdirSync(backupDir).filter(name => BACKUP_NAME.test(name)).sort().slice(0, -keep)
  for (const name of expired) rmSync(join(backupDir, name))
  return target
}
