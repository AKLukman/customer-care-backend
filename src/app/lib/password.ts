import argon2 from "argon2";

const hashPassword = async (password: string): Promise<string> => {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
};

const verifyPassword = async (
  passwordHash: string,
  password: string,
): Promise<boolean> => {
  return argon2.verify(passwordHash, password);
};

export const PasswordUtils = {
  hashPassword,
  verifyPassword,
};
