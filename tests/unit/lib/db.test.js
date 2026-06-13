import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockConnect = vi.fn()

vi.mock('mongoose', () => ({
  default: {
    connect: mockConnect,
  },
}))

describe('db / connectDB', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.resetModules()
    delete process.env.MONGODB_URI
    // Reset the global cache
    if (global.mongoose) {
      global.mongoose.conn = null
      global.mongoose.promise = null
    }
  })

  it('lança Error quando MONGODB_URI não está definida', async () => {
    const { connectDB } = await import('@/lib/db')
    await expect(connectDB()).rejects.toThrow('MONGODB_URI não definida no .env.local')
  })

  it('chama mongoose.connect quando MONGODB_URI está definida', async () => {
    process.env.MONGODB_URI = 'mongodb://localhost:27017/test'
    const fakeConn = { connection: true }
    mockConnect.mockResolvedValue(fakeConn)

    const { connectDB } = await import('@/lib/db')
    const result = await connectDB()

    expect(mockConnect).toHaveBeenCalledWith('mongodb://localhost:27017/test', {
      bufferCommands: false,
    })
    expect(result).toBe(fakeConn)
  })

  it('reutiliza conexão cached na segunda chamada', async () => {
    process.env.MONGODB_URI = 'mongodb://localhost:27017/test'
    const fakeConn = { connection: true }
    mockConnect.mockResolvedValue(fakeConn)

    const { connectDB } = await import('@/lib/db')
    await connectDB()
    await connectDB()

    expect(mockConnect).toHaveBeenCalledTimes(1)
  })
})
