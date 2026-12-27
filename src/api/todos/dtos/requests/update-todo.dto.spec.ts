import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UpdateTodoDto } from './update-todo.dto';

const makeDto = (body: Record<string, unknown>): UpdateTodoDto => plainToInstance(UpdateTodoDto, body);

describe('UpdateTodoDto', () => {
  describe('negative cases', () => {
    it('does not add completed when the body leaves it out', async () => {
      const dto = makeDto({ title: 'Renamed' });

      expect(await validate(dto)).toHaveLength(0);
      expect(dto).not.toHaveProperty('completed');
    });

    it('rejects a non-boolean completed value', async () => {
      const errors = await validate(makeDto({ completed: 'yes' }));

      expect(errors).not.toHaveLength(0);
    });

    it.each(['title', 'completed'])('rejects null for %s', async (field) => {
      const errors = await validate(makeDto({ [field]: null }));

      expect(errors.map((error) => error.property)).toEqual([field]);
    });

    it.each(['', '   '])('rejects empty or whitespace-only title %j', async (title) => {
      const errors = await validate(makeDto({ title }));

      expect(errors.map((error) => error.property)).toEqual(['title']);
    });

    it.each(['\u0000', 'Renamed\u0000todo', '  \u0000  '])('rejects NUL character in title %j', async (title) => {
      const errors = await validate(makeDto({ title }));

      expect(errors.map((error) => error.property)).toEqual(['title']);
    });

    it.each(['\u0000', 'detail\u0000text'])('rejects NUL character in description %j', async (description) => {
      const errors = await validate(makeDto({ description }));

      expect(errors.map((error) => error.property)).toEqual(['description']);
    });
  });

  describe('positive cases', () => {
    it('trims surrounding whitespace on title', async () => {
      const dto = makeDto({ title: '  Renamed  ' });

      expect(await validate(dto)).toHaveLength(0);
      expect(dto.title).toBe('Renamed');
    });
    it('keeps completed when the body sets it', async () => {
      const dto = makeDto({ completed: true });

      expect(await validate(dto)).toHaveLength(0);
      expect(dto.completed).toBe(true);
    });

    it('keeps only the fields the body sets', async () => {
      const dto = makeDto({ description: 'New description' });

      expect(await validate(dto)).toHaveLength(0);
      expect(Object.keys(dto)).toEqual(['description']);
    });

    it('allows null for description, which is nullable', async () => {
      expect(await validate(makeDto({ description: null }))).toHaveLength(0);
    });
  });
});
