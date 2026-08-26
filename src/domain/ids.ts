import { customAlphabet } from "nanoid";

const alphabet = "0123456789abcdefghjkmnpqrstvwxyz";
const nano = customAlphabet(alphabet, 12);

export function newId(): string {
  return nano();
}
