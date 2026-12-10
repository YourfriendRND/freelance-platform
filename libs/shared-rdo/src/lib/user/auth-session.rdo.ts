import { ApiProperty } from '@nestjs/swagger';
import { Expose, Transform } from 'class-transformer';
import { UserRole } from '@freelance-platform/shared-types';
import { ShortPublicUserRdo } from './short-public-user.rdo';

export class AuthSessionRdo extends ShortPublicUserRdo {
  @Expose()
  @ApiProperty({
    description: 'Роль пользователя на площадке',
    example: UserRole.Client,
  })
  role!: UserRole;

  @Expose()
  @ApiProperty({
    description: 'Ссылка на аватар',
    example: null,
    nullable: true,
  })
  @Transform(() => null)
  avatarUrl!: string | null;
}
