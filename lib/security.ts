import { randomBytes } from 'crypto';
import { argon2id, argon2Verify } from 'hash-wasm';

export async function hashPasswordArgon2id(password: string): Promise<string> {
  const salt = randomBytes(16);
  return argon2id({
    password,
    salt,
    parallelism: 1,
    iterations: 3,
    memorySize: 65536, // 64 MB
    hashLength: 32,
    outputType: 'encoded',
  });
}

export async function verifyPasswordArgon2id(
  password: string,
  hash: string
): Promise<boolean> {
  try {
    return await argon2Verify({ password, hash });
  } catch {
    return false;
  }
}
