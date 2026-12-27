import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength, ValidateIf } from 'class-validator';

import { NoNulChar } from '../../../../common/decorators/no-nul-char.decorator';

export class CreateTodoDto {
  @ApiPropertyOptional({ default: false })
  @IsBoolean()
  @ValidateIf((_, value) => value !== undefined)
  completed?: boolean;

  @ApiPropertyOptional({ maxLength: 2000, required: false })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  @NoNulChar()
  description?: string;

  @ApiProperty({ maxLength: 200, minLength: 1 })
  @IsNotEmpty()
  @IsString()
  @MaxLength(200)
  @NoNulChar()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  title: string;
}
