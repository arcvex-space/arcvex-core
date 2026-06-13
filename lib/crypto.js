import argon2 from 'argon2'

const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 4,
}

export async function hashPassword(plain) {
  return argon2.hash(plain, ARGON2_OPTIONS)
}

export async function verifyPassword(plain, hash) {
  return argon2.verify(hash, plain)
}
