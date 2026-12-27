import { plainToInstance } from 'class-transformer';
import { IsOptional, IsString, validate } from 'class-validator';

import { NoNulChar } from './no-nul-char.decorator';

class SampleDto {
  @IsOptional()
  @IsString()
  @NoNulChar()
  text?: string;
}

const makeDto = (body: Record<string, unknown>): SampleDto => plainToInstance(SampleDto, body);

describe('NoNulChar', () => {
  describe('negative cases', () => {
    it.each(['\u0000', 'a\u0000b', '\u0000leading', 'trailing\u0000'])(
      'rejects string containing a NUL character %j',
      async (text) => {
        const errors = await validate(makeDto({ text }));

        expect(errors.map((error) => error.property)).toEqual(['text']);
        expect(errors[0]?.constraints?.noNulChar).toBe('text must not contain a NUL character');
      },
    );

    it('defers non-string values to @IsString() without emitting a NUL error', async () => {
      const errors = await validate(makeDto({ text: 123 }));

      expect(errors.map((error) => error.property)).toEqual(['text']);
      expect(errors[0]?.constraints).not.toHaveProperty('noNulChar');
      expect(errors[0]?.constraints).toHaveProperty('isString');
    });
  });

  describe('positive cases', () => {
    it('accepts plain text without NUL characters', async () => {
      expect(await validate(makeDto({ text: 'Buy milk' }))).toHaveLength(0);
    });

    it('accepts undefined and null when combined with @IsOptional()', async () => {
      expect(await validate(makeDto({}))).toHaveLength(0);
      expect(await validate(makeDto({ text: null }))).toHaveLength(0);
    });
  });
});
