// @vitest-environment node
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { backupDatabase } from './backup'
import { SqliteSongRepository } from './sqliteRepository'
import { searchResult } from './testFixtures'

let directory: string
let dbPath: string
let backupDir: string
let db: DatabaseSync
beforeEach(async () => {
  directory = mkdtempSync(join(tmpdir(), 'music-tag-backup-'))
  dbPath = join(directory, 'music-tag.sqlite')
  backupDir = join(directory, 'backups')
  db = new DatabaseSync(dbPath)
  await new SqliteSongRepository(db).saveSong(searchResult)
})
afterEach(() => { db.close(); rmSync(directory, { recursive: true, force: true }) })

const at = (day: number) => new Date(2026, 11, day, 4, 0, 0)

it('copies the data while the source is open and names the file by local time', async () => {
  const path = await backupDatabase({ dbPath, backupDir, now: new Date(2026, 0, 2, 3, 4, 5) })
  expect(path).toBe(join(backupDir, 'music-tag-20260102-030405.sqlite'))
  expect(readdirSync(backupDir)).toEqual(['music-tag-20260102-030405.sqlite'])
  const copy = new DatabaseSync(path)
  try {
    expect(await new SqliteSongRepository(copy).listSongs()).toMatchObject([{ title: '밤편지' }])
  } finally { copy.close() }
})

it('fails without creating an empty database when the source is missing', async () => {
  const missing = join(directory, 'missing.sqlite')
  await expect(backupDatabase({ dbPath: missing, backupDir, now: at(1) })).rejects.toThrow()
  expect(existsSync(missing)).toBe(false)
})

it('keeps only the newest backups and leaves unrelated files alone', async () => {
  mkdirSync(backupDir)
  writeFileSync(join(backupDir, 'music-tag-before-restore.sqlite'), 'mine')
  for (const day of [1, 2, 3]) await backupDatabase({ dbPath, backupDir, now: at(day), keep: 2 })
  expect(readdirSync(backupDir).sort()).toEqual([
    'music-tag-20261202-040000.sqlite', 'music-tag-20261203-040000.sqlite', 'music-tag-before-restore.sqlite',
  ])
})

it('keeps existing backups and removes the partial file when the source is corrupt', async () => {
  await backupDatabase({ dbPath, backupDir, now: at(1), keep: 1 })
  // 인덱스가 테이블 내용과 어긋나게 만들어 복사는 되지만 무결성 검사에 걸리게 한다.
  db.enableDefensive(false)
  db.exec(`
    PRAGMA writable_schema = ON;
    UPDATE sqlite_master SET sql = 'CREATE INDEX tags_group ON tags(name)' WHERE name = 'tags_group';
    INSERT INTO tags VALUES ('t', 'default', '이름', '이름', NULL, NULL);
  `)
  db.close()
  db = new DatabaseSync(dbPath)
  await expect(backupDatabase({ dbPath, backupDir, now: at(2), keep: 1 })).rejects.toThrow('무결성')
  expect(readdirSync(backupDir)).toEqual(['music-tag-20261201-040000.sqlite'])
})

it('does not overwrite an existing backup', async () => {
  await backupDatabase({ dbPath, backupDir, now: at(1) })
  await expect(backupDatabase({ dbPath, backupDir, now: at(1) })).rejects.toThrow('이미')
  expect(readdirSync(backupDir)).toHaveLength(1)
})
