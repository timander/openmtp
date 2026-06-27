import fs from 'fs';
import path from 'path';
import os from 'os';

jest.mock('./log', () => ({
  log: {
    error: jest.fn(),
  },
}));

import { compressFile } from './gzip';
import { log } from './log';

describe('gzip utility contracts', () => {
  it('shouldCompressInputFileToOutputPath_whenInputExists', async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'openmtp-gzip-'));
    const input = path.join(tmpRoot, 'input.txt');
    const output = path.join(tmpRoot, 'output.gz');
    fs.writeFileSync(input, 'hello');

    await expect(compressFile(input, output)).resolves.toBe(true);
    expect(fs.existsSync(output)).toBe(true);

    fs.unlinkSync(input);
    fs.unlinkSync(output);
    fs.rmdirSync(tmpRoot);
  });

  it('shouldLogErrorAndReturnUndefined_whenOutputPathIsInvalid', async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'openmtp-gzip-'));
    const input = path.join(tmpRoot, 'input.txt');
    const output = path.join(tmpRoot, 'nested', 'output.gz');
    fs.writeFileSync(input, 'hello');

    await expect(compressFile(input, output)).resolves.toBeUndefined();
    expect(log.error).toHaveBeenCalled();
    expect(fs.existsSync(output)).toBe(false);

    fs.unlinkSync(input);
    fs.rmdirSync(tmpRoot);
  });
});
