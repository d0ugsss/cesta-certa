import { describe, expect, it } from 'vitest';
import { checkCode, decryptSecret, encryptSecret, hashCode, signToken, verifyToken } from './auth';

const SECRET = 'segredo-de-teste';

describe('código da família', () => {
  it('confere o código certo e recusa o errado', () => {
    const stored = hashCode('feira-de-domingo');
    expect(checkCode('feira-de-domingo', stored)).toBe(true);
    expect(checkCode('feira-de-sabado', stored)).toBe(false);
  });

  it('o acesso deixa de valer quando o código da família muda', () => {
    const stored = hashCode('codigo-antigo');
    const token = signToken(stored, SECRET);
    expect(verifyToken(token, stored, SECRET)).toBe(true);
    expect(verifyToken(token, hashCode('codigo-novo'), SECRET)).toBe(false);
  });

  it('recusa acesso adulterado', () => {
    const stored = hashCode('abc12345');
    const [payload, sig] = signToken(stored, SECRET).split('.');
    expect(verifyToken(`${payload}x.${sig}`, stored, SECRET)).toBe(false);
    expect(verifyToken(signToken(stored, 'outro-segredo'), stored, SECRET)).toBe(false);
  });
});

describe('senhas das contas dos mercados', () => {
  it('criptografa e abre de volta só com o mesmo segredo', () => {
    const enc = encryptSecret('senha-do-clube', SECRET);
    expect(enc).not.toContain('senha-do-clube');
    expect(decryptSecret(enc, SECRET)).toBe('senha-do-clube');
    expect(() => decryptSecret(enc, 'outro-segredo')).toThrow();
  });
});
